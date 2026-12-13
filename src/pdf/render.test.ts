import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs"
import { expect, test } from "vitest"
import { newCv, newItem, newSection } from "@/cv/model"
import type { Cv, FontId } from "@/cv/model"
import { renderPdf } from "./render"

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

test.each<FontId>(["carlito", "inter", "noto-sans"])(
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
      "Number: AB 123",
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

test("very long CVs keep every entry and bullet", async () => {
  const cv = newCv()
  const work = cv.sections[1]
  if (work.kind !== "entries") throw new Error("expected entries")
  for (let i = 0; i < 40; i++)
    work.items.push({
      ...newItem("entries"),
      title: `Role${i}x`,
      place: `Place ${i}`,
      details: `Bullet${i}x did a fair amount of work\n`.repeat(4),
    })
  work.items.push({
    ...newItem("entries"),
    title: "Endless",
    details: "word ".repeat(3000) + "finish",
  })
  const { pages, text } = await read((await render(cv)).blob)
  expect(pages.length).toBeGreaterThan(5)
  for (let i = 0; i < 40; i++) {
    expect(text).toContain(`Role${i}x`)
    expect(text.split(`Bullet${i}x`).length - 1).toBe(4)
  }
  expect(text).toContain("finish")
})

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
