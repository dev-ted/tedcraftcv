import { toLine } from "./line"
import type { Line } from "./line"
import { sortLines } from "./sort"
import type { Draft } from "./sort"

/** Says what to do about a file that can't be read. */
export class ImportError extends Error {}

const MAX_SIZE = 15_000_000
const MAX_LINES = 1500
const MAX_LINE = 5000
const TIMEOUT = 30_000

const PASTE = "Or open it, copy all the text, and paste it here."

const startsWith = (data: Uint8Array, ...bytes: number[]) =>
  bytes.every((byte, i) => data[i] === byte)

/** Goes by what is in the file, not by what its name says. */
async function toLines(data: Uint8Array): Promise<Line[]> {
  // PDFs may have a few stray bytes before they start.
  const start = new TextDecoder("latin1").decode(data.subarray(0, 1024))
  if (start.includes("%PDF-")) {
    const { readPdf } = await import("./pdf")
    const lines = await Promise.race([
      readPdf(data),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new RangeError("too slow")), TIMEOUT)
      ),
    ])
    if (!lines.length)
      throw new ImportError(
        "This PDF is a picture of a page, so there are no words in it to read. If you have the Word file it was made from, use that."
      )
    return lines
  }
  if (startsWith(data, 0x50, 0x4b)) {
    const { readWord } = await import("./word")
    return readWord(data)
  }
  if (startsWith(data, 0xd0, 0xcf, 0x11, 0xe0))
    throw new ImportError(
      `This is an older or locked Word file. Open it in Word, save it as .docx with no password, and choose that one. ${PASTE}`
    )
  const text = new TextDecoder().decode(data)
  if (text.startsWith("{\\rtf") || text.includes("\0") || text.includes("�"))
    throw new ImportError(`Choose a PDF, Word (.docx) or text file. ${PASTE}`)
  return fromText(text)
}

const fromText = (text: string) =>
  text.split(/\r?\n|\r/).map((line) => toLine({ text: line }))

function sort(all: Line[]): Draft {
  const lines = all.filter((line) => line.text)
  if (lines.length > MAX_LINES || lines.some((l) => l.text.length > MAX_LINE))
    throw new RangeError("too long")
  if (!lines.length)
    throw new ImportError(`There are no words in this file. ${PASTE}`)
  const text = lines.map((line) => line.text).join("")
  const unreadable = text.match(/[\p{Co}\p{Cn}\p{Cc}�]/gu)?.length ?? 0
  if (unreadable > text.length / 10)
    throw new ImportError(
      `The fonts in this PDF hide what its letters are, so no program can read it. Use the Word file it was made from if you have it.`
    )
  return sortLines(lines)
}

const TOO_LONG = `This is too long to be a CV. ${PASTE}`

export const sortText = (text: string): Draft => {
  try {
    return sort(fromText(text))
  } catch (error) {
    throw error instanceof RangeError
      ? new ImportError("This is too long to be a CV.")
      : error
  }
}

/** Reads somebody's old CV. Nothing in the file is trusted: only its words come out. */
export async function readOldCv(file: File): Promise<Draft> {
  if (file.size > MAX_SIZE) throw new ImportError(TOO_LONG)
  try {
    return sort(await toLines(new Uint8Array(await file.arrayBuffer())))
  } catch (error) {
    if (error instanceof ImportError) throw error
    if (error instanceof RangeError) throw new ImportError(TOO_LONG)
    if (error instanceof Error && error.name === "PasswordException")
      throw new ImportError(
        `This PDF is locked with a password. Save a copy without one and choose that. ${PASTE}`
      )
    throw new ImportError(
      `This file couldn't be read. Choose a PDF or Word (.docx) file. ${PASTE}`
    )
  }
}
