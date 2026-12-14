import type { Moment } from "@/cv/model"

// English, with the Afrikaans months that are spelled differently.
const MONTH =
  "jan(?:uary|uarie)?|feb(?:ruary|ruarie)?|mar(?:ch)?|maart|apr(?:il)?|ma[yi]|mei|june?|junie|july?|julie|aug(?:ust|ustus)?|sept?(?:ember)?|o[ck]t(?:ober)?|nov(?:ember)?|de[cs](?:ember)?"
const NUMBERS: Record<string, number> = {
  jan: 1,
  feb: 2,
  mar: 3,
  maa: 3,
  apr: 4,
  may: 5,
  mai: 5,
  mei: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  oct: 10,
  okt: 10,
  nov: 11,
  dec: 12,
  des: 12,
}

const YEAR = "(?:19|20)\\d\\d"
const MOMENT = [
  `(?:\\d{1,2}(?:st|nd|rd|th)?\\s+)?(?:${MONTH})\\.?,?\\s*(?:\\d{1,2},\\s*)?(?:${YEAR}|['’]\\d\\d)`,
  `(?:\\d{1,2}[/.-])?\\d{1,2}[/.-]${YEAR}`,
  `${YEAR}[/.-](?:0?[1-9]|1[0-2])(?!\\d)(?:[/.-]\\d{1,2})?`,
  YEAR,
].join("|")
const NOW =
  "present|current(?:ly)?|now|today|to date|date|ongoing|still (?:employed|working)|hede|tans"
const TO = "\\s*(?:-|–|—|to|until|till|tot)\\s*"

const RANGE = new RegExp(
  `(?<![\\p{L}\\d])(${MOMENT}|(?:${MONTH})\\.?)${TO}(${MOMENT}|${NOW})(?![\\p{L}\\d])`,
  "iu"
)
const SINCE = new RegExp(`(?<!\\p{L})since\\s+(${MOMENT})(?!\\d)`, "iu")
const ONE = new RegExp(
  `(?<![\\p{L}\\d/.-]|\\d )(${MOMENT})(?![\\p{L}\\d]|[/.-]\\d)`,
  "iu"
)

function toMoment(text: string): Moment {
  const lower = text.toLowerCase()
  const word = new RegExp(`(?:${MONTH})`).exec(lower)?.[0]
  const short = /['’](\d\d)/.exec(lower)?.[1]
  const year =
    new RegExp(YEAR).exec(lower)?.[0] ??
    (short ? `${Number(short) > 50 ? 19 : 20}${short}` : "")
  // Without a word, it's the number beside the year.
  const beside = /(\d{1,2})[/.-]\d{4}|\d{4}[/.-](\d{1,2})/.exec(lower)
  const month = word
    ? NUMBERS[word.slice(0, 3)]
    : Number(beside?.[1] ?? beside?.[2] ?? 0)
  return { month: month >= 1 && month <= 12 ? String(month) : "", year }
}

export type Dates = {
  from: Moment
  to: Moment
  current: boolean
  isRange: boolean
  /** The line without its dates. */
  rest: string
}

const none = { month: "", year: "" }

const without = (text: string, found: RegExpExecArray) =>
  `${text.slice(0, found.index)}\t${text.slice(found.index + found[0].length)}`
    .replace(/[([]\s*[)\]]/g, "\t")
    .split("\t")
    .map((cell) => cell.replace(/^[\s,;:|()–—-]+|[\s,;:|(–—-]+$/g, ""))
    .filter(Boolean)
    .join("\t")

/** The dates somebody did something, wherever they sit in a line. */
export function findDates(text: string): Dates | undefined {
  const range = RANGE.exec(text)
  if (range) {
    const current = new RegExp(`^(?:${NOW})$`, "i").test(range[2])
    const to = current ? none : toMoment(range[2])
    const from = toMoment(range[1])
    return {
      // In "Jan – Mar 2020" the year belongs to both.
      from: from.year ? from : { ...from, year: to.year },
      to,
      current,
      isRange: true,
      rest: without(text, range),
    }
  }
  const since = SINCE.exec(text)
  if (since)
    return {
      from: toMoment(since[1]),
      to: none,
      current: true,
      isRange: true,
      rest: without(text, since),
    }
  const one = ONE.exec(text)
  if (one)
    return {
      from: none,
      to: toMoment(one[1]),
      current: false,
      isRange: false,
      rest: without(text, one),
    }
}
