import { strFromU8, unzipSync } from "fflate"
import { expect, test } from "vitest"
import { TEMPLATE_IDS } from "@/cv/design"
import { newCv, newItem } from "@/cv/model"
import type { Cv } from "@/cv/model"
import { sampleCv } from "@/cv/samples"
import { renderWord } from "./document"
import { SOLID_JPEG } from "@/cv/photo.test"

async function open(cv: Cv) {
  const blob = await renderWord(cv)
  const files = unzipSync(new Uint8Array(await blob.arrayBuffer()))
  const body = strFromU8(files["word/document.xml"])
  const links = strFromU8(files["word/_rels/document.xml.rels"])
  const text = body
    .replace(/<w:tab\/>|<\/w:p>/g, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&")
  return { files, body, links, text }
}

test.each(TEMPLATE_IDS)(
  "%s keeps every word, in order, in one column",
  async (template) => {
    const cv = sampleCv(template)
    const { body, text } = await open(cv)
    let at = 0
    for (const part of [
      cv.person.fullName,
      cv.person.headline,
      cv.person.phone,
      ...cv.sections.flatMap((section) => [
        section.title,
        ...("items" in section
          ? section.items.flatMap((item) =>
              "details" in item
                ? [item.title, item.place, ...item.details.split("\n")]
                : [item.name]
            )
          : section.body.split("\n")),
      ]),
    ]) {
      const next = text.indexOf(part, at)
      expect(next, part).toBeGreaterThanOrEqual(at)
      at = next + part.length
    }
    expect(body).not.toMatch(/<w:(tbl|txbxContent|cols|drawing)\b/)
    expect(body).toContain('w:val="Heading1"')
  }
)

test("a photo is left out of the Word file", async () => {
  const cv = { ...sampleCv("placard"), photo: SOLID_JPEG }
  const { body, text } = await open(cv)
  expect(body).not.toMatch(/<w:(tbl|txbxContent|cols|drawing)\b/)
  expect(text).not.toContain("data:image")
  expect(text).toContain(cv.person.fullName)
})

test("a date set below an entry comes after the employer, as on the page", async () => {
  const { text } = await open(sampleCv("margin"))
  expect(text).toMatch(/Senior designer\s+Studio Kloof, Cape Town\s+May 2020/)
})

test("pasted junk can't break the file or plant a link", async () => {
  const cv = newCv()
  cv.person.fullName = "A\u0000na <b>&\u000b \ud800 O'Neil"
  cv.person.email = `"><script>@x`
  cv.person.link = "javascript:alert(1)"
  const [, work] = cv.sections
  if (work.kind === "entries")
    work.items.push({ ...newItem("entries"), title: "Cook ]]> & 王 🎉" })
  const { body, links, text } = await open(cv)
  // eslint-disable-next-line no-control-regex
  expect(body).not.toMatch(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/)
  expect(text).toContain("Cook")
  expect(text).toContain("王 🎉")
  expect(links).not.toMatch(/javascript:|<script/)
})

test("the file says nothing about the program or the template used", async () => {
  const { files } = await open(sampleCv("ledger"))
  const core = strFromU8(files["docProps/core.xml"])
  expect(core).toContain("Naledi Mokoena")
  expect(core).not.toContain("Un-named")
})
