export const FONTS = {
  carlito: "Carlito",
  "noto-sans": "Noto Sans",
  inter: "Inter",
  "fira-sans": "Fira Sans",
  lexend: "Lexend",
  "charis-sil": "Charis",
} as const
export type FontId = keyof typeof FONTS

/** The closest font that Word has on both Windows and Mac. Word files use these. */
export const WORD_FONTS: Record<FontId, string> = {
  carlito: "Calibri",
  "noto-sans": "Tahoma",
  inter: "Arial",
  "fira-sans": "Trebuchet MS",
  lexend: "Verdana",
  "charis-sil": "Georgia",
}

export type Design = {
  template: TemplateId
  font: FontId
  accent: string
  /** Body text, in points. Everything else scales from it. */
  size: number
  /** Multiplies the gaps between lines, entries and sections. */
  spacing: number
  margin: "narrow" | "normal" | "wide"
  header:
    | "left"
    | "centre"
    | "split"
    | "band"
    | "placard"
    | "selvedge"
    | "stub"
    | "spine"
    | "mast"
  headings: "plain" | "rule" | "bar" | "side"
  dates: "right" | "left" | "under"
  lists: "bullets" | "columns" | "line"
  paper: "A4" | "LETTER"
}

/** How far text size and spacing can go before a page stops reading well. */
export const SIZE = { min: 8.5, max: 12, step: 0.5 }
export const SPACING = { min: 0.7, max: 1.6, step: 0.05 }

type Look = Omit<Design, "template" | "paper">

/** What a layout is for, when someone is browsing rather than editing. */
export const TAGS = {
  quiet: "Quiet",
  colour: "Colour",
  pattern: "Pattern",
  photo: "Photo",
} as const
export type Tag = keyof typeof TAGS

/** A template is a tuned starting point. Every part of it can be changed after. */
export const TEMPLATES = {
  ledger: {
    name: "Ledger",
    about: "Ruled headings, dates on the right",
    tags: ["quiet"],
    look: {
      font: "carlito",
      accent: "#0f766e",
      size: 11,
      spacing: 1.25,
      margin: "normal",
      header: "left",
      headings: "rule",
      dates: "right",
      lists: "columns",
    },
  },
  banner: {
    name: "Banner",
    about: "Your name on a band of colour",
    tags: ["colour"],
    look: {
      font: "noto-sans",
      accent: "#1e3a5f",
      size: 10.5,
      spacing: 1.2,
      margin: "normal",
      header: "band",
      headings: "plain",
      dates: "right",
      lists: "columns",
    },
  },
  register: {
    name: "Register",
    about: "Centred and formal, in a serif",
    tags: ["quiet"],
    look: {
      font: "charis-sil",
      accent: "#262626",
      size: 11,
      spacing: 1.25,
      margin: "wide",
      header: "centre",
      headings: "rule",
      dates: "right",
      lists: "line",
    },
  },
  margin: {
    name: "Margin",
    about: "Headings in the margin, plenty of air",
    tags: ["quiet"],
    look: {
      font: "lexend",
      accent: "#9f1239",
      size: 10,
      spacing: 1.35,
      margin: "normal",
      header: "left",
      headings: "side",
      dates: "under",
      lists: "bullets",
    },
  },
  timeline: {
    name: "Timeline",
    about: "Dates down the left, newest first",
    tags: ["quiet"],
    look: {
      font: "charis-sil",
      accent: "#1d4ed8",
      size: 11,
      spacing: 1.2,
      margin: "normal",
      header: "split",
      headings: "plain",
      dates: "left",
      lists: "columns",
    },
  },
  compact: {
    name: "Compact",
    about: "Fits a long history on fewer pages",
    tags: ["quiet"],
    look: {
      font: "inter",
      accent: "#3f6212",
      size: 9.5,
      spacing: 1.1,
      margin: "narrow",
      header: "split",
      headings: "bar",
      dates: "right",
      lists: "line",
    },
  },
  placard: {
    name: "Placard",
    about: "A colour chip beside your name",
    tags: ["colour", "photo"],
    look: {
      font: "fira-sans",
      accent: "#9f1239",
      size: 10.5,
      spacing: 1.15,
      margin: "normal",
      header: "placard",
      headings: "rule",
      dates: "right",
      lists: "bullets",
    },
  },
  selvedge: {
    name: "Selvedge",
    about: "Stripes across the top edge",
    tags: ["pattern"],
    look: {
      font: "inter",
      accent: "#0f766e",
      size: 10.5,
      spacing: 1.2,
      margin: "normal",
      header: "selvedge",
      headings: "plain",
      dates: "right",
      lists: "columns",
    },
  },
  stub: {
    name: "Stub",
    about: "A perforated line under your name",
    tags: ["pattern", "photo"],
    look: {
      font: "lexend",
      accent: "#1d4ed8",
      size: 10.5,
      spacing: 1.15,
      margin: "normal",
      header: "stub",
      headings: "plain",
      dates: "under",
      lists: "bullets",
    },
  },
  spine: {
    name: "Spine",
    about: "A colour bar down the side",
    tags: ["colour"],
    look: {
      font: "noto-sans",
      accent: "#1e3a5f",
      size: 10.5,
      spacing: 1.2,
      margin: "normal",
      header: "spine",
      headings: "rule",
      dates: "right",
      lists: "columns",
    },
  },
  mast: {
    name: "Mast",
    about: "Large name, then a double rule",
    tags: ["colour"],
    look: {
      font: "charis-sil",
      accent: "#262626",
      size: 11,
      spacing: 1.15,
      margin: "normal",
      header: "mast",
      headings: "plain",
      dates: "right",
      lists: "line",
    },
  },
} satisfies Record<
  string,
  { name: string; about: string; tags: readonly Tag[]; look: Look }
>

export type TemplateId =
  | "ledger"
  | "banner"
  | "register"
  | "margin"
  | "timeline"
  | "compact"
  | "placard"
  | "selvedge"
  | "stub"
  | "spine"
  | "mast"

/** Placard and Stub are drawn to hold a photo. The others leave it off the page. */
export const showsPhoto = (header: Design["header"]) =>
  header === "placard" || header === "stub"

export const TEMPLATE_IDS = Object.keys(TEMPLATES) as TemplateId[]

export const designFor = (
  template: TemplateId,
  paper: Design["paper"] = "A4"
): Design => ({ ...TEMPLATES[template].look, template, paper })

export const ACCENTS = [
  ["#262626", "Ink"],
  ["#0f766e", "Teal"],
  ["#1e3a5f", "Navy"],
  ["#1d4ed8", "Blue"],
  ["#6d28d9", "Violet"],
  ["#9f1239", "Wine"],
  ["#b45309", "Amber"],
  ["#3f6212", "Olive"],
] as const

type Rgb = [number, number, number]

const toRgb = (hex: string) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb

const toHex = (rgb: number[]) =>
  `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`

/** Blends `amount` of `into` over a colour. */
export function mix(hex: string, into: string, amount: number) {
  const b = toRgb(into)
  return toHex(toRgb(hex).map((c, i) => c + (b[i] - c) * amount))
}

const luminance = (hex: string) => {
  const [r, g, b] = toRgb(hex).map((c) => {
    const s = c / 255
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrast(a: string, b: string) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (light + 0.05) / (dark + 0.05)
}

/** The same hue, darkened only as far as it must be to read as text on `paper`. */
export function readable(hex: string, paper = "#ffffff") {
  let colour = hex
  while (contrast(colour, paper) < 4.5) colour = mix(colour, "#000000", 0.08)
  return colour
}
