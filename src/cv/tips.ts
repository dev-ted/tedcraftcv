import { TEMPLATE_IDS } from "./design"
import {
  MONTHS,
  formatMoment,
  itemHasContent,
  sectionHasContent,
  toLines,
} from "./model"
import type { Cv, Entry, Moment } from "./model"
import { sampleCv } from "./samples"

/*
 * Tips are plain rules, not AI. Each one points at something a person wrote and
 * says what to do about it. The rules for the rules:
 *  - If a rule can't be sure, it says nothing. A wrong tip costs more than a missed one.
 *  - No scores, and no claims about employers that we can't back up.
 *  - Nothing depends on the kind of work.
 */

export type Place = {
  /** What must be open in the form to show the field. */
  open: { panel: string; item?: string }
  /** The form field to go to. */
  elementId: string
  /** The part of the page to mark. */
  region: string
}

export type Tip = Place & {
  rule: string
  /** The words it is about, as they were written. */
  quote: string
  advice: string
}

export const MOST_AT_ONCE = 3

/** Remembers a dismissed tip. New words there can earn a new tip. */
export const tipKey = ({ rule, quote }: Tip) => `${rule}: ${quote}`

type Field = Place & { text: string }

/** Every piece of writing in the CV, and where it lives. */
function fieldsOf(cv: Cv): Field[] {
  const person = Object.entries(cv.person).map(([key, text]) => ({
    text,
    open: { panel: "person" },
    elementId: `person-${key}`,
    region: "person",
  }))
  const rest = cv.sections.flatMap((section): Field[] => {
    if (!("items" in section))
      return [
        {
          text: section.body,
          open: { panel: section.id },
          elementId: section.id,
          region: section.id,
        },
      ]
    return section.items.flatMap((item) =>
      Object.entries(item).flatMap(([key, text]) =>
        typeof text !== "string" || key === "id"
          ? []
          : [
              {
                text,
                open: { panel: section.id, item: item.id },
                elementId: `${item.id}-${key === "title" || key === "name" ? "first" : key}`,
                region: key === "details" ? `${item.id}-details` : item.id,
              },
            ]
      )
    )
  })
  return [...person, ...rest]
}

type Job = { entry: Entry; panel: string }

const jobsIn = (cv: Cv): Job[] =>
  cv.sections.flatMap((section) =>
    section.kind === "entries" && section.topic === "work"
      ? section.items
          .filter(itemHasContent)
          .map((entry) => ({ entry, panel: section.id }))
      : []
  )

const at = ({ entry, panel }: Job, field: string): Place => ({
  open: { panel, item: entry.id },
  elementId: `${entry.id}-${field}`,
  region: field === "details" ? `${entry.id}-details` : entry.id,
})

const nameOf = (entry: Entry) => entry.title.trim() || entry.place.trim()

// Dates are counted in months, so they can be compared.
const monthOf = (date: Date) => date.getFullYear() * 12 + date.getMonth() + 1
const isYear = (year: string) => /^(19|20)\d\d$/.test(year)
const monthsTo = ({ month, year }: Moment, ifNoMonth: number) =>
  isYear(year) ? Number(year) * 12 + Number(month || ifNoMonth) : undefined

/** With no month given, the longest the job could have been, so a gap is never imagined. */
const startOf = (entry: Entry) => monthsTo(entry.from, 1)
const endOf = (entry: Entry, now: number) =>
  entry.current ? now : monthsTo(entry.to, 12)

const firstWord = (line: string) => /^\p{L}+(?=\s)/u.exec(line)?.[0] ?? ""

type Rule = (cv: Cv, now: Date) => Omit<Tip, "rule">[]

/** An example CV somebody started from, with parts of it still unchanged. */
const example: Rule = (cv) => {
  const samples = TEMPLATE_IDS.map((id) => sampleCv(id))
  // Left out: things real people share with an example, such as a town or a skill.
  const invented = new Set(
    samples.flatMap((sample) => [
      sample.person.fullName,
      sample.person.phone,
      sample.person.email,
      sample.person.link,
      ...sample.sections.flatMap((section) =>
        section.kind === "entries"
          ? section.items.flatMap(({ details, place }) =>
              section.topic === "work" ? [details, place] : [details]
            )
          : section.kind === "text"
            ? [section.body]
            : section.kind === "credentials"
              ? section.items.map(({ number }) => number)
              : []
      ),
    ])
  )
  return fieldsOf(cv)
    .filter(({ text }) => text.trim() && invented.has(text))
    .map(({ text, ...place }) => ({
      ...place,
      quote: toLines(text)[0] ?? text,
      advice: "This is still the example's. Put your own here, or take it out.",
    }))
}

/** South African ID numbers start with a birth date and end with a check digit. */
function isIdNumber(digits: string) {
  const month = Number(digits.slice(2, 4))
  const day = Number(digits.slice(4, 6))
  if (month < 1 || month > 12 || day < 1 || day > 31) return false
  if (!/[01]/.test(digits[10])) return false
  const sum = [...digits].reverse().reduce((total, digit, i) => {
    const value = Number(digit) * (i % 2 ? 2 : 1)
    return total + (value > 9 ? value - 9 : value)
  }, 0)
  return sum % 10 === 0
}

const idNumber: Rule = (cv) =>
  fieldsOf(cv).flatMap(({ text, ...place }) =>
    [...text.matchAll(/(?<!\d)\d{6} ?\d{4} ?\d{2} ?\d(?!\d)/g)]
      .map(([found]) => found.replace(/ /g, ""))
      .filter(isIdNumber)
      .map((digits) => ({
        ...place,
        // Not repeated in full: dismissed tips are remembered.
        quote: `${digits.slice(0, 6)}…`,
        advice:
          "This looks like an ID number. Everyone this CV reaches will have it, and it can be used to pretend to be you. Leave it out unless the advert asks for it.",
      }))
  )

export const BANK_ACCOUNT =
  /\b(?:bank|account|acc)\b[^\d\n]{0,24}(?<!\d)\d[\d ]{6,}\d/i

const bankAccount: Rule = (cv) =>
  fieldsOf(cv).flatMap(({ text, ...place }) => {
    const found = BANK_ACCOUNT.exec(text)
    return found
      ? [
          {
            ...place,
            quote: found[0].replace(/\d[\d ]*$/, "…"),
            advice:
              "This looks like a bank account. Leave it out. An employer only needs it once you've been hired.",
          },
        ]
      : []
  })

const street: Rule = (cv) => {
  const text = cv.person.location.trim()
  return /\d+\w?,?\s+\S.*\b(?:street|road|rd|avenue|ave|drive|lane|crescent)\b/i.test(
    text
  )
    ? [
        {
          open: { panel: "person" },
          elementId: "person-location",
          region: "person",
          quote: text,
          advice:
            "The town is enough. A street address tells everyone this CV reaches where you live.",
        },
      ]
    : []
}

const noContact: Rule = (cv) =>
  !cv.person.phone.trim() &&
  !cv.person.email.trim() &&
  cv.sections.some(sectionHasContent)
    ? [
        {
          open: { panel: "person" },
          elementId: "person-phone",
          region: "person",
          quote: "No phone or email",
          advice: "Nobody can reach you from this CV yet. Add at least one.",
        },
      ]
    : []

const badEmail: Rule = (cv) => {
  const email = cv.person.email.trim()
  return email && !/^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(email)
    ? [
        {
          open: { panel: "person" },
          elementId: "person-email",
          region: "person",
          quote: email,
          advice: "This doesn't look like a whole email address. Check it.",
        },
      ]
    : []
}

const dates: Rule = (cv, now) =>
  jobsIn(cv).flatMap((job) => {
    const { entry } = job
    const { from, to, current } = entry
    const thisMonth = monthOf(now)
    const tip = (field: string, quote: string, advice: string) => [
      { ...at(job, field), quote: `${nameOf(entry)}: ${quote}`, advice },
    ]

    if (from.year && !isYear(from.year))
      return tip("from-year", from.year, "Write the year in full, like 2021.")
    if (!current && to.year && !isYear(to.year))
      return tip("to-year", to.year, "Write the year in full, like 2021.")
    const start = startOf(entry)
    if (start === undefined) return []
    if (start > thisMonth)
      return tip(
        "from-year",
        formatMoment(from),
        "This start date hasn't come yet. Check the year."
      )
    if (current) return []
    const end = endOf(entry, thisMonth)
    if (end === undefined)
      return tip(
        "to-month",
        "no end date",
        `Add when you left. If you haven't, tick “I still work here”.`
      )
    return end < start
      ? tip(
          "to-year",
          `${formatMoment(from)} – ${formatMoment(to)}`,
          "This job ends before it starts. One of the dates is wrong."
        )
      : []
  })

/** Only certain when the job at the top had ended before another one began. */
const order: Rule = (cv, now) =>
  cv.sections.flatMap((section) => {
    if (section.kind !== "entries" || section.topic !== "work") return []
    const entries = section.items.filter(itemHasContent)
    if (!entries.length) return []
    const [first, ...rest] = entries
    const end = endOf(first, Infinity)
    if (end === undefined) return []
    const later = rest
      .filter((entry) => (startOf(entry) ?? 0) > end)
      .sort((a, b) => startOf(b)! - startOf(a)!)
      .at(0)
    return later && startOf(later)! <= monthOf(now)
      ? [
          {
            ...at({ entry: later, panel: section.id }, "first"),
            quote: nameOf(later),
            advice: `This is more recent than ${nameOf(first)}, which is at the top. Put the newest first, using the arrows below.`,
          },
        ]
      : []
  })

const SHORTEST_GAP = 6
const OLDEST_GAP = 10

const gap: Rule = (cv, now) => {
  const thisMonth = monthOf(now)
  const jobs = jobsIn(cv)
  // One job with missing or wrong dates could be the one that fills the gap.
  const isSure = ({ entry }: Job) => {
    const start = startOf(entry)
    const end = endOf(entry, thisMonth)
    return start && end && start <= end && start <= thisMonth
  }
  if (!jobs.every(isSure)) return []
  // Studying or volunteering counts as time accounted for.
  const spans = cv.sections
    .flatMap((section) => (section.kind === "entries" ? section.items : []))
    .flatMap((entry) => {
      const start = startOf(entry)
      const end = endOf(entry, thisMonth) ?? monthsTo(entry.from, 12)
      return start && end ? [{ start, end }] : []
    })

  const found = jobs.flatMap((job) => {
    const start = startOf(job.entry)!
    const before = jobs
      .map(({ entry }) => entry)
      .filter((entry) => endOf(entry, thisMonth)! < start)
    if (!before.length) return []
    // Somebody already busy with something else that month has no gap before it.
    const covered = Math.max(
      ...spans.filter((s) => s.start < start).map((s) => Math.min(s.end, start))
    )
    const months = start - covered - 1
    const year = Math.floor((start - 1) / 12)
    if (months < SHORTEST_GAP || year < now.getFullYear() - OLDEST_GAP)
      return []
    const exact =
      job.entry.from.month && before.every((e) => e.current || e.to.month)
    const named = (month: number) =>
      `${exact ? `${MONTHS[(month - 1) % 12]} ` : ""}${Math.floor((month - 1) / 12)}`
    const length =
      months < 18 ? `${months} months` : `${Math.round(months / 12)} years`
    return [
      {
        start,
        tip: {
          ...at(job, "from-month"),
          quote: `${named(covered + 1)} to ${named(start - 1)}`,
          advice: `Nothing is listed for about ${length} before ${nameOf(job.entry)}. If you were studying, caring for someone or looking for work, one line saying so answers the question before it's asked.`,
        },
      },
    ]
  })
  // The latest one only. Listing every gap in somebody's life helps nobody.
  return found
    .sort((a, b) => b.start - a.start)
    .slice(0, 1)
    .map(({ tip }) => tip)
}

/** Bodies that keep a public register. Other certificates often have no number. */
const REGISTER =
  /\b(?:registration|registered|council|SACE|SANC|HPCSA|PSIRA|ECSA|SAPC|NMC)\b/i

const credentials: Rule = (cv, now) =>
  cv.sections.flatMap((section) =>
    section.kind !== "credentials"
      ? []
      : section.items.flatMap((item) => {
          const name = item.name.trim()
          const place = (field: string): Place => ({
            open: { panel: section.id, item: item.id },
            elementId: `${item.id}-${field}`,
            region: item.id,
          })
          const year = /\b20\d\d\b(?!.*\b20\d\d\b)/.exec(item.expires)?.[0]
          if (name && year && Number(year) < now.getFullYear())
            return [
              {
                ...place("expires"),
                quote: `${name}, ${item.expires.trim()}`,
                advice:
                  "This has run out. Update the date if you've renewed it, or say that the renewal is under way.",
              },
            ]
          return REGISTER.test(name) && !item.number.trim()
            ? [
                {
                  ...place("number"),
                  quote: name,
                  advice:
                    "Add your registration number, so an employer can look you up.",
                },
              ]
            : []
        })
  )

// Base form, -ing form, past. Left out: words that are also the names of things,
// like "lead", "report", "clean" or "training".
const PAST = new Map(
  `manage managing Managed, supervise supervising Supervised,
   handle handling Handled, serve serving Served, prepare preparing Prepared,
   maintain maintaining Maintained, teach teaching Taught, write writing Wrote,
   run running Ran, help helping Helped, assist assisting Assisted,
   organise organising Organised, organize organizing Organized,
   deliver delivering Delivered, drive driving Drove, operate operating Operated,
   coordinate coordinating Coordinated, develop developing Developed,
   provide providing Provided, ensure ensuring Made sure, keep keeping Kept,
   build building Built, make making Made, take taking Took, do doing Did,
   oversee overseeing Oversaw, sell selling Sold, fix fixing Fixed`
    .split(",")
    .flatMap((verb) => {
      const [base, ing, ...past] = verb.trim().split(/\s+/)
      return [
        [base, past.join(" ")],
        [ing, past.join(" ")],
      ]
    })
)

const tense: Rule = (cv, now) =>
  jobsIn(cv).flatMap((job) => {
    const { entry } = job
    const end = entry.current ? undefined : endOf(entry, Infinity)
    if (!end || end >= monthOf(now)) return []
    return toLines(entry.details)
      .flatMap((line) => {
        const word = firstWord(line)
        const past = PAST.get(word.toLowerCase())
        return past
          ? [
              {
                ...at(job, "details"),
                quote: line,
                advice:
                  past === "Did"
                    ? `This job ended in ${entry.to.year}, so write it in the past. “${word}” could mean anything: name the action instead.`
                    : `This job ended in ${entry.to.year}, so write it in the past: “${past}”, not “${word}”.`,
              },
            ]
          : []
      })
      .slice(0, 1)
  })

const VAGUE =
  /^(?:was |were )?(responsible for|duties included?|my duties were|in charge of|tasked with|involved in|worked on|helped with|assisted with)\b/i

const vague: Rule = (cv) =>
  jobsIn(cv).flatMap((job) =>
    toLines(job.entry.details)
      .flatMap((line) => {
        const opening = VAGUE.exec(line)?.[1]
        // A number already makes the line specific.
        return opening && !/\d/.test(line)
          ? [
              {
                ...at(job, "details"),
                quote: line,
                advice: `“${opening[0].toUpperCase()}${opening.slice(1)}” hides what you did. Open with the action itself, then say how many or how often.`,
              },
            ]
          : []
      })
      .slice(0, 1)
  )

const AMOUNT =
  /\d|\b(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|dozens?|twenty|thirty|forty|fifty|sixty|hundreds?|thousands?|millions?|half|halved|twice|doubled?|tripled?|every|each|all|daily|nightly|weekly|monthly|yearly)\b/i

const noAmounts: Rule = (cv) =>
  jobsIn(cv).flatMap((job) => {
    const lines = toLines(job.entry.details)
    return lines.length >= 2 && !AMOUNT.test(job.entry.details)
      ? [
          {
            ...at(job, "details"),
            quote: nameOf(job.entry) || lines[0],
            advice:
              "Nothing here says how much or how often. Add one number you could explain: people served, jobs a week, the size of the team, money handled.",
          },
        ]
      : []
  })

const repeats: Rule = (cv) =>
  jobsIn(cv).flatMap((job) => {
    const openings = toLines(job.entry.details).map(firstWord)
    const word = openings.find(
      (w, i) =>
        w.length > 3 &&
        openings.indexOf(w) === i &&
        openings.filter((o) => o === w).length >= 3
    )
    return word
      ? [
          {
            ...at(job, "details"),
            quote: `${nameOf(job.entry)}: ${word}, ${word}, ${word}`,
            advice: `Several lines here start with “${word}”. Change one or two, or join lines that say nearly the same thing.`,
          },
        ]
      : []
  })

const CLICHE =
  /\b(?:team player|hard[- ]?working|hard worker|self[- ]starter|go[- ]getter|results[- ]driven|detail[- ]orient(?:at)?ed|attention to detail|think(?:s|ing)? outside the box|works? well under pressure|people person|fast learner|quick learner)\b/i

const cliche: Rule = (cv) =>
  cv.sections.flatMap((section) => {
    if ("items" in section) return []
    const found = CLICHE.exec(section.body)?.[0]
    return found
      ? [
          {
            open: { panel: section.id },
            elementId: section.id,
            region: section.id,
            quote: found,
            advice:
              "Anyone can write this. Put something in its place that only you can say: a time you did it, and what came of it.",
          },
        ]
      : []
  })

/** Most useful first: what could hurt you, then what is wrong, then what could be better. */
const RULES = {
  idNumber,
  bankAccount,
  example,
  noContact,
  badEmail,
  dates,
  credentials,
  street,
  order,
  tense,
  gap,
  vague,
  noAmounts,
  cliche,
  repeats,
} satisfies Record<string, Rule>

/** Everything worth saying about a CV, most useful first, one for each field. */
export function findTips(cv: Cv, now = new Date()): Tip[] {
  const dismissed = new Set(cv.dismissed)
  const taken = new Set<string>()
  return Object.entries(RULES)
    .flatMap(([rule, find]) => find(cv, now).map((tip) => ({ ...tip, rule })))
    .filter((tip) => {
      if (dismissed.has(tipKey(tip)) || taken.has(tip.elementId)) return false
      taken.add(tip.elementId)
      return true
    })
}
