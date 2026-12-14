import { cleanCv } from "@/cv/clean"
import { itemHasContent, newCv, newItem, newSection } from "@/cv/model"
import type {
  Credential,
  Cv,
  Entry,
  Person,
  Referee,
  Section,
  Topic,
} from "@/cv/model"
import { findDates } from "./dates"
import { toLine } from "./line"
import type { Line } from "./line"

/*
 * Sorts an old CV's lines into parts, and each part into a section. It is
 * guesswork, so the person checks it beside their own words before anything is
 * saved, and a line it can't place is shown to them and never dropped.
 */

/** Where a part ends up. `out` leaves it off the new CV. */
export type Goes = Topic | Exclude<Section["kind"], "entries"> | "out"

export type Part = {
  id: string
  heading: string
  lines: Line[]
  goes: Goes
  /** The employer came before the job title. */
  swapped?: boolean
}

export type Draft = { person: Person; parts: Part[] }

const HEADINGS: Record<Exclude<Goes, "out"> | "person", string> = {
  work: "work, experience, work experience, work history, working experience, employment, employment history, employment record, employment experience, professional experience, professional background, career history, career summary and experience, career, teaching, teaching experience, relevant experience, relevant work experience, related experience, previous employment, previous experience, current employment, positions held, internships, internship, practical experience, job history, job experience, other experience, clinical experience, industry experience, freelance work, werk, werkservaring, werksondervinding, ondervinding",
  study:
    "education, training, studies, education and training, training and education, education and qualifications, education and certifications, qualifications, qualification, academic qualifications, academic background, academic history, academic record, educational background, educational qualifications, education background, education history, educational history, tertiary education, secondary education, high school, high school education, schooling, school, courses, courses and training, short courses, professional development, professional training, training and development, apprenticeship, opleiding, opvoeding, kwalifikasies, onderwys",
  other:
    "projects, personal projects, key projects, selected projects, volunteering, volunteer work, volunteer experience, voluntary work, community work, community service, community involvement, leadership, leadership experience, extracurricular activities, extramural activities, activities, exhibitions, performances",
  text: "profile, summary, about, about me, personal statement, personal profile, personal summary, professional summary, professional profile, executive summary, career summary, career profile, career objective, career objectives, career goal, objective, objectives, introduction, overview, profiel",
  list: "skills, key skills, skills summary, skills and abilities, skills and competencies, skills and strengths, core skills, core competencies, competencies, key competencies, technical skills, computer skills, computer literacy, it skills, soft skills, personal skills, other skills, additional skills, abilities, strengths, key strengths, areas of expertise, expertise, attributes, personal attributes, languages, language, language skills, languages spoken, tools, tools and software, software, technologies, interests, hobbies, hobbies and interests, interests and hobbies, awards, honours, awards and honours, awards and achievements, achievements, key achievements, accomplishments, publications, memberships, professional memberships, affiliations, vaardighede, tale",
  credentials:
    "licences, licenses, licence, license, registration, registrations, licences and registrations, registrations and licences, registration and certificates, registrations and certificates, professional registration, professional registrations, certificates, certifications, certification, certificates and licences, licences and certificates, licenses and certifications, certifications and licenses, trade papers, trade papers and licences, tickets, tickets and licences, driver's licence, drivers licence, driver's license, drivers license",
  referees:
    "references, reference, referees, referee, contactable references, work references, professional references, character references, verwysings",
  person:
    "personal details, personal information, personal particulars, personal data, personal, contact, contact details, contact information, contact me, details, biographical information, bio data, persoonlike besonderhede, kontak",
}

const toKey = (text: string) =>
  text
    .toLowerCase()
    .replace(/[&+]/g, "and")
    .replace(/’/g, "'")
    .replace(/^[\d.)\s]+|[^\p{L}']/gu, "")

const KNOWN = new Map(
  Object.entries(HEADINGS).flatMap(([goes, list]) =>
    list
      .split(", ")
      .map((words) => [toKey(words), { goes: goes as Goes | "person", words }])
  )
)

const countWords = (text: string) => text.split(/\s+/).filter(Boolean).length
const isCapitals = (text: string) =>
  /\p{Lu}{2}/u.test(text) && text === text.toUpperCase()
const capitalise = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1)

/** A heading as our layouts show it: no shouting, no colon, no W I D E letters. */
function tidyHeading(text: string) {
  const plain = text.replace(/\s+/g, " ").replace(/\s*:$/, "").trim()
  if (/^(?:\p{L} )+\p{L}$/u.test(plain))
    return capitalise(KNOWN.get(toKey(plain))?.words ?? plain.replace(/ /g, ""))
  return isCapitals(plain)
    ? capitalise(plain.toLowerCase().replace(/\bi\b/g, "I"))
    : plain
}

type Loose = {
  heading: string
  goes?: Goes | "person"
  lines: Line[]
}

const looksOf = ({ text, size, bold }: Line) =>
  `${size ? Math.round(size * 2) : ""} ${bold} ${isCapitals(text)}`

/** Cuts the lines into parts, one for each heading. The first has none. */
function split(lines: Line[]): Loose[] {
  const known = (text: string) => KNOWN.get(toKey(text))
  const isKnown = (line: Line) => !line.bullet && known(line.text) !== undefined

  // Headings in somebody's own words look like the ones we know, and no other
  // line does.
  const body = new Map<string, number>()
  for (const line of lines)
    body.set(looksOf(line), (body.get(looksOf(line)) ?? 0) + 1)
  const counts = new Map<string, number>()
  for (const line of lines.filter(isKnown))
    counts.set(looksOf(line), (counts.get(looksOf(line)) ?? 0) + 1)
  const sizes = lines.map((line) => line.size ?? 0).sort((a, b) => a - b)
  const usual = sizes.at(sizes.length / 2) ?? 0
  const isLikeKnown = (line: Line, i: number) => {
    const alike = counts.get(looksOf(line)) ?? 0
    return (
      alike >= 2 &&
      alike >= body.get(looksOf(line))! * 0.6 &&
      // An employer in bold looks like a heading, but has dates under it.
      ((line.size ?? 0) > usual + 0.5 ||
        !lines.slice(i + 1, i + 3).some((l) => findDates(l.text)?.isRange))
    )
  }
  // Jobs are often marked as headings too, one level down.
  const level = Math.min(
    ...lines.filter(isKnown).map((line) => line.heading ?? Infinity)
  )
  const isHeading = (line: Line, i: number) =>
    isKnown(line) ||
    (!line.bullet &&
      line.text.length < 60 &&
      (line.heading === level || isLikeKnown(line, i)) &&
      countWords(line.text) <= 6 &&
      !/[\t\d@]|[.,;]$/.test(line.text))

  const parts: Loose[] = [{ heading: "", lines: [] }]
  let isContacts = false
  lines.forEach((line, i) => {
    if (line.column) {
      const next = lines.findIndex((l, j) => j > i && l.column)
      const column = lines.slice(i, next < 0 ? undefined : next)
      const hasHeading = column.some((l, n) => isHeading(l, i + n))
      // Contact details set beside the top of the page belong there, whatever
      // heading they interrupt.
      isContacts = !hasHeading && column.some((l) => EMAIL.test(l.text))
      // A column with headings further down starts with words of its own, which
      // don't belong to whatever the last column ended with.
      if (hasHeading && parts.at(-1)!.lines.length)
        parts.push({ heading: "", lines: [] })
    }
    if (isContacts) {
      parts[0].lines.push(line)
      return
    }
    const part = parts.at(-1)!
    if (isHeading(line, i)) {
      parts.push({
        heading: tidyHeading(line.text),
        goes: known(line.text)?.goes,
        lines: [],
      })
      return
    }
    if (/^references? (?:are |is )?available/i.test(line.text)) {
      parts.push({ heading: "References", goes: "referees", lines: [line] })
      return
    }
    // "Skills: driving, welding", or a heading in the margin beside its text.
    const [, label, after] =
      /^([^:\t]{3,40})[:\t]\s*(.+)$/.exec(line.text) ?? []
    if (label && !line.bullet && part.goes !== "person" && known(label)) {
      parts.push({
        heading: tidyHeading(label),
        goes: known(label)?.goes,
        lines: [
          toLine({ ...line, text: after, size: undefined, bold: undefined }),
        ],
      })
      return
    }
    part.lines.push(line)
  })
  return parts
}

const EMAIL = /[\w.+'-]+@[\w-]+(?:\.[\w-]+)+/
const PHONE = /(?<![\d/])(?:\+|\(?0|\(\+)\d?[\d ().-]{7,16}\d(?!\d)/
const LINK =
  /(?:https?:\/\/|www\.)[^\s|,;]+|^[a-z\d-]+(?:\.[a-z\d-]+)*\.[a-z]{2,}(?:\/\S*)?$|\b(?:linkedin\.com|github\.com|behance\.net)\/[^\s|,;]+/i

const LABELS: [keyof Person | "surname", RegExp][] = [
  ["surname", /^(?:surname|last name|family name|van)$/i],
  ["fullName", /^(?:full )?(?:first )?names?(?: and surname| & surname)?$/i],
  ["email", /^e-?mail(?: address)?$/i],
  [
    "phone",
    /^(?:tel(?:ephone)?|phone|cell(?:phone)?|mobile|contact)(?: (?:no|number|nr|details)s?)?\.?$/i,
  ],
  [
    "location",
    /^(?:(?:home |physical |residential |current |street )?address|location|town|city|residence|based in)$/i,
  ],
  ["link", /^(?:linkedin|website|web|portfolio|github)(?: profile)?$/i],
]
const labelled = (text: string) => {
  const [, label = "", value = ""] =
    /^([^:\t]{2,30}?)\s*[:\t]\s*(.+)$/.exec(text) ?? []
  const found = LABELS.find(([, test]) => test.test(label.trim()))?.[0]
  return found && ([found, value.replace(/\t/g, " ").trim()] as const)
}

const isName = (text: string) =>
  /^[\p{L}\p{M}.'’ -]+$/u.test(text) &&
  countWords(text) >= 2 &&
  countWords(text) <= 6

/** A row such as "Gender | Female" only means something in one piece. */
const joinLabel = (line: Line): Line => {
  const cells = line.text.split("\t")
  return cells.length === 2 && !labelled(line.text) && !EMAIL.test(line.text)
    ? { ...line, text: cells.join(": ") }
    : line
}

/** Takes the person's own details out of the top of the CV, and returns what is left. */
function readPerson(lines: Line[]) {
  const person = newCv().person
  const left: Line[] = []
  const fill = (key: keyof Person, value: string) => {
    if (person[key]) return false
    person[key] = value
    return true
  }
  let surname = ""
  type Piece = Line & { besideContact: boolean; afterContact: boolean }
  const pieces: Piece[] = []

  for (const line of lines) {
    const whole = labelled(line.text)
    const cells = whole ? [line.text] : line.text.split(/\s*[\t|•·]\s*/)
    const before = pieces.length
    let besideContact = false
    for (let text of cells) {
      const named = labelled(text)
      if (named?.[0] === "surname") {
        surname = named[1]
        continue
      }
      if (named && !/email|phone|link/.test(named[0])) {
        if (!fill(named[0], named[1])) left.push({ ...line, text })
        continue
      }
      for (const [key, pattern] of [
        ["email", EMAIL],
        ["link", LINK],
        ["phone", PHONE],
      ] as const) {
        const found = pattern.exec(text)?.[0]
        if (!found || (key === "phone" && found.replace(/\D/g, "").length > 12))
          continue
        if (!fill(key, found.replace(key === "link" ? /[).]+$/ : /^$/, "")))
          continue
        besideContact = true
        text = text.replace(found, "\t")
      }
      // What is left of "Email: … / Cell: …" once the values are gone.
      for (const bit of text.split("\t")) {
        const plain = bit.replace(/^[\s,;/()–-]+|[\s,;/(–-]+$/g, "").trim()
        const label = plain.replace(/\s*:$/, "")
        if (!plain || LABELS.some(([, test]) => test.test(label))) continue
        pieces.push({
          ...line,
          text: plain,
          besideContact: false,
          afterContact: Boolean(person.email || person.phone),
        })
      }
    }
    if (besideContact)
      for (const piece of pieces.slice(before)) piece.besideContact = true
  }

  if (surname && !person.fullName.toLowerCase().includes(surname.toLowerCase()))
    person.fullName = `${person.fullName} ${surname}`.trim()

  const take = (at: number) => (at < 0 ? "" : pieces.splice(at, 1)[0].text)
  const isShort = (p: Piece | undefined) =>
    p !== undefined && !/\d|:/.test(p.text) && countWords(p.text) <= 8
  const isTown = (p: Piece) =>
    isShort(p) &&
    (p.besideContact || /south africa$|,\s*\p{Lu}{2,3}$/u.test(p.text))

  const names = pieces.filter((p) => isName(p.text))
  const biggest = Math.max(...names.map((p) => p.size ?? 0))
  const nameAt = pieces.findIndex((p) =>
    person.fullName
      ? p.text.toLowerCase() === person.fullName.toLowerCase()
      : isName(p.text) && (p.size ?? 0) === biggest
  )
  const name = take(nameAt)
  person.fullName ||= name
  // What somebody does usually sits right under their name.
  const isHeadline = (p: Piece | undefined) =>
    p !== undefined && isShort(p) && !isTown(p)
  person.headline = take(
    nameAt >= 0 && isHeadline(pieces.at(nameAt))
      ? nameAt
      : pieces.findIndex((p) => isHeadline(p) && !p.afterContact)
  )
  person.location ||= take(pieces.findIndex(isTown))
  person.location ||= take(
    pieces.findIndex(
      (p) => p.afterContact && isShort(p) && countWords(p.text) <= 5
    )
  )

  const profile = pieces.filter((p) => countWords(p.text) >= 12)
  left.push(...pieces.filter((p) => !profile.includes(p)))
  return { person, profile, left }
}

const newPart = (heading: string, lines: Line[], goes: Goes): Part => ({
  id: crypto.randomUUID(),
  heading,
  lines,
  goes,
})

/** A good guess for a heading we don't know, from what is under it. */
function guess(lines: Line[]): Goes {
  if (lines.some((line) => !line.bullet && findDates(line.text)?.isRange))
    return "other"
  if (lines.length === 1 && countWords(lines[0].text) > 12) return "text"
  return "list"
}

const NOISE =
  /^(?:page \d+(?: of \d+)?|\d+ ?(?:\/|of) ?\d+|\d|curriculum vitae|cv|r[eé]sum[eé])$/i

export function sortLines(all: Line[]): Draft {
  const lines = all
    .filter(({ text }) => !NOISE.test(text))
    .map((line) => ({
      ...line,
      text: line.text.replace(
        /^(?:curriculum vitae|cv|r[eé]sum[eé])\s*(?:of|for|:|-|–)\s+/i,
        ""
      ),
    }))
  const loose = split(lines)
  const isPersonal = ({ heading, goes }: Loose) => !heading || goes === "person"
  const { person, profile, left } = readPerson(
    loose
      .filter(isPersonal)
      .flatMap(({ goes, lines: own }) =>
        goes === "person" ? own.map(joinLabel) : own
      )
  )
  const parts = loose
    .filter((part) => !isPersonal(part))
    .map((part) =>
      newPart(
        part.heading,
        part.lines,
        // "References available on request" isn't a referee.
        part.goes === "referees" &&
          !part.lines.some((l) => /\d{3}|@/.test(l.text))
          ? "text"
          : ((part.goes as Goes | undefined) ?? guess(part.lines))
      )
    )
  if (profile.length) parts.unshift(newPart("Profile", profile, "text"))
  if (left.length) parts.unshift(newPart("", left, "out"))
  return {
    person,
    parts: parts.filter((part) => part.heading || part.lines.length),
  }
}

/** Starts a new part at one of a part's lines, which becomes its heading. */
export function splitPart(part: Part, at: number): Part[] {
  const line = part.lines[at]
  const rest = part.lines.slice(at + 1)
  const goes = KNOWN.get(toKey(line.text))?.goes
  return [
    { ...part, lines: part.lines.slice(0, at) },
    newPart(
      tidyHeading(line.text.replace(/\t/g, " ")),
      rest,
      goes && goes !== "person" ? goes : guess(rest)
    ),
  ]
}

/** Puts a part, heading and all, at the end of the one before it. */
export const joinParts = (before: Part, part: Part): Part => ({
  ...before,
  lines: [
    ...before.lines,
    ...(part.heading ? [{ text: part.heading }] : []),
    ...part.lines,
  ],
})

const plain = (text: string) => text.replace(/\s*\t\s*/g, " ").trim()
const toCells = (text: string) =>
  text
    .split(/\s*[\t|•·]\s*/)
    .map((cell) => cell.trim())
    .filter(Boolean)

const TITLE =
  /^(?:position(?: held)?|job title|title|role|designation|occupation|qualification|course|degree)\s*[:\t]\s*/i
const PLACE =
  /^(?:company(?: name)?|employer|name of (?:company|employer|institution|school)|organi[sz]ation|institution|school|university|college)\s*[:\t]\s*/i
const PERIOD =
  /^(?:period(?: of employment)?|duration|dates?(?: of employment)?|years?(?: completed| obtained)?|employment period)\s*(?:[:\t]\s*|$)/i
const DUTIES =
  /^(?:key |main |job )?(?:duties|responsibilities|duties and responsibilities|duties & responsibilities)\s*:?$/i

// At the end of a name, so "School principal" and "Bank teller" stay job titles.
const ORGANISATION =
  /^[^,]*\b(?:ltd|pty|inc|cc|plc|llc|university|college|school|hospital|clinic|bank|group|institute|municipality|company|services|solutions|academy|holdings|stores?|supermarket|centre|center|hotel|restaurant|mine|farm|agency|department|foundation|trust)\)?\.?(?:,|$|\s[–—-]\s)|^(?:university|department|city) of /i

// Only a hint about which of two names is the job. Work of any kind gets through
// without it, and the review has a button to swap them.
const ROLE =
  /\b(?:senior|junior|head|lead|chief|assistant|manager|supervisor|officer|clerk|engineer|developer|teacher|nurse|driver|cashier|intern|apprentice|technician|administrator|coordinator|consultant|director|specialist|operator|artisan|labourer|cleaner|waiter|chef|mechanic|electrician|designer|analyst|guard|volunteer|certificate|diploma|degree|bachelor|master|bsc|ba|matric|grade|nqf)\b/i

const looksLikePlace = (text: string) =>
  Number(ORGANISATION.test(text)) - Number(ROLE.test(text))

function isAnchor(line: Line, topic: Topic) {
  if (line.bullet) return false
  const dates = findDates(line.text)
  if (!dates || countWords(dates.rest) > 16) return false
  if (dates.isRange || !dates.rest) return true
  // One year on its own could be part of a sentence: "Won the 2019 award".
  const isAtEdge =
    /(?:^|\t)[^\t]*(?:19|20)\d\d[).]?$/.test(line.text) ||
    /^\(?(?:19|20)\d\d\b/.test(line.text)
  const isSentence =
    /\b(?:in|by|since|of|from|for|until) (?:\p{L}+ )?\d{4}\)?\.?$/iu
  return topic !== "work"
    ? isAtEdge && !isSentence.test(line.text)
    : dates.rest !== line.text && /\t/.test(line.text) && isAtEdge
}

function toEntries(all: Line[], topic: Topic, swapped = false): Entry[] {
  const lines = all.filter((line) => !DUTIES.test(line.text))
  // The top row of a table says which column is which.
  const top = lines.findIndex(
    ({ text }) =>
      text.includes("\t") &&
      toCells(text).every((cell) =>
        [TITLE, PLACE, PERIOD].some((label) => label.test(`${cell}:`))
      )
  )
  let isPlaceFirst: boolean | undefined
  if (top >= 0) {
    const cells = lines.splice(top, 1)[0].text.split("\t")
    const at = (label: RegExp) => cells.findIndex((c) => label.test(`${c}:`))
    isPlaceFirst = at(PLACE) >= 0 && at(PLACE) < at(TITLE)
  }
  /** People write the job or the employer first, but the same way throughout. */
  const finish = (entries: Entry[]) => {
    const votes = entries
      .filter((entry) => entry.place)
      .map(({ title, place }) =>
        Math.sign(looksLikePlace(title) - looksLikePlace(place))
      )
    isPlaceFirst ??= votes.reduce((sum, vote) => sum + vote, 0) > 0
    return isPlaceFirst === swapped
      ? entries
      : entries.map((entry) =>
          entry.place
            ? { ...entry, title: entry.place, place: entry.title }
            : entry
        )
  }

  const anchors = lines.flatMap((line, i) => (isAnchor(line, topic) ? [i] : []))
  const isHeader = (i: number) =>
    i < lines.length &&
    !lines[i].bullet &&
    countWords(lines[i].text) <= 12 &&
    !/[.;]$/.test(lines[i].text)

  /** `head` is the lines naming it, with dates taken out. The rest are details. */
  const build = (
    head: string[],
    details: Line[],
    dates?: ReturnType<typeof findDates>
  ) => {
    const entry = newItem("entries")
    let cells: string[] = []
    for (const line of head) {
      if (TITLE.test(line)) entry.title ||= plain(line.replace(TITLE, ""))
      else if (PLACE.test(line)) entry.place ||= plain(line.replace(PLACE, ""))
      else cells.push(...toCells(line.replace(PERIOD, "")))
    }
    if (cells.length === 1 && !entry.title && !entry.place) {
      const [, first, second] =
        /^(.+?)(?:\s+[–—-]\s+|\s+(?:at|@)\s+|,\s+)(.+)$/.exec(cells[0]) ?? []
      if (first) cells = [first, second]
    }
    if (!entry.title) entry.title = cells.shift() ?? ""
    entry.place = [entry.place, ...cells].filter(Boolean).join(", ")
    if (dates) {
      entry.from = dates.from
      entry.to = dates.to
      entry.current = dates.current
      // One date for a job is when it began. For a course it's when it ended.
      if (!dates.isRange && topic === "work")
        [entry.from, entry.to] = [entry.to, entry.from]
    }
    entry.details = details.map((line) => plain(line.text)).join("\n")
    return entry
  }

  if (!anchors.length) {
    const hasBullets = lines.some((line) => line.bullet)
    if (!hasBullets)
      return finish(
        topic === "work" && lines.length
          ? [
              build(
                lines.slice(0, 2).map((l) => l.text),
                lines.slice(2)
              ),
            ]
          : lines.map((line) => build([line.text], []))
      )
    const starts = lines.flatMap((line, i) =>
      !line.bullet && (i === 0 || lines[i - 1].bullet) ? [i] : []
    )
    if (starts[0] !== 0) starts.unshift(0)
    return finish(
      starts.map((start, n) => {
        const group = lines.slice(start, starts[n + 1])
        const bullet = group.findIndex((line) => line.bullet)
        const end = Math.min(bullet < 0 ? group.length : bullet, 2)
        return build(
          group.slice(0, end).map((l) => l.text),
          group.slice(end)
        )
      })
    )
  }

  // How many lines sit above the first date shows how many do for the others.
  let above = 0
  while (above < 3 && above < anchors[0] && isHeader(anchors[0] - above - 1))
    above++

  let used = 0
  const heads: { start: number; end: number; anchor: number }[] = []
  anchors.forEach((anchor, n) => {
    let start = anchor
    while (start > used && anchor - start < above && isHeader(start - 1))
      start--
    const next = anchors.at(n + 1)
    const limit =
      next === undefined ? lines.length : Math.max(anchor + 1, next - above)
    const named = () =>
      lines
        .slice(start, end)
        .map((l, i) =>
          start + i === anchor ? findDates(l.text)!.rest : l.text
        )
        .flatMap((text) => toCells(text.replace(PERIOD, ""))).length
    let end = anchor + 1
    while (named() < 2 && end < limit && isHeader(end)) end++
    heads.push({ start, end, anchor })
    used = end
  })
  return finish(
    heads.map(({ start, end, anchor }, n) => {
      const dates = findDates(lines[anchor].text)!
      const head = lines
        .slice(start, end)
        .map((line, i) => (start + i === anchor ? dates.rest : line.text))
      // Anything before the first job is kept with it.
      const before = n === 0 ? lines.slice(0, start) : []
      const after = lines.slice(end, heads.at(n + 1)?.start)
      return build(head, [...before, ...after], dates)
    })
  )
}

function toListBody(lines: Line[]) {
  return lines
    .flatMap(({ text }) => {
      const cells = toCells(text)
      if (cells.length > 1) return cells
      const items = text.split(/\s*[,;]\s+/)
      // "Driving, welding, cashing up" is a list. A sentence with commas isn't.
      return items.length > 2 &&
        !/[.:]/.test(text) &&
        items.every((i) => countWords(i) <= 5)
        ? items.map((item) => item.replace(/^and /, ""))
        : [plain(text)]
    })
    .filter(Boolean)
    .join("\n")
}

const EXPIRES =
  /\(?\b(?:valid (?:to|until|till)|expir(?:es|y)(?: date)?(?: on)?|exp)\.?:?\s*/i
const NUMBER =
  /(?:\b(?:registration |reg\.? |licen[cs]e |certificate )?(?:number|no|nr|reg)\b\.?:?\s*)((?=[^\t]*\d)[\p{L}\d][\p{L}\d /-]{2,24})/iu

function toCredentials(lines: Line[]) {
  const items: Credential[] = []
  for (const { text } of lines) {
    let rest = text
    const item = newItem("credentials")
    const expiry = EXPIRES.exec(rest)
    if (expiry) {
      item.expires = rest
        .slice(expiry.index + expiry[0].length)
        .split("\t")[0]
        .replace(/\)$/, "")
        .trim()
      rest = rest.replace(expiry[0] + item.expires, "\t")
    }
    const number = NUMBER.exec(rest)
    if (number) {
      item.number = number[1].trim()
      rest = rest.replace(number[0], "\t")
    }
    const [name = "", ...issuer] = toCells(rest).flatMap((cell, i) =>
      i === 0 ? cell.split(/,\s+(?=[^,]+$)/) : [cell]
    )
    const trim = (words: string) => words.replace(/^[\s,()–-]+|[\s,(–-]+$/g, "")
    item.name = trim(name)
    item.issuer = trim(issuer.join(", "))
    // A line with only a number or a date belongs to the one above it.
    const last = items.at(-1)
    if (last && !item.name && !item.issuer) {
      last.number ||= item.number
      last.expires ||= item.expires
    } else items.push(item)
  }
  return items
}

function toReferees(lines: Line[]) {
  const items: Referee[] = []
  let item = newItem("referees")
  const flush = () => {
    if (itemHasContent(item)) items.push(item)
    item = newItem("referees")
  }
  for (const { text } of lines) {
    const phone = PHONE.exec(text)?.[0]
    const email = EMAIL.exec(text)?.[0]
    const words = toCells(
      text
        .replace(phone ?? "\0", "\t")
        .replace(email ?? "\0", "\t")
        .replace(
          /(?:^|(?<=[\t\s/]))(?:name|tel|phone|cell|mobile|contact|e-?mail|position|company)(?: (?:no|number|details))?\.?\s*:\s*/gi,
          "\t"
        )
    )
      .map((cell) => cell.replace(/^[\s,/–-]+|[\s,/–-]+$/g, ""))
      .filter(Boolean)
    // Somebody else starts once this one can be reached.
    if (words.length && (item.phone || item.email)) flush()
    for (const word of words) {
      if (item.name) item.role = [item.role, word].filter(Boolean).join(", ")
      else {
        const [name, role = ""] = word.split(/,\s+(.+)/)
        item.name = name
        item.role = role
      }
    }
    if (phone)
      item.phone = [item.phone, phone.trim()].filter(Boolean).join(" / ")
    if (email) item.email ||= email
  }
  flush()
  return items
}

export function toSection({
  heading,
  lines,
  goes,
  swapped,
}: Part): Section | undefined {
  if (goes === "out") return
  if (goes === "text")
    return {
      ...newSection({ title: heading, kind: "text" }),
      kind: "text",
      body: lines.map((line) => plain(line.text)).join("\n"),
    }
  if (goes === "list")
    return {
      ...newSection({ title: heading, kind: "list" }),
      kind: "list",
      body: toListBody(lines),
    }
  const id = crypto.randomUUID()
  if (goes === "credentials")
    return { id, title: heading, kind: goes, items: toCredentials(lines) }
  if (goes === "referees")
    return { id, title: heading, kind: goes, items: toReferees(lines) }
  return {
    id,
    title: heading,
    kind: "entries",
    topic: goes,
    items: toEntries(lines, goes, swapped),
  }
}

export function toCv({ person, parts }: Draft): Cv {
  return cleanCv({
    ...newCv(),
    person,
    sections: parts.flatMap(
      (part) =>
        toSection({ ...part, heading: part.heading || "Other details" }) ?? []
    ),
  })
}
