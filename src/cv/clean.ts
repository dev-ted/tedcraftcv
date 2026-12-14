import { formatDates, itemHasContent, sectionHasContent } from "./model"
import type { Cv } from "./model"

/** Runs every piece of text inside `value` through `change`. */
export const mapText = <T>(value: T, change: (text: string) => string): T => {
  if (typeof value === "string") return change(value) as T
  if (Array.isArray(value)) return value.map((v) => mapText(v, change)) as T
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, mapText(v, change)])
    ) as T
  return value
}

/**
 * Text as a file can hold it. Copying from a Mac often stores é as e plus an
 * accent, which fonts draw badly, and copying from a PDF can store fi as one
 * character that fonts and searches miss. Control and invisible joining characters go
 * too: one pasted control character is enough to stop Word opening the file.
 */
export const cleanCv = (cv: Cv) =>
  mapText(cv, (text) =>
    text
      .normalize("NFC")
      .replace(/[\u01C4-\u01CC\uFB00-\uFB06]/g, (letters) =>
        letters.normalize("NFKC")
      )
      .replace(/[^\P{C}\n\t]|\p{Variation_Selector}/gu, "")
  )

/** Everything a CV prints that somebody typed. */
export function printedText(source: Cv) {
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
