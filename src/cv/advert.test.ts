import { expect, test } from "vitest"
import { LONGEST_ADVERT, compareAdvert, stem } from "./advert"
import type { Piece } from "./advert"
import { newCv } from "./model"
import { sampleCv } from "./samples"

const show = (line: Piece[]) =>
  line.map(({ text, isMissing }) => (isMissing ? `[${text}]` : text)).join("")

const compare = (cv: string, advert: string) => {
  const blank = newCv()
  const [profile] = blank.sections
  if (profile.kind === "text") profile.body = cv
  const { missing, covered, unchecked } = compareAdvert(blank, advert)
  return { missing: missing.map(show), covered: covered.map(show), unchecked }
}

test.each([
  "manage managed managing manager management",
  "supervise supervised supervisor supervising supervision",
  "drive driver driving drove",
  "nurse nurses nursing",
  "sell sold selling sales",
  "plan planned planning",
  "electric electrical electrician electricity",
  "organise organize organised organisation organization",
  "licence license licensed",
  "weld welder welding welded",
  "account accounts accounting accountant",
])("%s count as one word", (words) => {
  expect(new Set(words.split(" ").map(stem)).size).toBe(1)
})

test.each([
  ["customer", "customs"],
  ["cash", "cashew"],
  ["nurse", "nursery"],
  ["C++", "C#"],
  ["paint", "pain"],
])("%s and %s stay apart", (a, b) => {
  expect(compare(a, `Experience with ${b}`).missing).toHaveLength(1)
})

test("an advert is sorted into what is missing, covered and not compared", () => {
  const advert = `Warehouse Supervisor
Location: Epping
ABC Foods is a leading distributor of frozen foods. We are proud of our family.

Requirements:
• Grade 12
• 3 – 5 years' experience in a warehouse
• Valid forklift licence (counterbalance)
• Computer literate (Excel and SAP)
• Good communication skills
Duties:
1. Supervise a team of 15 pickers
2. Receive and check stock
How to apply:
Send your CV to jobs@abcfoods.example. Only shortlisted people are contacted.`
  expect(
    compare(
      "Supervised 9 warehouse pickers. Matric. Received stock. Excel.",
      advert
    )
  ).toEqual({
    missing: [
      "Valid [forklift licence] ([counterbalance])",
      "[Computer] literate (Excel and [SAP])",
    ],
    covered: [
      "Warehouse Supervisor",
      "Grade 12",
      "3 – 5 years' experience in a warehouse",
      "Supervise a team of 15 pickers",
      "Receive and check stock",
    ],
    unchecked: [
      "Location: Epping",
      "ABC Foods is a leading distributor of frozen foods.",
      "We are proud of our family.",
      "Good communication skills",
      "Send your CV to jobs@abcfoods.example.",
      "Only shortlisted people are contacted.",
    ],
  })
})

test("an advert with no headings or bullets is still read", () => {
  const { missing, unchecked } = compare(
    "Registered with the South African Nursing Council",
    "We need a Registered Nurse (RN). You must be registered with the South African Nursing Council (SANC) and hold ACLS. SANC annual receipt. We offer medical aid."
  )
  expect(missing).toEqual([
    "You must be registered with the South African Nursing Council (SANC) and hold [ACLS].",
    "SANC [annual receipt].",
  ])
  expect(unchecked).toEqual(["We offer medical aid."])
})

test("a heading with no colon doesn't swallow what follows", () => {
  const { missing } = compare(
    "x",
    `Developer
About us
We build software.
What you'll do
- Look after our GraphQL services
Benefits
- Free lunch
Nice to have
- Experience with Docker`
  )
  expect(missing).toEqual([
    "Look after our [GraphQL] services",
    "Experience with [Docker]",
  ])
})

test("numbers that name something are kept with their word", () => {
  expect(compare("Code 10 licence", "Code 14 licence").missing).toEqual([
    "[Code 14] licence",
  ])
  expect(compare("Grade 12", "Matric certificate").covered).toHaveLength(1)
})

test("an advert in Afrikaans is read too", () => {
  const { missing, unchecked } = compare(
    "Graad 12",
    "Vereistes:\n- Graad 12\n- Vaardig in Pastel\nAansoek: Stuur jou CV na a@b.example"
  )
  expect(missing).toEqual(["Vaardig in [Pastel]"])
  expect(unchecked).toEqual(["Stuur jou CV na a@b.example"])
})

test("sentences broken by a PDF are joined again", () => {
  const { missing } = compare(
    "x",
    "Installing and looking after the pumps, motors and all of the\nconveyors on site"
  )
  expect(missing).toHaveLength(1)
})

test("nothing asked for is lost, whatever is pasted", () => {
  const cv = sampleCv("banner")
  expect(compareAdvert(cv, "")).toEqual({
    missing: [],
    covered: [],
    unchecked: [],
  })
  for (const bit of [
    "a",
    "1",
    "a.",
    "a-",
    "R1 ",
    "apply ",
    "a ",
    "A (",
    "x:",
    "• ",
    "Grade 1 ",
    "Aa Bb (CD) ",
    "\n",
    "0",
    "'",
  ]) {
    const started = performance.now()
    compareAdvert(cv, bit.repeat(LONGEST_ADVERT))
    expect(performance.now() - started, bit).toBeLessThan(500)
  }
})
