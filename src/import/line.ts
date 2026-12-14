/** One line of somebody's old CV, as plain text and a few hints about its looks. */
export type Line = {
  /** A wide space, such as before a date on the right, is kept as a tab. */
  text: string
  bullet?: boolean
  bold?: boolean
  size?: number
  /** The level, when the file itself says this is a heading. */
  heading?: number
  /** The top of a column, where whatever came before it has ended. */
  column?: boolean
}

// Symbol fonts put their bullets in the private use area. A dash, star or
// Courier "o" only counts with a space after it.
const BULLET = /^\s*(?:[•●▪◦■□➢➤✓✔○·‣⁃-]\s*|[*–—-]\s+|o\s+(?=\p{Lu}))/u

/** Tidies one line, and lifts a bullet typed as text out of it. */
export function toLine(line: Line): Line {
  const text = line.text
    .replace(/[^\S\t]{3,}/g, "\t")
    .replace(/[^\S\t]+/g, " ")
    .replace(/ ?\t[\t ]*/g, "\t")
    .trim()
  const found = BULLET.exec(text)
  return found
    ? { ...line, text: text.slice(found[0].length).trim(), bullet: true }
    : { ...line, text }
}
