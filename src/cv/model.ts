import { designFor } from "./design"
import type { Design, TemplateId } from "./design"

export type Moment = { month: string; year: string }

export type Entry = {
  id: string
  title: string
  place: string
  from: Moment
  to: Moment
  current: boolean
  /** One bullet per line. */
  details: string
}

export type Credential = {
  id: string
  name: string
  issuer: string
  number: string
  expires: string
}

export type Referee = {
  id: string
  name: string
  role: string
  phone: string
  email: string
}

/** Decides which words the form uses, such as "Employer" or "School or college". */
export type Topic = "work" | "study" | "other"

export type SectionContent =
  | { kind: "text"; body: string }
  /** One item per line. */
  | { kind: "list"; body: string }
  | { kind: "entries"; topic: Topic; items: Entry[] }
  | { kind: "credentials"; items: Credential[] }
  | { kind: "referees"; items: Referee[] }

export type Section = { id: string; title: string } & SectionContent
export type ItemSection = Extract<Section, { items: unknown[] }>
export type Item = ItemSection["items"][number]

export type Person = {
  fullName: string
  headline: string
  email: string
  phone: string
  location: string
  link: string
}

export type Cv = {
  id: string
  schema: 1
  person: Person
  /** Array order is the order on the page. */
  sections: Section[]
  design: Design
  /** Tips somebody has turned away, by `tipKey`. */
  dismissed: string[]
  /** The job advert this CV is for, as pasted. Never printed. */
  advert: string
  updatedAt: number
  /**
   * A small JPEG the person chose, as a data URL. Optional, and never inside
   * `person` or `sections`, whose text is scanned for fonts.
   */
  photo?: string
}

export type Preset = { title: string; kind: Section["kind"]; topic?: Topic }

/** Starting points for a section. Titles are only defaults: people rename them. */
export const PRESETS: Preset[] = [
  { title: "Profile", kind: "text" },
  { title: "Work", kind: "entries", topic: "work" },
  { title: "Education", kind: "entries", topic: "study" },
  { title: "Skills", kind: "list" },
  { title: "Licences and registrations", kind: "credentials" },
  { title: "Projects", kind: "entries" },
  { title: "Volunteering", kind: "entries" },
  { title: "Languages", kind: "list" },
  { title: "Awards", kind: "list" },
  { title: "Publications", kind: "list" },
  { title: "Referees", kind: "referees" },
]

const id = () => crypto.randomUUID()

export function newItem(kind: "entries"): Entry
export function newItem(kind: "credentials"): Credential
export function newItem(kind: "referees"): Referee
export function newItem(kind: ItemSection["kind"]): Item
export function newItem(kind: ItemSection["kind"]): Item {
  switch (kind) {
    case "entries":
      return {
        id: id(),
        title: "",
        place: "",
        from: { month: "", year: "" },
        to: { month: "", year: "" },
        current: false,
        details: "",
      }
    case "credentials":
      return { id: id(), name: "", issuer: "", number: "", expires: "" }
    case "referees":
      return { id: id(), name: "", role: "", phone: "", email: "" }
  }
}

export function newSection({ title, kind, topic = "other" }: Preset): Section {
  const base = { id: id(), title }
  switch (kind) {
    case "text":
    case "list":
      return { ...base, kind, body: "" }
    case "entries":
      return { ...base, kind, topic, items: [] }
    case "credentials":
    case "referees":
      return { ...base, kind, items: [] }
  }
}

export function newCv(template: TemplateId = "ledger"): Cv {
  return {
    id: id(),
    schema: 1,
    person: {
      fullName: "",
      headline: "",
      email: "",
      phone: "",
      location: "",
      link: "",
    },
    sections: PRESETS.slice(0, 4).map(newSection),
    design: designFor(template),
    dismissed: [],
    advert: "",
    updatedAt: Date.now(),
  }
}

export function itemHasContent(item: Item) {
  return Object.entries(item).some(([key, value]) => {
    if (key === "id" || typeof value === "boolean") return false
    return typeof value === "string"
      ? value.trim() !== ""
      : Object.values(value).some(Boolean)
  })
}

export function sectionHasContent(section: Section) {
  return "items" in section
    ? section.items.some(itemHasContent)
    : section.body.trim() !== ""
}

export function cvHasContent(cv: Cv) {
  return (
    Object.values(cv.person).some((v) => v.trim()) ||
    cv.sections.some(sectionHasContent)
  )
}

/** Moves one element up or down, returning the same array when it can't move. */
export function move<T>(list: T[], index: number, by: -1 | 1): T[] {
  const to = index + by
  if (to < 0 || to >= list.length) return list
  const next = [...list]
  ;[next[index], next[to]] = [next[to], next[index]]
  return next
}

export const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(
  " "
)

export const formatMoment = ({ month, year }: Moment) =>
  year && month ? `${MONTHS[Number(month) - 1]} ${year}` : year

export function formatDates({
  from,
  to,
  current,
}: Pick<Entry, "from" | "to" | "current">) {
  const start = formatMoment(from)
  const end = current ? "Present" : formatMoment(to)
  return [start, end].filter(Boolean).join(" – ")
}

/** Splits a textarea into items, dropping blank lines and any bullet typed or pasted in front. */
export const toLines = (text: string) =>
  text
    .split("\n")
    .map((line) => line.replace(/^\s*[•●▪◦*–-]\s+/, "").trim())
    .filter(Boolean)

/** Only web addresses become links, so a pasted `javascript:` can't reach the PDF. */
export function toUrl(link: string) {
  const text = link.trim()
  const url = /^https?:\/\//i.test(text) ? text : `https://${text}`
  return URL.canParse(url) &&
    /^[^\s:]+\.[^\s:]+/.test(text.replace(/^https?:\/\//i, ""))
    ? url
    : undefined
}

export function fileName(cv: Cv, type: "pdf" | "docx", isPublic = false) {
  const name = cv.person.fullName
    .normalize("NFC")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
  return `${name ? `${name}-` : ""}CV${isPublic ? "-public" : ""}.${type}`
}
