import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldLabel } from "@/components/ui/field"
import type {
  Credential,
  Entry,
  Item,
  ItemSection,
  Referee,
  Topic,
} from "@/cv/model"
import { MomentField, TextAreaField, TextField } from "./fields"

const ENTRY_WORDS: Record<
  Topic,
  { title: string; place: string; current: string; add: string }
> = {
  work: {
    title: "Job title",
    place: "Employer and town",
    current: "I still work here",
    add: "Add a job",
  },
  study: {
    title: "Qualification",
    place: "School or college",
    current: "I'm still studying",
    add: "Add a qualification",
  },
  other: {
    title: "Title",
    place: "Organisation or place",
    current: "Still going",
    add: "Add an entry",
  },
}

export const addLabel = (section: ItemSection) =>
  section.kind === "entries"
    ? ENTRY_WORDS[section.topic].add
    : section.kind === "credentials"
      ? "Add a licence or registration"
      : "Add a referee"

export const itemName = (item: Item) =>
  "title" in item ? item.title || item.place : item.name

type ItemProps<T> = { item: T; onChange: (item: T) => void }

function EntryFields({
  item,
  onChange,
  topic,
}: ItemProps<Entry> & { topic: Topic }) {
  const words = ENTRY_WORDS[topic]
  return (
    <>
      <TextField
        id={`${item.id}-first`}
        label={words.title}
        value={item.title}
        onChange={(title) => onChange({ ...item, title })}
      />
      <TextField
        id={`${item.id}-place`}
        label={words.place}
        value={item.place}
        onChange={(place) => onChange({ ...item, place })}
      />
      <div className="grid gap-4 sm:grid-cols-2 sm:gap-3">
        <MomentField
          id={`${item.id}-from`}
          label="Start"
          value={item.from}
          onChange={(from) => onChange({ ...item, from })}
        />
        {!item.current && (
          <MomentField
            id={`${item.id}-to`}
            label="End"
            value={item.to}
            onChange={(to) => onChange({ ...item, to })}
          />
        )}
      </div>
      <Field orientation="horizontal" className="min-h-8 gap-2.5">
        <Checkbox
          id={`${item.id}-current`}
          checked={item.current}
          onCheckedChange={(checked) =>
            onChange({ ...item, current: checked === true })
          }
        />
        <FieldLabel htmlFor={`${item.id}-current`} className="font-normal">
          {words.current}
        </FieldLabel>
      </Field>
      <TextAreaField
        id={`${item.id}-details`}
        label="Details"
        hint="Each line becomes a bullet. Say what you did, then how much, how many or how often."
        value={item.details}
        onChange={(details) => onChange({ ...item, details })}
      />
    </>
  )
}

function CredentialFields({ item, onChange }: ItemProps<Credential>) {
  return (
    <>
      <TextField
        id={`${item.id}-first`}
        label="Licence, registration or certificate"
        value={item.name}
        onChange={(name) => onChange({ ...item, name })}
      />
      <TextField
        id={`${item.id}-issuer`}
        label="Issued by, or licence code"
        value={item.issuer}
        onChange={(issuer) => onChange({ ...item, issuer })}
      />
      <div className="grid grid-cols-2 gap-3">
        <TextField
          id={`${item.id}-number`}
          label="Number"
          value={item.number}
          onChange={(number) => onChange({ ...item, number })}
        />
        <TextField
          id={`${item.id}-expires`}
          label="Valid to"
          value={item.expires}
          onChange={(expires) => onChange({ ...item, expires })}
        />
      </div>
    </>
  )
}

function RefereeFields({ item, onChange }: ItemProps<Referee>) {
  return (
    <>
      <TextField
        id={`${item.id}-first`}
        label="Referee's name"
        value={item.name}
        onChange={(name) => onChange({ ...item, name })}
      />
      <TextField
        id={`${item.id}-role`}
        label="Their job and workplace"
        value={item.role}
        onChange={(role) => onChange({ ...item, role })}
      />
      <TextField
        id={`${item.id}-phone`}
        label="Their phone"
        type="tel"
        value={item.phone}
        onChange={(phone) => onChange({ ...item, phone })}
      />
      <TextField
        id={`${item.id}-email`}
        label="Their email"
        type="email"
        value={item.email}
        onChange={(email) => onChange({ ...item, email })}
      />
      <p className="text-[13px] text-muted-foreground">
        Ask them first. Their number will be on every copy you send.
      </p>
    </>
  )
}

export function ItemFields({
  section,
  item,
  onChange,
}: {
  section: ItemSection
  item: Item
  onChange: (item: Item) => void
}) {
  if (section.kind === "entries")
    return (
      <EntryFields
        item={item as Entry}
        onChange={onChange}
        topic={section.topic}
      />
    )
  if (section.kind === "credentials")
    return <CredentialFields item={item as Credential} onChange={onChange} />
  return <RefereeFields item={item as Referee} onChange={onChange} />
}
