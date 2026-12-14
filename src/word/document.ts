import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  LevelFormat,
  Packer,
  Paragraph,
  ShadingType,
  Tab,
  TabStopType,
  TextRun,
} from "docx"
import type { IParagraphOptions, IParagraphStylePropertiesOptions } from "docx"
import { cleanCv } from "@/cv/clean"
import { WORD_FONTS } from "@/cv/design"
import {
  formatDates,
  itemHasContent,
  sectionHasContent,
  toLines,
  toUrl,
} from "@/cv/model"
import type { Cv, ItemSection, Section } from "@/cv/model"
import { INK, MUTED, theme } from "@/cv/theme"

// Word measures in twentieths of a point, and text in half points.
const twips = (points: number) => Math.round(points * 20)
const halves = (points: number) => Math.round(points * 2)
const hex = (colour: string) => colour.slice(1)

const PAPER = {
  A4: { width: 11906, height: 16838 },
  LETTER: { width: 12240, height: 15840 },
}

/**
 * The CV as a Word file: always one column of ordinary paragraphs with real
 * heading styles and bullets, never tables or text boxes. That is what stays
 * in one piece when somebody edits it, and what recruiters' software reads best.
 */
function wordDocument(cv: Cv) {
  const { person } = cv
  const t = theme(cv.design)
  const { design } = t
  const name = person.fullName.trim()
  const paper = PAPER[design.paper]
  const textWidth = paper.width - 2 * twips(t.margin)
  const band = design.header === "band"
  const centred = design.header === "centre" || design.header === "mast"
  // With dates on the left, everything else lines up beside them. Wide enough
  // for "Nov 2021 – Nov 2022" in Verdana, the widest of the Word fonts.
  const inset = design.dates === "left" ? twips(t.em(12.5)) : 0

  const line = (colour: string, size: number, space: number) => ({
    style: BorderStyle.SINGLE,
    color: hex(colour),
    size,
    space,
  })
  const fill = (colour: string) => ({
    type: ShadingType.CLEAR,
    color: "auto",
    fill: hex(colour),
  })
  // A border of the same colour is the only padding Word gives a shaded paragraph.
  const block = (colour: string, padding: number) => {
    const edge = line(colour, 4, padding)
    return {
      shading: fill(colour),
      border: { top: edge, bottom: edge, left: edge, right: edge },
    }
  }

  const header: IParagraphStylePropertiesOptions = {
    alignment: centred ? AlignmentType.CENTER : AlignmentType.LEFT,
    ...(band && block(design.accent, 14)),
  }
  const heading: IParagraphStylePropertiesOptions = {
    plain: {},
    rule: { border: { bottom: line(t.accent, 6, 2) } },
    bar: block(t.tint, 4),
    side: { border: { top: line("#d4d4d4", 4, 8) } },
  }[design.headings]

  const muted = (text: string) =>
    new TextRun({
      text,
      color: hex(MUTED),
      // A date shares its line with a bold title.
      bold: false,
      size: halves(design.size),
    })

  const list = (items: string[], indent = 0) =>
    items.map(
      (text) =>
        new Paragraph({
          text,
          style: "ListParagraph",
          numbering: { reference: "bullets", level: 0 },
          indent: {
            left: indent + twips(t.em(1.05)),
            hanging: twips(t.em(1.05)),
          },
        })
    )

  /** An entry's title, the line under it, and its date where the design puts dates. */
  const dated = (
    date: string,
    title: TextRun[],
    under: TextRun | undefined,
    options: IParagraphOptions
  ) => {
    const tab = new TextRun({ children: [new Tab()] })
    const keepNext = options.keepNext
    const place = {
      left: {
        indent: { left: inset, hanging: inset },
        tabStops: [{ type: TabStopType.LEFT, position: inset }],
        children: [...(date ? [muted(date)] : []), tab, ...title],
      },
      right: {
        tabStops: [{ type: TabStopType.RIGHT, position: textWidth }],
        children: [...title, ...(date ? [tab, muted(date)] : [])],
      },
      under: { children: title },
    }[design.dates]
    const dateUnder = design.dates === "under" && date !== ""
    return [
      new Paragraph({
        ...options,
        ...place,
        keepNext: keepNext || under !== undefined || dateUnder,
      }),
      ...(under
        ? [
            new Paragraph({
              children: [under],
              indent: { left: inset },
              keepNext: keepNext || dateUnder,
            }),
          ]
        : []),
      ...(dateUnder
        ? [new Paragraph({ children: [muted(date)], keepNext })]
        : []),
    ]
  }

  const boldThen = (bold: string, rest: string) => [
    new TextRun({ text: bold, bold: true }),
    new TextRun(`${bold && rest ? ", " : ""}${rest}`),
  ]

  const items = (section: ItemSection) => {
    const gap = section.kind === "entries" ? 0.95 : 0.35
    const filled = <T extends ItemSection["items"][number]>(all: T[]) =>
      all.filter(itemHasContent).map((item, i) => ({
        item,
        spacing: { before: i && twips(t.gap(gap)) },
      }))

    switch (section.kind) {
      case "entries":
        return filled(section.items).flatMap(({ item, spacing }) => {
          const title = item.title.trim()
          const place = item.place.trim()
          const details = toLines(item.details)
          return [
            ...dated(
              formatDates(item),
              [new TextRun(title || place)],
              title && place ? new TextRun(place) : undefined,
              { style: "Heading2", spacing, keepNext: details.length > 0 }
            ),
            ...list(details, inset),
          ]
        })
      case "credentials":
        return filled(section.items).flatMap(({ item, spacing }) => {
          const expires = item.expires.trim()
          const number = item.number.trim()
          return dated(
            expires && `Valid to ${expires}`,
            boldThen(item.name.trim(), item.issuer.trim()),
            number ? muted(`Number ${number}`) : undefined,
            { spacing }
          )
        })
      case "referees":
        return filled(section.items).flatMap(({ item, spacing }) => {
          const contact = [item.phone.trim(), item.email.trim()].filter(Boolean)
          return [
            new Paragraph({
              children: boldThen(item.name.trim(), item.role.trim()),
              spacing,
              keepNext: contact.length > 0,
            }),
            ...(contact.length
              ? [new Paragraph({ children: [muted(contact.join("   "))] })]
              : []),
          ]
        })
    }
  }

  const content = (section: Section) => {
    if ("items" in section) return items(section)
    const lines = toLines(section.body)
    if (section.kind === "text")
      return lines.map(
        (text, i) =>
          new Paragraph({ text, spacing: { before: i && twips(t.gap(0.5)) } })
      )
    return design.lists === "line"
      ? [
          new Paragraph(
            lines.join(lines.some((item) => item.includes(",")) ? "; " : ", ")
          ),
        ]
      : list(lines)
  }

  const contactColour = hex(band ? t.onAccent : MUTED)
  const email = person.email.trim()
  const contact = [
    { text: person.phone.trim() },
    {
      text: email,
      // Word may refuse a whole file over one badly formed address.
      href: /^[^\s@]+@[^\s@]+$/.test(email)
        ? `mailto:${encodeURI(email)}`
        : undefined,
    },
    { text: person.location.trim() },
    { text: person.link.trim(), href: toUrl(person.link) },
  ]
    .filter(({ text }) => text)
    .flatMap(({ text, href }, i) => {
      const run = new TextRun({ text, color: contactColour })
      return [
        ...(i ? [new TextRun("    ")] : []),
        href
          ? new ExternalHyperlink({
              children: [run],
              link: href.startsWith("mailto:") ? href : new URL(href).href,
            })
          : run,
      ]
    })

  const top = [
    name && new Paragraph({ text: name, style: "Title" }),
    person.headline.trim() &&
      new Paragraph({ text: person.headline.trim(), style: "Subtitle" }),
    contact.length > 0 &&
      new Paragraph({
        children: contact,
        style: "Contact",
        ...(design.header === "split" && {
          border: { bottom: line(t.accent, 12, 6) },
        }),
      }),
  ].filter((part) => part instanceof Paragraph)

  const next = { basedOn: "Normal", next: "Normal", quickFormat: true }
  return new Document({
    title: name ? `${name} CV` : "CV",
    creator: name || "tedcraftcv",
    lastModifiedBy: name || "tedcraftcv",
    compatibility: { version: 15 },
    numbering: {
      config: [
        {
          reference: "bullets",
          levels: [{ level: 0, format: LevelFormat.BULLET, text: "•" }],
        },
      ],
    },
    styles: {
      default: {
        document: {
          run: {
            font: WORD_FONTS[design.font],
            size: halves(design.size),
            color: hex(INK),
            // Word checks spelling in this, instead of always American English.
            ...(/^[a-z]{2,3}-[A-Z]{2}$/.test(navigator.language) && {
              language: { value: navigator.language },
            }),
          },
          paragraph: {
            spacing: { line: Math.round(240 * (1 + 0.08 * design.spacing)) },
          },
        },
        title: {
          ...next,
          run: {
            size: halves(t.em(2.9)),
            bold: true,
            color: hex(band ? t.onAccent : INK),
          },
          paragraph: { ...header, spacing: { line: 240 }, keepNext: true },
        },
        heading1: {
          ...next,
          run: { size: halves(t.em(1.2)), bold: true, color: hex(t.accent) },
          paragraph: {
            ...heading,
            keepNext: true,
            spacing: {
              before: twips(t.gap(1.45)),
              after: twips(t.gap(design.headings === "plain" ? 0.3 : 0.5)),
            },
          },
        },
        heading2: {
          ...next,
          run: { size: halves(t.em(1.05)), bold: true, color: hex(INK) },
        },
        listParagraph: {
          ...next,
          // Pressing Enter in a list makes another bullet.
          next: "ListParagraph",
          paragraph: { spacing: { before: twips(t.gap(0.14)) } },
        },
      },
      paragraphStyles: [
        {
          id: "Subtitle",
          name: "Subtitle",
          ...next,
          run: {
            size: halves(t.em(1.3)),
            color: hex(band ? t.onAccent : t.accent),
          },
          paragraph: header,
        },
        {
          id: "Contact",
          name: "Contact",
          ...next,
          run: { color: contactColour },
          paragraph: { ...header, spacing: { before: twips(t.gap(0.5)) } },
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            size: paper,
            margin: {
              top: twips(t.margin),
              bottom: twips(t.margin),
              left: twips(t.margin),
              right: twips(t.margin),
            },
          },
        },
        children: [
          ...top,
          ...cv.sections.filter(sectionHasContent).flatMap((section) => [
            ...(section.title.trim()
              ? [
                  new Paragraph({
                    text: section.title.trim(),
                    style: "Heading1",
                  }),
                ]
              : []),
            ...content(section),
          ]),
        ],
      },
    ],
  })
}

export const renderWord = (cv: Cv) => Packer.toBlob(wordDocument(cleanCv(cv)))
