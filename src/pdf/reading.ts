import { cleanCv } from "@/cv/clean"
import { formatDates, itemHasContent, sectionHasContent } from "@/cv/model"
import type { Cv } from "@/cv/model"
import { openPdf } from "./pdfjs"

/** The text inside a PDF, in the order the file holds it, as plain software gets it. */
export async function readText(blob: Blob) {
  const task = await openPdf(blob)
  try {
    const doc = await task.promise
    const pages: string[] = []
    for (let n = 1; n <= doc.numPages; n++) {
      const { items } = await (await doc.getPage(n)).getTextContent()
      pages.push(
        items
          .map((item) =>
            "str" in item ? item.str + (item.hasEOL ? "\n" : "") : ""
          )
          .join("")
      )
    }
    return pages.join("\n")
  } finally {
    void task.destroy()
  }
}

/** Everything a CV prints that somebody typed. */
function printedText(source: Cv) {
  const { person, sections } = cleanCv(source)
  return [
    ...Object.values(person),
    ...sections
      .filter(sectionHasContent)
      .flatMap((section) => [
        section.title,
        ...("items" in section
          ? section.items
              .filter(itemHasContent)
              .flatMap((item) => [
                ...Object.entries(item).flatMap(([key, value]) =>
                  key !== "id" && typeof value === "string" ? value : []
                ),
                "from" in item ? formatDates(item) : "",
              ])
          : [section.body]),
      ]),
  ].join("\n")
}

export type Reading = { text: string; missing: string[] }

export async function readBack(cv: Cv, blob: Blob): Promise<Reading> {
  const text = await readText(blob)
  return { text, missing: missingWords(cv, text) }
}

const toWords = (text: string) =>
  text.normalize("NFKC").match(/[\p{L}\p{M}\p{N}]+/gu) ?? []

export const countWords = (text: string) => toWords(text).length

/**
 * Words in the CV that plain software wouldn't find in its PDF: left out, or
 * run together with the next one. Repeated words must be there every time.
 */
export function missingWords(cv: Cv, text: string) {
  const found = new Map<string, number>()
  const add = (word: string) => found.set(word, (found.get(word) ?? 0) + 1)
  const lines = text.split("\n").map(toWords)
  lines.flat().forEach(add)
  const squashed = text.normalize("NFKC").replace(/\s/g, "")

  return toWords(printedText(cv)).filter((word) => {
    const left = found.get(word) ?? 0
    found.set(word, left - 1)
    if (left > 0) return false
    // A word too long for its line is split over two.
    const isSplit = lines.some(
      (line, i) =>
        line.length > 0 &&
        `${line.at(-1)}${lines.at(i + 1)?.[0] ?? ""}` === word
    )
    return !isSplit && !(word.length > 24 && squashed.includes(word))
  })
}
