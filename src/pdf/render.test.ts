import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs"
import { expect, test } from "vitest"
import { FONTS, TEMPLATE_IDS, contrast, designFor, readable } from "@/cv/design"
import type { FontId, TemplateId } from "@/cv/design"
import { newCv, newItem, newSection } from "@/cv/model"
import type { Cv } from "@/cv/model"
import { sampleCv } from "@/cv/samples"
import { renderPdf } from "./render"
import { SOLID_JPEG } from "@/cv/photo.test"

const render = (cv: Cv) => renderPdf(cv, (url) => `.${url}`)

async function read(blob: Blob) {
  const doc = await getDocument({
    data: new Uint8Array(await blob.arrayBuffer()),
    verbosity: 0,
  }).promise
  const pages: string[] = []
  for (let n = 1; n <= doc.numPages; n++) {
    const { items } = await (await doc.getPage(n)).getTextContent()
    pages.push(
      items
        .map((i) => ("str" in i ? i.str + (i.hasEOL ? "\n" : "") : ""))
        .join("")
    )
  }
  return { pages, text: pages.join("\n").replace(/\s+/g, " ") }
}

function sample(font: FontId = "carlito") {
  const cv = newCv()
  cv.design.font = font
  cv.person = {
    fullName: "Ṱhohoyanḓou Łukasz Dvořák",
    headline: "Cashier and stock controller",
    email: "t.dvorak@example.com",
    phone: "+27 82 555 0143",
    location: "Polokwane",
    link: "example.com/tl",
  }
  const [profile, work, , skills] = cv.sections
  if (profile.kind === "text")
    profile.body = "Officially certified; efficient, first in, last to leave."
  if (work.kind === "entries")
    work.items.push({
      ...newItem("entries"),
      title: "Cashier",
      place: "Thandi’s Supermarket",
      from: { month: "3", year: "2021" },
      current: true,
      details: "Served about 300 customers a shift\nTrained 11 cashiers",
    })
  if (skills.kind === "list") skills.body = "Cashing up\nStock takes"
  const tickets = newSection({ title: "Licences", kind: "credentials" })
  if (tickets.kind === "credentials")
    tickets.items.push({
      ...newItem("credentials"),
      name: "Driver’s licence",
      issuer: "Code B",
      number: "AB 123",
      expires: "2029",
    })
  const referees = newSection({ title: "Referees", kind: "referees" })
  if (referees.kind === "referees")
    referees.items.push({
      ...newItem("referees"),
      name: "Ayanda Nkosi",
      role: "Store manager",
      phone: "+27 15 555 0100",
    })
  cv.sections.push(tickets, referees)
  return cv
}

test.each<FontId>(Object.keys(FONTS) as FontId[])(
  "every word survives in the PDF, in reading order (%s)",
  async (font) => {
    const { blob, unprintable } = await render(sample(font))
    const { text } = await read(blob)
    expect(unprintable).toEqual([])
    let at = -1
    for (const part of [
      "Ṱhohoyanḓou Łukasz Dvořák",
      "Cashier and stock controller",
      "t.dvorak@example.com",
      "Profile",
      "Officially certified; efficient, first in, last to leave.",
      "Work",
      "Thandi’s Supermarket",
      "Trained 11 cashiers",
      "Stock takes",
      "Number AB 123",
      "Ayanda Nkosi, Store manager",
      "+27 15 555 0100",
    ]) {
      const next = text.indexOf(part, at)
      expect(next, part).toBeGreaterThan(at)
      at = next
    }
    expect(text).toContain("Mar 2021 – Present")
    expect(text).not.toContain("Education")
  }
)

test("accents stored in two parts are joined", async () => {
  const cv = newCv()
  cv.person.fullName = "Zoë Conceição".normalize("NFD")
  expect((await read((await render(cv)).blob)).text).toContain("Zoë Conceição")
})

test("characters no font can print are reported and left out", async () => {
  const cv = newCv()
  cv.person.fullName = "Lerato 🎉 王 Mokoena"
  const { blob, unprintable } = await render(cv)
  expect(unprintable).toEqual(["🎉", "王"])
  expect((await read(blob)).text).toMatch(/Lerato\s+Mokoena/)
})

test("Greek and Cyrillic names print", async () => {
  const cv = newCv()
  cv.person.fullName = "Ελένη Жукова"
  const { blob, unprintable } = await render(cv)
  expect(unprintable).toEqual([])
  expect((await read(blob)).text).toContain("Ελένη Жукова")
})

test("long unbroken text wraps whole, with no hyphen added", async () => {
  const cv = sample()
  const address = `portfolio.example.com/${"abcdefghij".repeat(20)}`
  cv.person.link = address
  const { text } = await read((await render(cv)).blob)
  expect(text.replaceAll(" ", "")).toContain(address)
})

function longCv() {
  const cv = sample()
  const work = cv.sections[1]
  if (work.kind !== "entries") throw new Error("expected entries")
  for (let i = 0; i < 40; i++)
    work.items.push({
      ...newItem("entries"),
      title: `Role${i}x`,
      place: `Place ${i}`,
      from: { month: "1", year: "2001" },
      details: `Bullet${i}x did a fair amount of work\n`.repeat(4),
    })
  work.items.push({
    ...newItem("entries"),
    title: "Endless",
    details: "word ".repeat(3000) + "finish",
  })
  return cv
}

// Page breaks are where layouts lose text or never finish, so try every mix.
const MIXES = (
  [
    "left",
    "centre",
    "split",
    "band",
    "placard",
    "selvedge",
    "stub",
    "spine",
    "mast",
  ] as const
).flatMap((header) =>
  (["plain", "rule", "bar", "side"] as const).flatMap((headings) =>
    (["right", "left", "under"] as const).map((dates, i) => ({
      header,
      headings,
      dates,
      lists: (["bullets", "columns", "line"] as const)[i],
    }))
  )
)
test.each(MIXES)(
  "a very long CV survives $header/$headings/$dates/$lists",
  async (mix) => {
    const cv = longCv()
    cv.design = { ...cv.design, ...mix }
    const { pages, text } = await read((await render(cv)).blob)
    expect(pages.length).toBeGreaterThan(5)
    expect(pages.length).toBeLessThan(40)
    for (let i = 0; i < 40; i++) {
      expect(text).toContain(`Role${i}x`)
      expect(text.split(`Bullet${i}x`).length - 1).toBe(4)
    }
    expect(text).toContain("finish")
    expect(text).toContain("Ayanda Nkosi")
  },
  15_000
)

test("regions land where the text is", async () => {
  const cv = sample()
  const { blob, regions } = await render(cv)
  const doc = await getDocument({
    data: new Uint8Array(await blob.arrayBuffer()),
    verbosity: 0,
  }).promise
  const page = await doc.getPage(1)
  const { height, width } = page.getViewport({ scale: 1 })
  const { items } = await page.getTextContent()
  const work = cv.sections[1]
  if (work.kind !== "entries") throw new Error("expected entries")
  const region = regions.find((r) => r.field === `${work.items[0].id}-details`)!
  const item = items.find((i) => "str" in i && i.str.includes("Trained"))!
  if (!("transform" in item)) throw new Error("expected text")
  const x = item.transform[4] / width
  const y = 1 - item.transform[5] / height
  expect(x).toBeGreaterThan(region.x)
  expect(y).toBeGreaterThan(region.y)
  expect(y).toBeLessThan(region.y + region.height)
})

test("an empty CV still makes one page", async () => {
  expect((await read((await render(newCv())).blob)).pages).toHaveLength(1)
})

// Every layout has to keep every word, in the order a person would read it.
test.each<TemplateId>(TEMPLATE_IDS)("%s keeps it all in order", async (id) => {
  const cv = sample()
  cv.design = designFor(id)
  const { text } = await read((await render(cv)).blob)
  let at = -1
  for (const part of [
    "Ṱhohoyanḓou Łukasz Dvořák",
    "Officially certified",
    "Thandi’s Supermarket",
    "Trained 11 cashiers",
    "Stock takes",
    "AB 123",
    "Ayanda Nkosi",
  ]) {
    const next = text.indexOf(part, at)
    expect(next, part).toBeGreaterThan(at)
    at = next
  }
  expect(text).toContain("Mar 2021 – Present")
})

test("a photo adds no words", async () => {
  const plain = sampleCv("placard")
  const bare = (await read((await render(plain)).blob)).text
  const withPhoto = { ...plain, photo: SOLID_JPEG }
  const shown = (await read((await render(withPhoto)).blob)).text
  expect(shown).toBe(bare)
  expect(shown).not.toContain("data:image")
  withPhoto.design = { ...withPhoto.design, header: "stub" }
  const stub = (await read((await render(withPhoto)).blob)).text
  expect(stub).not.toContain("data:image")
  expect(stub).toContain(plain.person.fullName)
})

test("pale accent colours are darkened until they can be read", () => {
  for (const pale of ["#ffff00", "#ffffff", "#a7f3d0"])
    expect(contrast(readable(pale), "#ffffff")).toBeGreaterThanOrEqual(4.5)
  expect(readable("#0f766e")).toBe("#0f766e")
})

// Squeezed spaces make strict extractors join words: see scripts/patch-react-pdf.mjs.
test("spaces keep their full width", async () => {
  const cv = newCv()
  const [profile] = cv.sections
  if (profile.kind !== "text") throw new Error("expected text")
  profile.body =
    "Fault finding on medium voltage motors and standby power. ".repeat(12)
  const { blob } = await render(cv)
  const doc = await getDocument({
    data: new Uint8Array(await blob.arrayBuffer()),
    verbosity: 0,
  }).promise
  const { items } = await (await doc.getPage(1)).getTextContent()
  const right = Math.max(
    ...items.map((i) => ("width" in i ? i.transform[4] + i.width : 0))
  )
  expect(right).toBeLessThanOrEqual(595.28 - 48 + 0.5)
  expect(
    items.filter((i) => "str" in i && i.str.includes("standby power")).length
  ).toBeGreaterThan(3)
})
