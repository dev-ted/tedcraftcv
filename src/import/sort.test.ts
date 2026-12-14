import { Document, Packer, Paragraph, Table, TableCell, TableRow } from "docx"
import { expect, test } from "vitest"
import { formatDates } from "@/cv/model"
import type { Cv } from "@/cv/model"
import { findDates } from "./dates"
import { toLine } from "./line"
import { joinParts, sortLines, splitPart, toCv, toSection } from "./sort"
import { readWord } from "./word"

// Invented people.
const HANDMADE = `CURRICULUM VITAE OF SIPHO MASEKO
Diesel mechanic
Witbank | 083 555 0122 | sipho@example.com

I am a qualified diesel mechanic with eight years on haulage trucks and a clean safety record.

W O R K  E X P E R I E N C E
Diesel Mechanic, Kopano Haulage (2020 - present)
- Rebuilt 22 engines in 2025, with 1 return
- Look after 40 trucks
Apprentice, Highveld Diesel (Jan '14 – March 2017)
* Serviced brakes and clutches

Education:
N3 Motor Mechanics, Witbank TVET College, 2013

Skills: Engines, gearboxes, hydraulics, welding
Licences
Driver's licence, Code 14, valid until 2028
Red Seal, Diesel Mechanic, No. RS 12345
Referees
Mr T. Dube, Workshop Manager, 011 555 0123
Ms N. Khumalo
Fleet Manager
n.khumalo@example.com`

const read = (text: string) =>
  text
    .split("\n")
    .map((line) => toLine({ text: line }))
    .filter((line) => line.text)

const entriesOf = (cv: Cv, title: string) => {
  const section = cv.sections.find((s) => s.title === title)
  return section?.kind === "entries"
    ? section.items.map((e) => [e.title, e.place, formatDates(e), e.details])
    : undefined
}

test("a plain CV is sorted", () => {
  const cv = toCv(sortLines(read(HANDMADE)))
  expect(cv.person).toMatchObject({
    fullName: "SIPHO MASEKO",
    headline: "Diesel mechanic",
    phone: "083 555 0122",
    email: "sipho@example.com",
    location: "Witbank",
  })
  expect(cv.sections.map((s) => [s.title, s.kind])).toEqual([
    ["Profile", "text"],
    ["Work experience", "entries"],
    ["Education", "entries"],
    ["Skills", "list"],
    ["Licences", "credentials"],
    ["Referees", "referees"],
  ])
  expect(entriesOf(cv, "Work experience")).toEqual([
    [
      "Diesel Mechanic",
      "Kopano Haulage",
      "2020 – Present",
      "Rebuilt 22 engines in 2025, with 1 return\nLook after 40 trucks",
    ],
    [
      "Apprentice",
      "Highveld Diesel",
      "Jan 2014 – Mar 2017",
      "Serviced brakes and clutches",
    ],
  ])
  expect(cv.sections[5]).toMatchObject({
    items: [
      { name: "Mr T. Dube", role: "Workshop Manager", phone: "011 555 0123" },
      { name: "Ms N. Khumalo", role: "Fleet Manager" },
    ],
  })
})

test("no word is lost: each is on the new CV or shown as left out", () => {
  const draft = sortLines(read(`${HANDMADE}\nGender: Male\nHobbies\nSoccer`))
  const kept = JSON.stringify([
    toCv(draft),
    draft.parts.filter((part) => part.goes === "out"),
  ]).toLowerCase()
  const said = HANDMADE.replace(/.*?(?=SIPHO)/, "").replace(
    "W O R K  E X P E R I E N C E",
    ""
  )
  // Dates and labels are read, not copied.
  const read_ = /^(?:present|until|valid|no|jan|march|14)$/i
  for (const word of said.match(/[\p{L}\d]+/gu) ?? [])
    if (!read_.test(word)) expect(kept).toContain(word.toLowerCase())
})

test("a form made of tables, with the employer first", async () => {
  const row = (...cells: string[]) =>
    new TableRow({
      children: cells.map(
        (text) => new TableCell({ children: [new Paragraph(text)] })
      ),
    })
  const file = await Packer.toBuffer(
    new Document({
      sections: [
        {
          children: [
            new Paragraph("PERSONAL DETAILS"),
            new Table({
              rows: [
                row("Surname", "Mokoena"),
                row("First Names", "Lerato Grace"),
                row("Identity Number", "9001010000080"),
                row("Contact Number", "082 555 0147 / 011 555 0199"),
              ],
            }),
            new Paragraph("QUALIFICATIONS"),
            new Table({
              rows: [
                row("Institution", "Qualification", "Year"),
                row("Orlando High", "Matric", "2008"),
                row("Boston City Campus", "Certificate in Retail", "2010"),
              ],
            }),
            new Paragraph("WORK EXPERIENCE"),
            ...[
              "Company: Shoprite",
              "Position: Cashier",
              "Period: 01/2012 - 06/2018",
              "Duties:",
              "• Balancing cash daily",
              "Company: Pick n Pay",
              "Position: Supervisor",
              "Period: July 2018 – to date",
              "• Handle refunds & returns",
            ].map((text) => new Paragraph(text)),
          ],
        },
      ],
    })
  )
  const draft = sortLines(readWord(new Uint8Array(file)))
  const cv = toCv(draft)
  expect(cv.person).toMatchObject({
    fullName: "Lerato Grace Mokoena",
    phone: "082 555 0147",
  })
  // Personal numbers stay off the new CV unless somebody puts them there.
  expect(JSON.stringify(cv)).not.toContain("9001010000080")
  expect(draft.parts[0]).toMatchObject({ goes: "out", heading: "" })
  expect(draft.parts[0].lines[0].text).toContain("9001010000080")
  expect(entriesOf(cv, "Qualifications")).toEqual([
    ["Matric", "Orlando High", "2008", ""],
    ["Certificate in Retail", "Boston City Campus", "2010", ""],
  ])
  expect(entriesOf(cv, "Work experience")).toEqual([
    ["Cashier", "Shoprite", "Jan 2012 – Jun 2018", "Balancing cash daily"],
    [
      "Supervisor",
      "Pick n Pay",
      "Jul 2018 – Present",
      "Handle refunds & returns",
    ],
  ])
})

test.each([
  ["2019 – 2021", "2019 – 2021"],
  ["Jan – Mar 2020", "Jan 2020 – Mar 2020"],
  ["15/03/2018 to 01/02/2020", "Mar 2018 – Feb 2020"],
  ["2018-03 - 2020-11", "Mar 2018 – Nov 2020"],
  ["Sept. 2021 until now", "Sep 2021 – Present"],
  ["since May 2022", "May 2022 – Present"],
  ["Mei 2019 tot hede", "May 2019 – Present"],
  ["1 June 2016 - 31 December 2017", "Jun 2016 – Dec 2017"],
])("%s is read as dates", (text, dates) => {
  const found = findDates(`Cook ${text}`)!
  expect(formatDates(found)).toBe(dates)
  expect(found.rest).toBe("Cook")
})

test.each(["Marketing 100 2000s", "082 555 2019", "Order 120199", "Decorated"])(
  "%s isn't a date",
  (text) => expect(findDates(text)).toBeUndefined()
)

test("a part can be split, joined, and have its names swapped", () => {
  const [part] = sortLines(
    read("Work\nCook, Sam's\t2020 – 2021\nThings I fixed\nA boat")
  ).parts
  const [work, fixed] = splitPart(part, 1)
  expect(work.lines).toHaveLength(1)
  expect(fixed).toMatchObject({ heading: "Things I fixed", goes: "list" })
  expect(joinParts(work, fixed).lines.map((l) => l.text)).toEqual(
    part.lines.map((l) => l.text)
  )
  expect(toSection({ ...work, swapped: true })).toMatchObject({
    items: [{ title: "Sam's", place: "Cook" }],
  })
})
