import { expect, test } from "vitest"
import { printedText } from "./clean"
import { TEMPLATE_IDS } from "./design"
import { fileName, newCv, newItem, newSection } from "./model"
import type { Cv, Section } from "./model"
import { publicCopy, townOnly } from "./public"
import { SOLID_JPEG } from "./photo.test"
import { sampleCv } from "./samples"

function withText(body: string, title = "Profile"): Cv {
  const cv = newCv()
  const section = newSection({ title, kind: "text" })
  cv.person = {
    ...cv.person,
    fullName: "Lerato Mokoena",
    email: "lerato@example.com",
    phone: "082 555 0147",
  }
  return { ...cv, sections: [{ ...section, body } as Section] }
}
const kindsIn = (line: string) =>
  publicCopy(withText(line))
    .found.map(({ kind }) => kind)
    .filter((kind) => kind !== "phone")

test.each([
  ["ID number: 900101 5009 08 7", "identity"],
  ["ID No 9001015009087", "identity"],
  ["My number is 9001015009087", "identity"],
  ["- Date of birth: 1 January 1990", "identity"],
  ["DOB 1990/01/01", "identity"],
  ["D.O.B.: 01-01-1990", "identity"],
  ["Born in Durban on 3 May 1988", "identity"],
  ["Gender: Female", "identity"],
  ["Marital status - Married", "identity"],
  ["Nationality\tSouth African", "identity"],
  ["Passport no: A01234567", "identity"],
  ["FNB account number 62001234567", "identity"],
  ["Home address: 14 Vilakazi Street, Soweto", "address"],
  ["14 Vilakazi Street, Soweto, 1804", "address"],
  ["PO Box 1204, Polokwane", "address"],
  ["Ask Mrs Dube on 011 555 0199", "people"],
  ["Ask Mrs Dube on (011) 555-0199", "people"],
  ["Ask Mrs Dube on +27 83 555 0199", "people"],
  ["Manager: dube@example.com", "people"],
  ["Reference: Mrs Dube, head of nursing", "people"],
])("%s is left out", (line, kind) => {
  expect(kindsIn(line)).toEqual([kind])
  const copy = publicCopy(withText(`Kept before\n${line}\nKept after`))
  expect((copy.cv.sections[0] as { body: string }).body).toBe(
    "Kept before\nKept after"
  )
})

test.each([
  "Cared for patients aged 60 and over",
  "Raised R1 200 000 for a health project in 2019-2021",
  "Opened 12 bank accounts a day",
  "Resurfaced 14 km of road",
  "Managed accounts: 40 clients, no arrears",
  "Reduced the error rate from 10 to 2",
  "Taught identity and citizenship to grade 9",
  "Born problem solver",
  "Order 4500123456 delivered early",
  "Write to lerato@example.com",
])("%s stays", (line) => expect(kindsIn(line)).toEqual([]))

test("only the sentence goes, not the paragraph around it", () => {
  const { cv } = publicCopy(
    withText("I bake bread. My ID number: 9001015009087. I lead a team of 4.")
  )
  // "My ID number" isn't a label at the start, but the number gives it away.
  expect((cv.sections[0] as { body: string }).body).toBe(
    "I bake bread. I lead a team of 4."
  )
})

test.each([
  ["14 Vilakazi Street, Soweto, 1804", "Soweto"],
  [
    "Flat 3, Sunny Gardens, 9 Main Rd, Howick, KwaZulu-Natal",
    "Howick, KwaZulu-Natal",
  ],
  ["7 Long St\nCape Town 8001", "Cape Town"],
  ["14 Vilakazi Street", ""],
  ["St Helena Bay, Western Cape", "St Helena Bay, Western Cape"],
  ["Howick", "Howick"],
  ["Bloemfontein 9301", "Bloemfontein 9301"],
])("%s shows only the town", (address, town) =>
  expect(townOnly(address)).toBe(town)
)

test("referees, licence numbers and the phone go, and the original is untouched", () => {
  const cv = withText("Runs a ward of 30 beds")
  cv.person.location = "14 Vilakazi Street, Soweto"
  const licences = newSection({ title: "Licences", kind: "credentials" })
  const referees = newSection({ title: "Who to ask", kind: "referees" })
  if (licences.kind !== "credentials" || referees.kind !== "referees")
    throw new Error("expected items")
  licences.items = [
    { ...newItem("credentials"), name: "SANC", number: "15234567" },
  ]
  referees.items = [
    { ...newItem("referees"), name: "Grace Dube", phone: "011 555 0199" },
  ]
  cv.sections.push(licences, referees)
  const before = structuredClone(cv)

  const copy = publicCopy(cv)
  const text = printedText(copy.cv)
  expect(cv).toEqual(before)
  for (const secret of ["Vilakazi", "15234567", "Dube", "555", "Who to ask"])
    expect(text).not.toContain(secret)
  for (const kept of ["Soweto", "SANC", "30 beds", "lerato@example.com"])
    expect(text).toContain(kept)

  // Anything can be put back, one at a time.
  const phone = copy.found.filter(({ kind }) => kind === "phone")
  const again = publicCopy(cv, phone)
  expect(again.found).toEqual(copy.found)
  expect(printedText(again.cv)).toContain("082 555 0147")
  expect(printedText(again.cv)).not.toContain("Dube")
  expect(printedText(publicCopy(cv, copy.found).cv)).toBe(printedText(cv))
})

test("written-out references go with their heading", () => {
  const { found, cv } = publicCopy(
    withText("Grace Dube\nJoe Nel", "References")
  )
  expect(found).toContainEqual({ kind: "people", text: "Grace Dube, Joe Nel" })
  expect(cv.sections).toEqual([])
})

test("the examples only lose what is really private", () => {
  for (const id of TEMPLATE_IDS) {
    const { found } = publicCopy(sampleCv(id))
    expect(found.filter(({ kind }) => /address|identity/.test(kind))).toEqual(
      []
    )
  }
})

test("a public copy can't be mistaken for the real file", () => {
  expect(fileName(withText(""), "pdf", true)).toBe(
    "Lerato-Mokoena-CV-public.pdf"
  )
})

test("a public copy leaves the photo out unless it is put back", async () => {
  const cv = { ...sampleCv("placard"), photo: SOLID_JPEG }
  const before = structuredClone(cv)
  const copy = publicCopy(cv)
  expect(copy.cv.photo).toBeUndefined()
  expect(copy.found).toContainEqual({ kind: "photo", text: "Profile photo" })
  expect(cv).toEqual(before)
  const kept = publicCopy(
    cv,
    copy.found.filter(({ kind }) => kind === "photo")
  )
  expect(kept.cv.photo).toBe(SOLID_JPEG)
})

test("long text doesn't slow it down", () => {
  const start = performance.now()
  publicCopy(withText("0 1 ( 2 - ".repeat(5000) + "\n" + "a@".repeat(5000)))
  publicCopy(withText("a".repeat(50_000) + "\n" + "1 a b ".repeat(5000)))
  expect(performance.now() - start).toBeLessThan(1000)
})
