import { FONTS, SIZE, SPACING, TEMPLATE_IDS, designFor } from "./design"
import type { Design, FontId } from "./design"
import { isStoredPhoto } from "./photo"
import { MONTHS, cvHasContent } from "./model"
import type { Cv, Section } from "./model"

const APP = "tedcraftcv"
const VERSION = 1

/** Far more text than anyone's CVs hold, and little enough for a phone to read. */
const LARGEST = 5_000_000

/** Why a file can't be restored, in words for the person who chose it. */
export class BackupError extends Error {}

const damaged = () =>
  new BackupError("This backup is damaged, so nothing was restored.")

export function makeBackup(cvs: Cv[], now = new Date()) {
  const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((part) => String(part).padStart(2, "0"))
    .join("-")
  return new File(
    [
      JSON.stringify({
        app: APP,
        version: VERSION,
        cvs: cvs.filter(cvHasContent),
      }),
    ],
    `${APP}-backup-${day}.json`,
    { type: "application/json" }
  )
}

/*
 * A backup can come from anywhere and be edited by anyone, so nothing in it is
 * passed on. Each CV is built again from the fields we know, one by one. A
 * field that is missing starts blank, as a later version may add some. A field
 * of the wrong kind means the file is damaged, and all of it is refused.
 */
type Fields = Record<string, unknown>

function fields(value: unknown): Fields {
  if (typeof value !== "object" || value === null || Array.isArray(value))
    throw damaged()
  return value as Fields
}

function list(value: unknown): unknown[] {
  if (!Array.isArray(value)) throw damaged()
  return value
}

function text(value: unknown = "") {
  if (typeof value !== "string") throw damaged()
  return value
}

function oneOf<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T
): T {
  if (value === undefined) return fallback
  if (!allowed.includes(value as T)) throw damaged()
  return value as T
}

function between(value: unknown, min: number, max: number, fallback: number) {
  if (value === undefined) return fallback
  if (typeof value !== "number" || !Number.isFinite(value)) throw damaged()
  return Math.min(max, Math.max(min, value))
}

const MONTH_VALUES = ["", ...MONTHS.map((_, i) => String(i + 1))]

function moment(value: unknown = {}) {
  const { month, year } = fields(value)
  return { month: oneOf(month, MONTH_VALUES, ""), year: text(year) }
}

function readDesign(value: unknown = {}): Design {
  const from = fields(value)
  const template = oneOf(from.template, TEMPLATE_IDS, "ledger")
  const base = designFor(template)
  const accent = text(from.accent ?? base.accent)
  if (!/^#[0-9a-f]{6}$/i.test(accent)) throw damaged()
  return {
    template,
    font: oneOf(from.font, Object.keys(FONTS) as FontId[], base.font),
    accent,
    size: between(from.size, SIZE.min, SIZE.max, base.size),
    spacing: between(from.spacing, SPACING.min, SPACING.max, base.spacing),
    margin: oneOf(from.margin, ["narrow", "normal", "wide"], base.margin),
    header: oneOf(
      from.header,
      [
        "left",
        "centre",
        "split",
        "band",
        "placard",
        "selvedge",
        "stub",
        "spine",
        "mast",
      ],
      base.header
    ),
    headings: oneOf(
      from.headings,
      ["plain", "rule", "bar", "side"],
      base.headings
    ),
    dates: oneOf(from.dates, ["right", "left", "under"], base.dates),
    lists: oneOf(from.lists, ["bullets", "columns", "line"], base.lists),
    paper: oneOf(from.paper, ["A4", "LETTER"], base.paper),
  }
}

const id = () => crypto.randomUUID()

function readSection(value: unknown): Section {
  const from = fields(value)
  const base = { id: id(), title: text(from.title) }
  const items = <T>(read: (item: Fields) => T) =>
    list(from.items ?? []).map((item) => read(fields(item)))

  switch (from.kind) {
    case "text":
    case "list":
      return { ...base, kind: from.kind, body: text(from.body) }
    case "entries":
      return {
        ...base,
        kind: "entries",
        topic: oneOf(from.topic, ["work", "study", "other"], "other"),
        items: items((item) => ({
          id: id(),
          title: text(item.title),
          place: text(item.place),
          from: moment(item.from),
          to: moment(item.to),
          current: item.current === true,
          details: text(item.details),
        })),
      }
    case "credentials":
      return {
        ...base,
        kind: "credentials",
        items: items((item) => ({
          id: id(),
          name: text(item.name),
          issuer: text(item.issuer),
          number: text(item.number),
          expires: text(item.expires),
        })),
      }
    case "referees":
      return {
        ...base,
        kind: "referees",
        items: items((item) => ({
          id: id(),
          name: text(item.name),
          role: text(item.role),
          phone: text(item.phone),
          email: text(item.email),
        })),
      }
    default:
      throw damaged()
  }
}

function readCv(value: unknown): Cv {
  const from = fields(value)
  const person = fields(from.person)
  const now = Date.now()
  return {
    id: id(),
    schema: 1,
    person: {
      fullName: text(person.fullName),
      headline: text(person.headline),
      email: text(person.email),
      phone: text(person.phone),
      location: text(person.location),
      link: text(person.link),
    },
    sections: list(from.sections).map(readSection),
    design: readDesign(from.design),
    dismissed: list(from.dismissed ?? []).map(text),
    advert: text(from.advert),
    // A date in the future would make every later edit look older, and go unsaved.
    updatedAt: between(from.updatedAt, 0, now, now),
    photo: readPhoto(from.photo),
  }
}

function readPhoto(value: unknown) {
  if (value === undefined) return undefined
  if (!isStoredPhoto(value)) throw damaged()
  return value
}

export async function readBackup(file: File): Promise<Cv[]> {
  const wrongFile = new BackupError(
    "That file isn't a tedcraftcv backup. Look for one that starts with tedcraftcv-backup."
  )
  if (file.size > LARGEST) throw wrongFile
  let parsed: unknown
  try {
    parsed = JSON.parse(await file.text())
  } catch {
    throw wrongFile
  }
  if (typeof parsed !== "object" || parsed === null) throw wrongFile
  const backup = parsed as Fields
  if (backup.app !== APP || typeof backup.version !== "number") throw wrongFile
  if (backup.version > VERSION)
    throw new BackupError(
      "This backup was made by a newer tedcraftcv. Reload this page, then try again."
    )
  return list(backup.cvs).map(readCv)
}

/** What a CV says and how it looks, leaving out ids, edit times and hidden tips. */
const essence = (cv: Cv) =>
  JSON.stringify(readCv(cv), (key, value: unknown) =>
    ["id", "updatedAt", "dismissed"].includes(key) ? undefined : value
  )

/**
 * The CVs in a backup that this device doesn't already have, word for word.
 * Each comes in beside the others, so a restore can never replace newer work.
 */
export function newToDevice(backup: Cv[], device: Cv[]) {
  const here = new Set(device.map(essence))
  return backup.filter((cv) => !here.has(essence(cv)))
}
