import {
  Document,
  Image,
  Link,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer"
import type { Style } from "@react-pdf/types"
import {
  formatDates,
  itemHasContent,
  sectionHasContent,
  toLines,
  toUrl,
} from "@/cv/model"
import type { Credential, Cv, Entry, Referee, Section } from "@/cv/model"
import { INK, MUTED, theme } from "@/cv/theme"

const SIDE = "23%"
const PAGE = {
  A4: { width: 595.28, height: 841.89 },
  LETTER: { width: 612, height: 792 },
} as const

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

function Identity({
  name,
  headline,
  t,
  size,
  centre,
  grow,
}: {
  name: string
  headline: string
  t: Theme
  size: number
  centre?: boolean
  grow?: boolean
}) {
  return (
    <View
      style={{
        flex: grow ? 1 : undefined,
        alignItems: centre ? "center" : undefined,
      }}
    >
      {name && (
        <Text
          style={{
            fontSize: size,
            fontWeight: 700,
            lineHeight: 1.22,
            color: INK,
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
            marginTop: t.em(0.35),
            color: t.accent,
            textAlign: centre ? "center" : "left",
          }}
        >
          {headline}
        </Text>
      )}
    </View>
  )
}

function Lines({
  nodes,
  t,
  centre,
}: {
  nodes: React.ReactNode
  t: Theme
  centre?: boolean
}) {
  return (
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
      {nodes}
    </View>
  )
}

/** Shapes and the name block for a layout whose idea is the top of the page. */
function ornamentHeader({
  cv,
  t,
  contactLines,
}: {
  cv: Cv
  t: Theme
  contactLines: React.ReactNode
}) {
  const { header } = t.design
  const name = cv.person.fullName.trim()
  const headline = cv.person.headline.trim()
  const photo = cv.photo
  const chip = t.em(4.4)
  const portrait = photo ? (
    <Image
      src={photo}
      style={{ width: chip, height: chip, objectFit: "cover" }}
    />
  ) : null

  switch (header) {
    case "placard":
      return (
        <View data-field="person">
          <View style={[s.row, { gap: t.em(0.9), alignItems: "center" }]}>
            {portrait ?? (
              <View
                style={{ width: chip, height: chip, backgroundColor: t.mark }}
              />
            )}
            <Identity
              name={name}
              headline={headline}
              t={t}
              size={t.em(2.45)}
              grow
            />
          </View>
          <Lines nodes={contactLines} t={t} />
        </View>
      )
    case "selvedge":
      return (
        <View
          data-field="person"
          style={{
            marginTop: -t.margin,
            marginHorizontal: -t.margin,
            paddingTop: t.margin,
            paddingHorizontal: t.margin,
          }}
        >
          <View style={{ position: "absolute", top: 0, left: 0, right: 0 }}>
            {[0, 1, 2, 3, 4].map((i) => (
              <View
                key={i}
                style={{
                  height: 2.4,
                  marginTop: i ? 2.4 : 0,
                  backgroundColor: t.mark,
                }}
              />
            ))}
          </View>
          <Identity name={name} headline={headline} t={t} size={t.em(2.7)} />
          <Lines nodes={contactLines} t={t} />
        </View>
      )
    case "stub": {
      const inner = PAGE[t.design.paper].width - t.margin * 2
      const hole = 3.2
      const gap = 6.4
      const count = Math.max(8, Math.floor((inner + gap) / (hole + gap)))
      return (
        <View data-field="person">
          <View style={[s.row, { gap: t.em(0.9), alignItems: "flex-start" }]}>
            <Identity
              name={name}
              headline={headline}
              t={t}
              size={t.em(2.6)}
              grow
            />
            {portrait}
          </View>
          <View style={{ marginTop: t.gap(0.55) }}>
            <View
              style={{ flexDirection: "row", justifyContent: "space-between" }}
            >
              {Array.from({ length: count }, (_, i) => (
                <View
                  key={i}
                  style={{
                    width: hole,
                    height: hole,
                    backgroundColor: t.mark,
                  }}
                />
              ))}
            </View>
            <View
              style={{ marginTop: 4, height: 1.6, backgroundColor: t.mark }}
            />
          </View>
          <Lines nodes={contactLines} t={t} />
        </View>
      )
    }
    case "mast":
      return (
        <View data-field="person">
          <Identity
            name={name}
            headline={headline}
            t={t}
            size={t.em(3.05)}
            centre
          />
          <View style={{ marginTop: t.gap(0.45) }}>
            <View style={{ height: 2.2, backgroundColor: t.mark }} />
            <View
              style={{ height: 0.7, marginTop: 2.4, backgroundColor: t.mark }}
            />
          </View>
          <Lines nodes={contactLines} t={t} centre />
        </View>
      )
    case "left":
    case "centre":
    case "split":
    case "band":
    case "spine":
      return undefined
    default: {
      const exhaustive: never = header
      return exhaustive
    }
  }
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

  const creative = ornamentHeader({ cv, t, contactLines })
  if (creative) return creative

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
          lineHeight: t.lineHeight,
          padding: t.margin,
        }}
      >
        {t.design.header === "spine" && (
          <View
            fixed
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: 9,
              height: PAGE[cv.design.paper].height,
              backgroundColor: t.mark,
            }}
          />
        )}
        <Header cv={cv} t={t} />
        {cv.sections.filter(sectionHasContent).map((section) => (
          <SectionView key={section.id} section={section} t={t} />
        ))}
      </Page>
    </Document>
  )
}
