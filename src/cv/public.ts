import { mapText } from "./clean"
import { sectionHasContent, toLines } from "./model"
import type { Cv, Section } from "./model"
import { BANK_ACCOUNT } from "./tips"

/*
 * A public copy leaves out what a stranger could misuse. When in doubt a line
 * goes: it is shown to the person first, who can put it back, and their own CV
 * never changes.
 */

export const PRIVATE = {
  address: "Street address",
  identity: "ID, birth date and other personal details",
  people: "Other people's details",
  numbers: "Licence and registration numbers",
  phone: "Your phone number",
  photo: "Your photo",
} as const
export type Private = keyof typeof PRIVATE
export type Finding = { kind: Private; text: string }

const LABEL_END = String.raw`(?: ?(?:no\.?|number|nr|details?))? ?(?:[:\t]| [-–] | ?(?=\d))`
const ADDRESS_LABEL = new RegExp(
  `^(?:(?:home|street|physical|residential|postal|permanent|current) )?(?:address|adres)${LABEL_END}`,
  "i"
)
const IDENTITY_LABEL = new RegExp(
  `^(?:(?:sa |rsa )?(?:id|i\\.d\\.|identity|identiteits?)(?: document)?|passport|social security|ssn|national insurance|ni|tax(?: ref\\w*)?|date of birth|d\\.?o\\.?b\\.?|birth ?(?:date|day|place)|place of birth|geboortedatum|age|ouderdom|gender|geslag|sex|marital status|huwelikstatus|nationality|nasionaliteit|citizenship|race|ethnic\\w*|religion|health(?: status)?|disabilit\\w*|dependants|dependents|criminal (?:record|offen[cs]es?)|bank(?:ing)?|account)${LABEL_END}`,
  "i"
)
const REFEREE_LABEL = /^(?:references?|referees?|verwysings?)(?: \d)? ?[:\t]/i
const BORN = /\bborn\b.{0,30}\b(?:19|20)\d\d\b/i
// Any 13 digits laid out like an ID number, mistyped ones included.
const ID_NUMBER = /(?<!\d)\d{6} ?\d{4} ?\d{2} ?\d(?!\d)/
const PHONE =
  /(?<![\d.])(?:\+\d[\d ()-]{7,16}\d|\(?0(?:[ ()-]{0,2}\d){9,10})(?!\d)/g
const EMAIL = /(?<![^\s@<>(),;:])[^\s@<>(),;:]+@[^\s@<>(),;:]+\.[^\s@<>(),;:]+/g
const REFEREES = /^(?:contactable )?(?:references?|referees?|verwysings)\b/i

const ROAD =
  "street|road|rd|avenue|ave|drive|lane|ln|crescent|cres|close|straat|weg|laan"
/** "14 Vilakazi Street" at the start of a line. */
const STREET = new RegExp(
  `^\\d+[a-z]?,? (?:[^\\s,]+ ){1,3}(?:${ROAD})\\b|^p\\.? ?o\\.? box \\d`,
  "i"
)
const STREET_PART = new RegExp(
  `\\d|\\b(?:${ROAD}|way|place|court|flat|unit|apartment|apt|house|block|box|complex|estate)\\b|\\bst\\.?$`,
  "i"
)
const POSTCODE = /\s*\b(?:\d{4,5}(?:-\d{4})?|[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2})$/

/** "14 Vilakazi Street, Soweto, 1804" becomes "Soweto". */
export function townOnly(location: string) {
  const parts = location
    .split(/[,\n]/)
    .map((part) => part.trim().replace(POSTCODE, ""))
    .filter(Boolean)
  const streets = parts.filter((part) => STREET_PART.test(part))
  return streets.length
    ? parts.slice(parts.lastIndexOf(streets[streets.length - 1]) + 1).join(", ")
    : location
}

const digits = (text: string) => text.replace(/\D/g, "").slice(-9)

/** Why a sentence is private, if it is. */
function reason(sentence: string, { person }: Cv): Private | undefined {
  const text = sentence.trim()
  if (ADDRESS_LABEL.test(text) || STREET.test(text)) return "address"
  if (
    IDENTITY_LABEL.test(text) ||
    BORN.test(text) ||
    ID_NUMBER.test(text) ||
    BANK_ACCOUNT.test(text)
  )
    return "identity"
  const own = digits(person.phone)
  const phones = text.match(PHONE) ?? []
  const emails = text.match(EMAIL) ?? []
  if (
    REFEREE_LABEL.test(text) ||
    phones.some((phone) => digits(phone) !== own) ||
    emails.some((e) => e.toLowerCase() !== person.email.trim().toLowerCase())
  )
    return "people"
  return phones.length ? "phone" : undefined
}

export const isSame = (a: Finding, b: Finding) =>
  a.kind === b.kind && a.text === b.text

/** A copy of `cv` without its private details, except those in `kept`. */
export function publicCopy(cv: Cv, kept: readonly Finding[] = []) {
  const found: Finding[] = []
  /** Whether something goes, noting it either way. */
  const goes = (kind: Private | undefined, typed: string) => {
    const text = typed.trim()
    if (!kind || !text) return false
    const finding = { kind, text }
    if (!found.some((other) => isSame(other, finding))) found.push(finding)
    return !kept.some((other) => isSame(other, finding))
  }

  const strip = (text: string) =>
    text
      .split("\n")
      .flatMap((line) => {
        const bullet = /^\s*(?:[•●▪◦*–-]\s+)?/.exec(line)![0]
        const sentences = line
          .slice(bullet.length)
          .split(/(?<=[^.\s]{2}[.!?])\s+/)
        const staying = sentences.filter(
          (sentence) => !goes(reason(sentence, cv), sentence)
        )
        if (staying.length === sentences.length) return [line]
        return staying.length ? [bullet + staying.join(" ")] : []
      })
      .join("\n")

  const { person } = cv
  const town = townOnly(person.location)
  const location =
    town !== person.location && goes("address", person.location)
      ? town
      : person.location
  const phone = goes("phone", person.phone) ? "" : person.phone
  const dropPhoto = cv.photo ? goes("photo", "Profile photo") : false

  const sections = cv.sections.flatMap((section): Section[] => {
    if (!sectionHasContent(section)) return []
    if (section.kind === "referees" || REFEREES.test(section.title.trim())) {
      const names =
        "items" in section
          ? section.items.map((item) =>
              "name" in item ? item.name : item.title
            )
          : toLines(section.body)
      return goes("people", names.filter(Boolean).join(", ") || section.title)
        ? []
        : [section]
    }
    const safe = mapText(section, (text) => (isId(text) ? text : strip(text)))
    if (safe.kind === "credentials")
      for (const item of safe.items)
        if (goes("numbers", item.number)) item.number = ""
    return [safe]
  })

  return {
    found,
    cv: {
      ...cv,
      photo: dropPhoto ? undefined : cv.photo,
      person: { ...person, headline: strip(person.headline), location, phone },
      sections,
    },
  }
}

/** Ids are random, so now and then one holds what looks like a phone number. */
const isId = (text: string) =>
  /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/.test(text)
