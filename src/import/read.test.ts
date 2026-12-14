import { strToU8, zipSync } from "fflate"
import { expect, test } from "vitest"
import { readOldCv, sortText } from "./read"
import { toCv } from "./sort"

const word = (body: string) =>
  zipSync({ "word/document.xml": strToU8(`<w:document>${body}</w:document>`) })
const file = (data: string | Uint8Array<ArrayBuffer>) => new File([data], "cv")

test.each<[string, string | Uint8Array<ArrayBuffer>, string]>([
  ["a photo", new Uint8Array([0xff, 0xd8, 0xff, 0]), "Choose a PDF"],
  ["an old Word file", new Uint8Array([0xd0, 0xcf, 0x11, 0xe0]), ".docx"],
  ["rich text", "{\\rtf1 hello}", "Choose a PDF"],
  ["a broken PDF", "%PDF-1.7 nothing", "couldn't be read"],
  ["some other zip", zipSync({ "a.txt": strToU8("a") }), "couldn't be read"],
  ["an empty file", "  \n ", "no words"],
  ["an empty Word file", word("<w:p/>"), "no words"],
  ["a whole book", "a line\n".repeat(2000), "too long"],
  ["a file that unpacks to far more", word(" ".repeat(9_000_000)), "too long"],
])("%s is refused with something to do about it", async (_, data, message) => {
  await expect(readOldCv(file(data))).rejects.toThrow(message)
})

test("a file that lies about its size can't fill the memory", async () => {
  const data = word(`<w:t>${"a".repeat(5_000_000)}</w:t>`)
  const view = new DataView(data.buffer)
  // The unpacked size, in the list at the end of the file.
  for (let i = 0; i < data.length - 4; i++)
    if (view.getUint32(i, true) === 0x02014b50) view.setUint32(i + 24, 10, true)
  await expect(readOldCv(file(data))).rejects.toThrow("no words")
})

test("tags and scripts in a file are only ever words", async () => {
  const draft = await readOldCv(
    file(
      word(
        "<w:p><w:r><w:t>Ana Nel</w:t></w:r></w:p><w:p><w:r><w:t>Skills: &lt;img src=x onerror=alert(1)&gt; &amp; &#x41;</w:t></w:r></w:p>"
      )
    )
  )
  expect(draft.parts[0].lines[0].text).toBe("<img src=x onerror=alert(1)> & A")
})

test("awkward text is sorted quickly", async () => {
  const started = performance.now()
  for (const bit of [`<a "`, "<a ", "<a b='", "&#", "<w:t>"])
    await readOldCv(file(word(bit.repeat(500_000)))).catch(() => {})
  for (const bit of [
    "1 ",
    "a@",
    "a.",
    "0 ",
    "- ",
    "jan ",
    "a, ",
    "(",
    ": ",
    "\t",
  ])
    for (const first of ["", "Work\n", "Referees\n", "Licences\n", "Skills\n"])
      toCv(
        sortText(`${first}${`${bit.repeat(4900 / bit.length)}x\n`.repeat(5)}`)
      )
  expect(performance.now() - started).toBeLessThan(3000)
})
