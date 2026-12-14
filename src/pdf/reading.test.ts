import { expect, test } from "vitest"
import { FONTS, TEMPLATE_IDS, designFor } from "@/cv/design"
import type { FontId } from "@/cv/design"
import { newCv } from "@/cv/model"
import type { Cv } from "@/cv/model"
import { sampleCv } from "@/cv/samples"
import { missingWords, readText } from "./reading"
import { renderPdf } from "./render"

const read = async (cv: Cv) =>
  readText((await renderPdf(cv, (url) => `.${url}`)).blob)

// All of one person's words in every layout, so nothing fits it by design.
test.each(
  TEMPLATE_IDS.flatMap((words) => TEMPLATE_IDS.map((looks) => [words, looks]))
)("every word of %s is read back from %s", async (words, looks) => {
  const cv = { ...sampleCv(words), design: designFor(looks) }
  expect(missingWords(cv, await read(cv))).toEqual([])
})

test("awkward words aren't reported by mistake", async () => {
  const cv = newCv()
  cv.person.fullName = "Zoë Łukasz-O’Brien".normalize("NFD")
  cv.person.headline = "Officer, first ﬁnance floor; C++ & C#"
  cv.person.link = `example.com/${"abcdefghij".repeat(20)}`
  const [profile] = cv.sections
  if (profile.kind === "text")
    profile.body = `${"Donaudampfschifffahrtsgesellschaft ".repeat(40)}\n- the the the\n\n• end`
  expect(missingWords(cv, await read(cv))).toEqual([])
})

// Fonts share shapes between letters, so the text can be wrong when the page
// looks right: see scripts/patch-react-pdf.mjs.
test.each(Object.keys(FONTS) as FontId[])(
  "every letter %s prints is read back",
  async (font) => {
    const cv = newCv()
    cv.design.font = font
    const letters = [
      [0xc0, 0x24f],
      [0x1e00, 0x1eff],
      [0x370, 0x4ff],
    ].flatMap(([from, to]) =>
      Array.from({ length: to - from + 1 }, (_, i) =>
        String.fromCodePoint(from + i).normalize("NFC")
      ).filter((letter) => /[\p{Lu}\p{Ll}\p{Lo}]/u.test(letter))
    )
    const [profile] = cv.sections
    if (profile.kind === "text")
      profile.body = letters.map((letter) => `n${letter}m`).join("\n")
    const { blob, unprintable } = await renderPdf(cv, (url) => `.${url}`)
    const words = new Set((await readText(blob)).normalize("NFKC").split(/\s+/))
    expect(
      letters.filter(
        (letter) =>
          !unprintable.includes(letter) &&
          !words.has(`n${letter}m`.normalize("NFKC"))
      )
    ).toEqual([])
  }
)

test("words no font can print are reported", async () => {
  const cv = newCv()
  cv.person.fullName = "Lerato 王芳 Mokoena"
  expect(missingWords(cv, await read(cv))).toEqual(["王芳"])
})

test("lost, joined and once-only words are reported", () => {
  const cv = newCv()
  cv.person.headline = "Trained 11 nurses and 11 cleaners"
  const missing = (text: string) => missingWords(cv, text)
  expect(missing("Trained 11 nurses\nand 11 cleaners")).toEqual([])
  expect(missing("Trained11nurses and 11 cleaners")).toEqual([
    "Trained",
    "nurses",
    "11",
  ])
  expect(missing("Trained 11 nurses and cleaners")).toEqual(["11"])
  expect(missing("")).toHaveLength(6)
})
