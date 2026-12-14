import { expect, test } from "vitest"
import { TEMPLATE_IDS } from "./design"
import { newCv, newItem } from "./model"
import type { Cv, Entry, Moment } from "./model"
import { sampleCv } from "./samples"
import { findTips, tipKey } from "./tips"

const NOW = new Date(2026, 11, 14)
const moment = (text = ""): Moment => {
  const [a, b] = text.split("/")
  return b ? { month: a, year: b } : { month: "", year: a }
}
const job = (title: string, from: string, to: string, details = "") => ({
  ...newItem("entries"),
  title,
  place: "Somewhere Ltd",
  from: moment(from),
  to: moment(to === "now" ? "" : to),
  current: to === "now",
  details,
})

function cvWith(...jobs: Entry[]) {
  const cv = newCv()
  cv.person.phone = "+27 82 111 2222"
  const work = cv.sections[1]
  if (work.kind === "entries") work.items = jobs
  return cv
}
const rules = (cv: Cv) => findTips(cv, NOW).map(({ rule }) => rule)
const only = (cv: Cv) => {
  const found = findTips(cv, NOW)
  expect(found.map(({ rule }) => rule)).toHaveLength(1)
  return found[0]
}
const line = (text: string, to = "now") =>
  cvWith(job("Cook", "1/2024", to, text))

test("a blank CV is left alone", () => {
  expect(findTips(newCv(), NOW)).toEqual([])
  const named = newCv()
  named.person.fullName = "Ana"
  expect(findTips(named, NOW)).toEqual([])
})

test.each(TEMPLATE_IDS)(
  "a good CV gets no tips beyond being the example (%s)",
  (template) => {
    const found = rules(sampleCv(template))
    expect(found.length).toBeGreaterThan(3)
    expect(new Set(found)).toEqual(new Set(["example"]))
  }
)

// Each of these looks a little like a fault, and isn't one.
test.each([
  ["a current job in the present tense", line("Manage 3 kitchens")],
  [
    "a noun first",
    cvWith(job("Nurse", "1/2024", "11/2026", "Lead nurse on 2 wards")),
  ],
  ["a vague opening with a number", line("Responsible for 14 nurses")],
  ["one short line", line("Baked bread")],
  ["amounts in words", line("Baked bread daily\nTrained juniors")],
  ["another language", line("Verantwoordelik vir 3 winkels\nBestuur 'n span")],
  [
    "a three month break",
    cvWith(job("B", "6/2024", "now"), job("A", "1/2020", "2/2024")),
  ],
  [
    "years that touch",
    cvWith(job("B", "2020", "now"), job("A", "2015", "2019")),
  ],
  [
    "two jobs at once",
    cvWith(job("B", "1/2022", "now"), job("A", "1/2015", "6/2024")),
  ],
  [
    "a job with no dates, which may fill the gap",
    cvWith(
      job("B", "1/2024", "now"),
      job("C", "", "now"),
      job("A", "1/2015", "1/2018")
    ),
  ],
  [
    "a very old gap",
    cvWith(job("B", "1/2012", "now"), job("A", "1/2005", "1/2008")),
  ],
])("%s is fine", (_, cv) => {
  expect(findTips(cv, NOW)).toEqual([])
})

test("a place, a certificate and long numbers that only look private are fine", () => {
  const cv = line("Scanned 9780306406157 and 8001015009088 parcels")
  cv.person.location = "Unit 4, Khayelitsha"
  cv.sections.push({
    id: "c",
    title: "Certificates",
    kind: "credentials",
    items: [{ ...newItem("credentials"), name: "First aid", expires: "2026" }],
  })
  expect(findTips(cv, NOW)).toEqual([])
})

test.each<[string, Cv, string]>([
  [
    "tense",
    line("Handle 40 returns a day", "6/2026"),
    "“Handled”, not “Handle”",
  ],
  ["tense", line("Ensuring 9 tills balance", "6/2026"), "“Made sure”"],
  [
    "vague",
    line("Responsible for servicing trucks"),
    "“Responsible for” hides",
  ],
  ["noAmounts", line("Baked bread\nServed customers"), "how much or how often"],
  ["repeats", line("Baked 2 pies\nBaked 3 tarts\nBaked 4 buns"), "“Baked”"],
  ["dates", cvWith(job("Cook", "6/2024", "1/2023")), "ends before it starts"],
  ["dates", cvWith(job("Cook", "6/2024", "")), "I still work here"],
  ["dates", cvWith(job("Cook", "21", "now")), "in full"],
  ["dates", cvWith(job("Cook", "6/2062", "now")), "hasn't come yet"],
  [
    "order",
    cvWith(job("A", "1/2020", "1/2022"), job("B", "2/2022", "now")),
    "more recent than A",
  ],
])("%s is pointed out", (rule, cv, advice) => {
  const tip = only(cv)
  expect(tip.rule).toBe(rule)
  expect(tip.advice).toContain(advice)
})

test("a gap names its months, unless studying fills it", () => {
  const cv = cvWith(job("B", "4/2024", "now"), job("A", "1/2019", "1/2023"))
  expect(only(cv)).toMatchObject({ rule: "gap", quote: "Feb 2023 to Mar 2024" })
  const study = cv.sections[2]
  if (study.kind === "entries")
    study.items.push(job("Diploma", "2/2023", "3/2024"))
  expect(rules(cv)).toEqual([])
})

test("a gap between bare years claims no more than they do", () => {
  const cv = cvWith(job("B", "2022", "now"), job("A", "2015", "2019"))
  expect(only(cv).quote).toBe("2020 to 2021")
})

test("private numbers are caught, and not repeated", () => {
  const cv = line("Served 80 people a day")
  // A made-up number with a valid check digit.
  cv.person.headline = "ID 800101 5009 087"
  const tip = only(cv)
  expect(tip.rule).toBe("idNumber")
  expect(JSON.stringify(tip)).not.toContain("5009")
  cv.person.headline = "Bank account: 62 1234 56789"
  expect(only(cv).rule).toBe("bankAccount")
  expect(JSON.stringify(only(cv))).not.toContain("1234")
})

test("how to reach somebody is checked", () => {
  const cv = line("Served 80 people a day")
  cv.person.location = "12 Long Street, Cape Town"
  expect(only(cv).rule).toBe("street")
  cv.person.location = ""
  cv.person.phone = ""
  expect(only(cv).rule).toBe("noContact")
  cv.person.email = "ana@gmail"
  expect(only(cv).rule).toBe("badEmail")
})

test("registers want a number, and nothing should be out of date", () => {
  const cv = newCv()
  cv.person.phone = "1"
  const nursing = {
    ...newItem("credentials"),
    name: "South African Nursing Council",
  }
  cv.sections = [{ id: "c", title: "", kind: "credentials", items: [nursing] }]
  expect(only(cv)).toMatchObject({ elementId: `${nursing.id}-number` })
  nursing.number = "14-1"
  nursing.expires = "March 2025"
  expect(only(cv)).toMatchObject({ elementId: `${nursing.id}-expires` })
})

test("a dismissed tip stays gone until the words change", () => {
  const cv = line("Responsible for trucks")
  cv.dismissed = [tipKey(only(cv))]
  expect(findTips(cv, NOW)).toEqual([])
  const work = cv.sections[1]
  if (work.kind === "entries") work.items[0].details = "In charge of trucks"
  expect(rules(cv)).toEqual(["vague"])
})

test("huge and hostile text is read quickly", () => {
  const started = performance.now()
  for (const text of ["1 ", "a ", "account ", "12 x", "20"])
    findTips(line(text.repeat(20_000)), NOW)
  const cv = newCv()
  cv.person.location = "1 x".repeat(20_000)
  cv.person.email = "a@".repeat(20_000)
  findTips(cv, NOW)
  expect(performance.now() - started).toBeLessThan(1500)
})
