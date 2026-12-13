import {
  Document,
  Link,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer"
import type { Style } from "@react-pdf/types"
import { contrast, mix, readable } from "@/cv/design"
import type { Design } from "@/cv/design"
import {
  formatDates,
  itemHasContent,
  sectionHasContent,
  toLines,
  toUrl,
} from "@/cv/model"
import type { Credential, Cv, Entry, Referee, Section } from "@/cv/model"

const INK = "#171717"
const MUTED = "#525252"
const MARGINS = { narrow: 34, normal: 48, wide: 64 }
const SIDE = "23%"

/** Turns design choices into the measurements and colours every part shares. */
function theme(design: Design) {
  const { size, spacing } = design
  const onAccent =
    contrast(design.accent, "#ffffff") >= 4.5 ? "#ffffff" : "#171717"
  return {
    design: {
      ...design,
      // Two columns on the left would leave no room for the words.
      dates:
        design.headings === "side" && design.dates === "left"
          ? ("under" as const)
          : design.dates,
    },
    accent: readable(design.accent),
    onAccent,
    tint: mix(design.accent, "#ffffff", 0.9),
    margin: MARGINS[design.margin],
    /** A gap that grows with both the text and the spacing choice. */
    gap: (ems: number) => ems * size * spacing,
    em: (ems: number) => ems * size,
  }
}
type Theme = ReturnType<typeof theme>

const s = StyleSheet.create({
  row: { flexDirection: "row" },
  wrap: { flexDirection: "row", flexWrap: "wrap" },
  grow: { flex: 1 },
  bold: { fontWeight: 700 },
  muted: { color: MUTED },
})

// Keeping a block whole only works if it fits on a page.
const keepTogether = (text: string) => text.length < 600

function Bullet({ text, t }: { text: string; t: Theme }) {
  return (
    <View
      style={[s.row, { marginTop: t.gap(0.14) }]}
      wrap={!keepTogether(text)}
    >
      <Text style={{ width: t.em(1.05) }}>•</Text>
      <Text style={s.grow}>{text}</Text>
    </View>
  )
}

function List({
  section,
  t,
}: {
  section: Section & { body: string }
  t: Theme
}) {
  const items = toLines(section.body)
  const { lists } = t.design
  if (lists === "line")
    return (
      <Text data-field={section.id}>
        {items.join(items.some((item) => item.includes(",")) ? "; " : ", ")}
      </Text>
    )
  if (lists === "bullets")
    return (
      <View data-field={section.id}>
        {items.map((item, i) => (
          <Bullet key={i} text={item} t={t} />
        ))}
      </View>
    )
  // Long items get the room of two columns instead of three.
  const width = items.some((item) => item.length > 26) ? "50%" : "33.33%"
  return (
    <View data-field={section.id} style={s.wrap}>
      {items.map((item, i) => (
        <View key={i} style={{ width, paddingRight: t.em(0.8) }} wrap={false}>
          <Bullet text={item} t={t} />
        </View>
      ))}
    </View>
  )
}

/** A row with something dated in it, laid out the way the design puts dates. */
function Dated({
  date,
  field,
  t,
  children,
  below,
}: {
  date: string
  field: string
  t: Theme
  children: React.ReactNode
  below?: React.ReactNode
}) {
  const { dates } = t.design
  const when = date ? <Text style={s.muted}>{date}</Text> : null
  if (dates === "left")
    return (
      <View style={s.row}>
        <View style={{ width: t.em(10.5), paddingRight: t.em(1) }}>{when}</View>
        <View style={s.grow}>
          <View data-field={field}>{children}</View>
          {below}
        </View>
      </View>
    )
  return (
    <View>
      <View data-field={field} wrap={false} minPresenceAhead={below ? 24 : 0}>
        <View style={[s.row, { gap: t.em(1.2) }]}>
          <View style={s.grow}>{children}</View>
          {dates === "right" && when}
        </View>
        {dates === "under" && when}
      </View>
      {below}
    </View>
  )
}

function EntryItem({ entry, t }: { entry: Entry; t: Theme }) {
  const title = entry.title.trim()
  const place = entry.place.trim()
  return (
    <Dated
      date={formatDates(entry)}
      field={entry.id}
      t={t}
      below={
        entry.details.trim() ? (
          <View data-field={`${entry.id}-details`}>
            {toLines(entry.details).map((line, i) => (
              <Bullet key={i} text={line} t={t} />
            ))}
          </View>
        ) : undefined
      }
    >
      <Text style={[s.bold, { fontSize: t.em(1.05) }]}>{title || place}</Text>
      {title && place && <Text>{place}</Text>}
    </Dated>
  )
}

function CredentialItem({ item, t }: { item: Credential; t: Theme }) {
  const name = item.name.trim()
  const issuer = item.issuer.trim()
  const number = item.number.trim()
  const expires = item.expires.trim()
  return (
    <Dated date={expires && `Valid to ${expires}`} field={item.id} t={t}>
      <Text>
        <Text style={s.bold}>{name}</Text>
        {name && issuer && ", "}
        {issuer}
      </Text>
      {number && <Text style={s.muted}>Number {number}</Text>}
    </Dated>
  )
}

function RefereeItem({ item, t }: { item: Referee; t: Theme }) {
  const name = item.name.trim()
  const role = item.role.trim()
  return (
    <View data-field={item.id} wrap={false}>
      <Text>
        <Text style={s.bold}>{name}</Text>
        {name && role && ", "}
        {role}
      </Text>
      <View style={[s.wrap, s.muted, { columnGap: t.em(1.4) }]}>
        {item.phone.trim() && <Text>{item.phone.trim()}</Text>}
        {item.email.trim() && <Text>{item.email.trim()}</Text>}
      </View>
    </View>
  )
}

function Content({ section, t }: { section: Section; t: Theme }) {
  if (section.kind === "text")
    return (
      <View data-field={section.id}>
        {toLines(section.body).map((paragraph, i) => (
          <Text
            key={i}
            orphans={2}
            widows={2}
            style={{ marginTop: i && t.gap(0.5) }}
          >
            {paragraph}
          </Text>
        ))}
      </View>
    )
  if (section.kind === "list") return <List section={section} t={t} />
  const space = section.kind === "entries" ? 0.95 : 0.35
  return section.items.filter(itemHasContent).map((item, i) => (
    <View key={item.id} style={{ marginTop: i && t.gap(space) }}>
      {section.kind === "entries" && <EntryItem entry={item as Entry} t={t} />}
      {section.kind === "credentials" && (
        <CredentialItem item={item as Credential} t={t} />
      )}
      {section.kind === "referees" && (
        <RefereeItem item={item as Referee} t={t} />
      )}
    </View>
  ))
}

function SectionView({ section, t }: { section: Section; t: Theme }) {
  const title = section.title.trim()
  const { headings } = t.design
  const text: Style = {
    color: t.accent,
    fontSize: t.em(1.2),
    fontWeight: 700,
    lineHeight: 1.3,
  }

  if (headings === "side")
    return (
      <View
        style={[
          s.row,
          {
            marginTop: t.gap(1.3),
            paddingTop: t.gap(0.9),
            borderTopWidth: 0.6,
            borderTopColor: "#d4d4d4",
          },
        ]}
      >
        <View style={{ width: SIDE, paddingRight: t.em(1.2) }}>
          <Text style={[text, { fontSize: t.em(1.08) }]}>{title}</Text>
        </View>
        <View style={s.grow}>
          <Content section={section} t={t} />
        </View>
      </View>
    )

  const heading: Record<"plain" | "rule" | "bar", Style> = {
    plain: { marginBottom: t.gap(0.3) },
    rule: {
      borderBottomWidth: 0.8,
      borderBottomColor: t.accent,
      paddingBottom: t.em(0.18),
      marginBottom: t.gap(0.55),
    },
    bar: {
      backgroundColor: t.tint,
      paddingVertical: t.em(0.25),
      paddingHorizontal: t.em(0.6),
      marginHorizontal: -t.em(0.6),
      marginBottom: t.gap(0.5),
    },
  }
  return (
    <View style={{ marginTop: t.gap(1.45) }}>
      {title && (
        <View style={heading[headings]} minPresenceAhead={44} wrap={false}>
          <Text style={text}>{title}</Text>
        </View>
      )}
      <Content section={section} t={t} />
    </View>
  )
}

function Header({ cv, t }: { cv: Cv; t: Theme }) {
  const { person } = cv
  const { header } = t.design
  const name = person.fullName.trim()
  const headline = person.headline.trim()
  const url = toUrl(person.link)
  const band = header === "band"
  const centre = header === "centre"
  const split = header === "split"
  const colour = band ? t.onAccent : MUTED

  const contact = [
    { text: person.phone.trim() },
    {
      text: person.email.trim(),
      href: `mailto:${person.email.trim()}`,
    },
    { text: person.location.trim() },
    { text: person.link.trim(), href: url },
  ].filter((part) => part.text)

  const contactLines = contact.map(({ text, href }) =>
    href ? (
      <Link
        key={text}
        src={href}
        style={{ color: colour, textDecoration: "none" }}
      >
        {text}
      </Link>
    ) : (
      <Text key={text} style={{ color: colour }}>
        {text}
      </Text>
    )
  )

  const names = (
    <View
      style={split ? s.grow : { alignItems: centre ? "center" : undefined }}
    >
      {name && (
        <Text
          style={{
            fontSize: t.em(2.9),
            fontWeight: 700,
            lineHeight: 1.22,
            color: band ? t.onAccent : INK,
            textAlign: centre ? "center" : "left",
          }}
        >
          {name}
        </Text>
      )}
      {headline && (
        <Text
          style={{
            fontSize: t.em(1.3),
            marginTop: t.em(0.25),
            color: band ? t.onAccent : t.accent,
            textAlign: centre ? "center" : "left",
          }}
        >
          {headline}
        </Text>
      )}
    </View>
  )

  if (split)
    return (
      <View
        data-field="person"
        style={[
          s.row,
          {
            gap: t.em(2),
            alignItems: "flex-end",
            paddingBottom: t.gap(0.8),
            borderBottomWidth: 1.6,
            borderBottomColor: t.accent,
          },
        ]}
      >
        {names}
        <View style={{ alignItems: "flex-end", maxWidth: "44%" }}>
          {contactLines}
        </View>
      </View>
    )

  return (
    <View
      data-field="person"
      style={
        band
          ? {
              backgroundColor: t.design.accent,
              marginTop: -t.margin,
              marginHorizontal: -t.margin,
              paddingTop: t.margin * 0.85,
              paddingBottom: t.margin * 0.6,
              paddingHorizontal: t.margin,
            }
          : {}
      }
    >
      {names}
      <View
        style={[
          s.wrap,
          {
            columnGap: t.em(1.5),
            marginTop: t.gap(0.5),
            justifyContent: centre ? "center" : "flex-start",
          },
        ]}
      >
        {contactLines}
      </View>
    </View>
  )
}

export function CvDocument({ cv, families }: { cv: Cv; families: string[] }) {
  const t = theme(cv.design)
  const name = cv.person.fullName.trim()
  return (
    <Document
      title={name ? `${name} CV` : "CV"}
      author={name || undefined}
      creator="tedcraftcv"
      producer="tedcraftcv"
    >
      <Page
        size={cv.design.paper}
        style={{
          fontFamily: families,
          color: INK,
          fontSize: cv.design.size,
          lineHeight: 1.22 + 0.16 * cv.design.spacing,
          padding: t.margin,
        }}
      >
        <Header cv={cv} t={t} />
        {cv.sections.filter(sectionHasContent).map((section) => (
          <SectionView key={section.id} section={section} t={t} />
        ))}
      </Page>
    </Document>
  )
}
