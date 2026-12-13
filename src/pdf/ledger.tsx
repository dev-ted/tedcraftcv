import {
  Document,
  Link,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer"
import {
  formatDates,
  itemHasContent,
  sectionHasContent,
  toLines,
  toUrl,
} from "@/cv/model"
import type { Cv, Entry, Section } from "@/cv/model"

const INK = "#171717"
const MUTED = "#525252"
const TEAL = "#0f766e"
const GAP = 12

const styles = StyleSheet.create({
  page: {
    color: INK,
    fontSize: 10,
    lineHeight: 1.4,
    paddingVertical: 46,
    paddingHorizontal: 52,
  },
  name: { fontSize: 24, fontWeight: 700, lineHeight: 1.15 },
  headline: { fontSize: 12, marginTop: 2 },
  contact: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: 14,
    marginTop: 5,
    color: MUTED,
  },
  link: { color: MUTED, textDecoration: "none" },
  heading: {
    color: TEAL,
    fontSize: 12.5,
    fontWeight: 700,
    lineHeight: 1.3,
    marginTop: 15,
    marginBottom: 4,
  },
  row: { flexDirection: "row", gap: GAP },
  grow: { flex: 1 },
  strong: { fontWeight: 700 },
  muted: { color: MUTED },
  bullet: { width: 10 },
})

// Keeping a block whole only works if it fits on a page.
const keepTogether = (text: string) => text.length < 600

function Bullets({ text, field }: { text: string; field: string }) {
  return (
    <View data-field={field}>
      {toLines(text).map((line, i) => (
        <View key={i} style={styles.row} wrap={!keepTogether(line)}>
          <Text style={[styles.bullet, { marginRight: -GAP }]}>•</Text>
          <Text style={styles.grow}>{line}</Text>
        </View>
      ))}
    </View>
  )
}

function EntryItem({ entry, first }: { entry: Entry; first: boolean }) {
  const dates = formatDates(entry)
  return (
    <View style={{ marginTop: first ? 0 : 8 }}>
      <View data-field={entry.id} wrap={false} minPresenceAhead={28}>
        <View style={styles.row}>
          <Text style={[styles.grow, styles.strong]}>
            {entry.title.trim() || entry.place.trim()}
          </Text>
          {dates && <Text style={styles.muted}>{dates}</Text>}
        </View>
        {entry.title.trim() && entry.place.trim() && (
          <Text>{entry.place.trim()}</Text>
        )}
      </View>
      {entry.details.trim() && (
        <Bullets text={entry.details} field={`${entry.id}-details`} />
      )}
    </View>
  )
}

function SectionContent({ section }: { section: Section }) {
  switch (section.kind) {
    case "text":
      return (
        <View data-field={section.id}>
          {toLines(section.body).map((paragraph, i) => (
            <Text key={i} orphans={2} widows={2}>
              {paragraph}
            </Text>
          ))}
        </View>
      )
    case "list":
      return <Bullets text={section.body} field={section.id} />
    case "entries":
      return section.items
        .filter(itemHasContent)
        .map((entry, i) => (
          <EntryItem key={entry.id} entry={entry} first={i === 0} />
        ))
    case "credentials":
      return section.items.filter(itemHasContent).map((item, i) => (
        <View
          key={item.id}
          data-field={item.id}
          style={[styles.row, { marginTop: i && 3 }]}
          wrap={false}
        >
          <View style={styles.grow}>
            <Text>
              <Text style={styles.strong}>{item.name.trim()}</Text>
              {item.name.trim() && item.issuer.trim() && ", "}
              {item.issuer.trim()}
            </Text>
            {item.number.trim() && <Text>Number: {item.number.trim()}</Text>}
          </View>
          {item.expires.trim() && (
            <Text style={styles.muted}>Valid to {item.expires.trim()}</Text>
          )}
        </View>
      ))
    case "referees":
      return section.items.filter(itemHasContent).map((item, i) => (
        <View
          key={item.id}
          data-field={item.id}
          style={{ marginTop: i && 5 }}
          wrap={false}
        >
          <Text>
            <Text style={styles.strong}>{item.name.trim()}</Text>
            {item.name.trim() && item.role.trim() && ", "}
            {item.role.trim()}
          </Text>
          <View style={[styles.row, styles.muted]}>
            {item.phone.trim() && <Text>{item.phone.trim()}</Text>}
            {item.email.trim() && <Text>{item.email.trim()}</Text>}
          </View>
        </View>
      ))
  }
}

export function Ledger({ cv, families }: { cv: Cv; families: string[] }) {
  const { person } = cv
  const url = toUrl(person.link)
  const name = person.fullName.trim()
  return (
    <Document
      title={name ? `${name} CV` : "CV"}
      author={name || undefined}
      creator="tedcraftcv"
      producer="tedcraftcv"
    >
      <Page
        size={cv.design.paper}
        style={[styles.page, { fontFamily: families }]}
      >
        <View data-field="person">
          {name && <Text style={styles.name}>{name}</Text>}
          {person.headline.trim() && (
            <Text style={styles.headline}>{person.headline.trim()}</Text>
          )}
          <View style={styles.contact}>
            {person.phone.trim() && <Text>{person.phone.trim()}</Text>}
            {person.email.trim() && (
              <Link src={`mailto:${person.email.trim()}`} style={styles.link}>
                {person.email.trim()}
              </Link>
            )}
            {person.location.trim() && <Text>{person.location.trim()}</Text>}
            {person.link.trim() &&
              (url ? (
                <Link src={url} style={styles.link}>
                  {person.link.trim()}
                </Link>
              ) : (
                <Text>{person.link.trim()}</Text>
              ))}
          </View>
        </View>
        {cv.sections.filter(sectionHasContent).map((section) => (
          <View key={section.id}>
            {section.title.trim() && (
              <Text style={styles.heading} minPresenceAhead={40}>
                {section.title.trim()}
              </Text>
            )}
            <SectionContent section={section} />
          </View>
        ))}
      </Page>
    </Document>
  )
}
