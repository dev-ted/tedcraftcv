import { strFromU8, unzipSync } from "fflate"
import { toLine } from "./line"
import type { Line } from "./line"

const MAX_PART = 8_000_000

const ENTITIES: Partial<Record<string, string>> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
}
const decode = (text: string) =>
  text.replace(
    /&(?:#x([\da-f]{1,6})|#(\d{1,7})|(\w+));/gi,
    (all, hex, dec, name) => {
      if (name) return ENTITIES[name] ?? all
      const code = hex ? parseInt(hex, 16) : Number(dec)
      return code <= 0x10ffff ? String.fromCodePoint(code) : ""
    }
  )

const TOKEN = /<(\/?)([\w:]+)((?:"[^"<]*"|'[^'<]*'|[^"'<>])*)>|([^<]+)/g
const valueOf = (attributes: string) =>
  /\bw:val="([^"]*)"/.exec(attributes)?.[1] ?? ""

type Paragraph = Line & { boldLength: number; isCellEnd?: boolean }

/**
 * The lines in one part of a Word file. It looks at the handful of tags that
 * hold text and skips the rest, so nothing in the file can run or be fetched.
 */
function readPart(xml: string): Line[] {
  const lines: Line[] = []
  // Paragraphs can sit inside paragraphs, in text boxes.
  const open: Paragraph[] = []
  // For each table row: its cells, each a list of lines.
  const rows: Line[][][] = []
  let isText = false
  let isBold = false
  let skipping = 0

  const add = (line: Line) => {
    for (const text of line.text.split("\n")) {
      const tidy = toLine({ ...line, text })
      if (tidy.text) (rows.at(-1)?.at(-1) ?? lines).push(tidy)
    }
  }

  for (const [, closing, tag, attributes, text] of xml.matchAll(
    TOKEN
  ) as Iterable<(string | undefined)[]>) {
    // The same text box again, for older programs.
    if (tag === "mc:Fallback") skipping += closing ? -1 : 1
    if (skipping > 0) continue
    const paragraph = open.at(-1)
    if (text !== undefined) {
      if (isText && paragraph) {
        const plain = decode(text)
        paragraph.text += plain
        if (isBold) paragraph.boldLength += plain.length
      }
      continue
    }
    if (attributes === undefined) continue
    const isEmpty = attributes.endsWith("/")
    if (closing) {
      if (tag === "w:t") isText = false
      if (tag === "w:p" && paragraph) {
        open.pop()
        const { boldLength, ...line } = paragraph
        add({ ...line, bold: boldLength > line.text.length / 2 })
      }
      if (tag === "w:tr") {
        const cells = rows.pop() ?? []
        // A row of single lines reads across. Anything longer is a column.
        if (cells.every((cell) => cell.length <= 1)) {
          const [first, ...rest] = cells.flat()
          if (cells.flat().length)
            add({
              ...first,
              text: [first, ...rest].map((l) => l.text).join("\t"),
            })
        } else
          for (const cell of cells)
            cell.forEach((line, i) =>
              (rows.at(-1)?.at(-1) ?? lines).push(
                i ? line : { ...line, column: true }
              )
            )
      }
      continue
    }
    switch (tag) {
      case "w:p":
        if (!isEmpty) open.push({ text: "", boldLength: 0 })
        break
      case "w:r":
        isBold = false
        break
      case "w:b":
        isBold = !/^(?:0|false|off)$/.test(valueOf(attributes))
        break
      case "w:t":
        isText = !isEmpty
        break
      case "w:tr":
        rows.push([])
        break
      case "w:tc":
        rows.at(-1)?.push([])
        break
    }
    if (!paragraph) continue
    if (tag === "w:tab" && !attributes.includes("w:val")) paragraph.text += "\t"
    if (tag === "w:br" || tag === "w:cr") paragraph.text += "\n"
    if (tag === "w:noBreakHyphen") paragraph.text += "-"
    if (tag === "w:numPr") paragraph.bullet = true
    if (tag === "w:pStyle")
      paragraph.heading =
        Number(
          /^(?:heading|kop|titre|berschrift) ?(\d)/i.exec(
            valueOf(attributes)
          )?.[1]
        ) || undefined
    if (tag === "w:sz" && valueOf(attributes))
      paragraph.size = Math.max(
        paragraph.size ?? 0,
        Number(valueOf(attributes)) / 2
      )
  }
  return lines
}

export function readWord(data: Uint8Array): Line[] {
  // Each part is unpacked into a space no bigger than it claims to need, so a
  // file that lies about its size can't fill the memory.
  const parts = unzipSync(data, {
    filter: ({ name, originalSize }) => {
      if (!/^word\/(?:document|header\d*|footer\d*)\.xml$/.test(name))
        return false
      if (originalSize > MAX_PART) throw new RangeError("too big")
      return true
    },
  })
  if (!("word/document.xml" in parts)) throw new TypeError("not a Word file")
  const order = (name: string) =>
    name.includes("header") ? 0 : name.includes("document") ? 1 : 2
  const seen = new Set<string>()
  return Object.keys(parts)
    .sort((a, b) => order(a) - order(b))
    .flatMap((name) => {
      const lines = readPart(strFromU8(parts[name]))
      // First-page and other-page headers often say the same thing.
      return name.includes("document")
        ? lines
        : lines.filter(({ text }) => !seen.has(text) && seen.add(text))
    })
}
