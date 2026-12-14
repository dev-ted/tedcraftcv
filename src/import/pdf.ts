import { pdfjs } from "@/pdf/pdfjs"
import { toLine } from "./line"
import type { Line } from "./line"

const MAX_PAGES = 20
const MAX_PIECES = 40_000

/** A stretch of text with no wide space in it. `y` counts down the page. */
type Piece = {
  text: string
  x0: number
  x1: number
  y: number
  size: number
  bold: boolean
}
type Row = Piece[]

const isOneRow = (a: Piece, b: Piece) =>
  Math.abs(a.y - b.y) < 0.4 * Math.min(a.size, b.size)

const toRows = (pieces: Piece[]) => {
  const rows: Row[] = []
  for (const piece of [...pieces].sort((a, b) => a.y - b.y)) {
    const row = rows.at(-1)
    if (row && isOneRow(row[0], piece)) row.push(piece)
    else rows.push([piece])
  }
  return rows.map((row) => row.sort((a, b) => a.x0 - b.x0))
}

const LONE_BULLET = /^\s*[^\p{L}\p{N}\s]\s*$|^o$/u

/** Joins letters and words that belong together, and keeps wide spaces apart. */
const toPieces = (pieces: Piece[]) =>
  toRows(pieces).flatMap((row) => {
    const joined: Piece[] = []
    for (const piece of row) {
      const last = joined.at(-1)
      const space = last && piece.x0 - last.x1
      if (
        !last ||
        (space! > 0.9 * piece.size && !LONE_BULLET.test(last.text))
      ) {
        joined.push({ ...piece })
        continue
      }
      last.text += (space! > 0.15 * piece.size ? " " : "") + piece.text
      last.x1 = Math.max(last.x1, piece.x1)
      last.size = Math.max(last.size, piece.size)
      last.bold &&= piece.bold
    }
    return joined
  })

/**
 * Finds side-by-side columns and returns them one after the other, so a sidebar
 * isn't read across into the jobs beside it. Dates to the right of a job share
 * its lines, which is how the two are told apart.
 */
function toColumns(pieces: Piece[], depth = 0): Piece[][] {
  if (pieces.length < 6 || depth > 5) return [pieces]
  const sorted = [...pieces].sort((a, b) => a.y - b.y)
  let best: { left: Piece[]; right: Piece[]; score: number } | undefined

  for (const x of new Set(pieces.map((p) => Math.round(p.x0)))) {
    let left: Piece[] = []
    let right: Piece[] = []
    const consider = () => {
      const [few, many] =
        left.length < right.length ? [left, right] : [right, left]
      const alone = (some: Piece[], others: Piece[]) =>
        some.filter((p) => !others.some((q) => isOneRow(p, q))).length
      const isColumn =
        few.length >= 3 &&
        ((alone(few, many) >= few.length / 2 && alone(many, few) >= 3) ||
          // Two full columns of text can share every line by chance.
          (few.length >= 10 &&
            few.length >= many.length * 0.6 &&
            few.filter(
              (p) => !/(?:19|20)\d\d/.test(p.text) && p.text.length > 12
            ).length >=
              few.length * 0.6))
      if (isColumn && few.length > (best?.score ?? 0))
        best = { left, right, score: few.length }
      left = []
      right = []
    }
    for (const piece of sorted) {
      if (piece.x1 <= x + 1) left.push(piece)
      else if (piece.x0 >= x - 1) right.push(piece)
      else consider()
    }
    consider()
  }
  if (!best) return [pieces]

  const { left, right } = best
  const inside = new Set([...left, ...right])
  const top = Math.min(...[...inside].map((p) => p.y))
  const rest = pieces.filter((p) => !inside.has(p))
  return [
    rest.filter((p) => p.y < top),
    left,
    right,
    rest.filter((p) => p.y >= top),
  ]
    .filter((part) => part.length)
    .flatMap((part) => toColumns(part, depth + 1))
}

/** A line goes on if its first word wouldn't have fitted on the one before. */
function isContinued(before: Row, row: Row, right: number) {
  const [last, next] = [before.at(-1)!, row[0]]
  const { length } = next.text.split(" ")[0]
  const word = ((next.x1 - next.x0) / next.text.length) * (length + 1)
  const indent = next.x0 - last.x0
  return (
    row.length === 1 &&
    toLine({ text: next.text }).bullet !== true &&
    Math.abs(last.size - next.size) < 0.5 &&
    next.y - last.y < 2 * next.size &&
    // Short lines down a narrow sidebar are separate things.
    last.text.length >= 20 &&
    last.x1 + word + 0.5 * next.size > right &&
    indent > -0.5 * next.size &&
    indent < 3 * next.size
  )
}

function toLines(pieces: Piece[]): Line[] {
  const rows = toRows(pieces)
  const right = Math.max(...pieces.map((p) => p.x1))
  const lines: Line[] = []
  rows.forEach((row, i) => {
    const last = lines.at(-1)
    if (last && isContinued(rows[i - 1], row, right)) {
      last.text += (last.text.endsWith("-") ? "" : " ") + row[0].text.trim()
      return
    }
    const looks = { size: row[0].size, bold: row[0].bold }
    for (const { text } of row) {
      const line = toLine({ text, ...looks })
      const before = lines.at(-1)
      // Skills set out in a grid are separate items, not one line.
      if (text === row[0].text || line.bullet || !before) lines.push(line)
      else before.text += `\t${line.text}`
    }
  })
  return lines
}

export async function readPdf(data: Uint8Array): Promise<Line[]> {
  // Its own worker, thrown away afterwards with whatever the file did to it.
  const worker = new pdfjs.PDFWorker()
  const task = pdfjs.getDocument({ data, worker, verbosity: 0 })
  try {
    const doc = await task.promise
    if (doc.numPages > MAX_PAGES) throw new RangeError("too long")
    const pieces: Piece[] = []
    let top = 0
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n)
      const [, bottom, , height] = page.view
      const { items } = await page.getTextContent()
      if (pieces.length + items.length > MAX_PIECES)
        throw new RangeError("too long")
      // Only drawing a page says which fonts are bold.
      await page.getOperatorList()
      const isBold = (font: string) =>
        page.commonObjs.has(font) &&
        /bold|black|heavy|semibold/i.test(
          String((page.commonObjs.get(font) as { name?: string } | null)?.name)
        )
      for (const item of items) {
        if (!("str" in item) || !item.str.trim()) continue
        const [a, b, , , x, y] = item.transform as number[]
        pieces.push({
          text: item.str,
          x0: x,
          x1: x + item.width,
          // Pages are stacked, so a column carries on over the page.
          y: top + height - y,
          size: Math.hypot(a, b) || item.height,
          bold: isBold(item.fontName),
        })
      }
      top += height - bottom
    }
    return toColumns(toPieces(pieces)).flatMap((column) =>
      toLines(column).map((line, i) => (i ? line : { ...line, column: true }))
    )
  } finally {
    await task.destroy()
    worker.destroy()
  }
}
