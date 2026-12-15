import { Checkbox } from "@/components/ui/checkbox"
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
  {
    title: string
    place: string
    current: string
    add: string
    examples: [string, string]
  }
> = {
  work: {
    title: "Job title",
    place: "Employer and town",
    examples: ["Head baker", "Sunrise Bakery, Durban"],
    current: "I still work here",
    add: "Add a job",
  },
  study: {
    title: "Qualification",
    place: "School or college",
    examples: ["Diploma in Food Service", "Durban College"],
    current: "I'm still studying",
    add: "Add a qualification",
  },
  other: {
    title: "Title",
    place: "Organisation or place",
    examples: ["Volunteer coach", "Kwa-Mashu Football Club"],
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
        placeholder={words.examples[0]}
        value={item.title}
        onChange={(title) => onChange({ ...item, title })}
      />
      <TextField
        id={`${item.id}-place`}
        label={words.place}
        placeholder={words.examples[1]}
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
      <div className="flex min-h-8 items-center gap-2.5">
        <Checkbox
          id={`${item.id}-current`}
          checked={item.current}
          onCheckedChange={(checked) =>
            onChange({ ...item, current: checked === true })
          }
        />
        <label htmlFor={`${item.id}-current`} className="text-[15px]">
          {words.current}
        </label>
      </div>
      <TextAreaField
        id={`${item.id}-details`}
        label="Details"
        placeholder={
          "Ran the early shift for a team of four\nCut waste by a fifth in six months"
        }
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
        placeholder="Driving licence"
        value={item.name}
        onChange={(name) => onChange({ ...item, name })}
      />
      <TextField
        id={`${item.id}-issuer`}
        label="Issued by, or licence code"
        placeholder="Code 10"
        value={item.issuer}
        onChange={(issuer) => onChange({ ...item, issuer })}
      />
      <div className="grid grid-cols-2 gap-3">
        <TextField
          id={`${item.id}-number`}
          label="Number"
          placeholder="1234 5678 9012"
          value={item.number}
          onChange={(number) => onChange({ ...item, number })}
        />
        <TextField
          id={`${item.id}-expires`}
          label="Valid to"
          placeholder="2029"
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
        placeholder="Thabo Dlamini"
        value={item.name}
        onChange={(name) => onChange({ ...item, name })}
      />
      <TextField
        id={`${item.id}-role`}
        label="Their job and workplace"
        placeholder="Head chef, Harbour Hotel"
        value={item.role}
        onChange={(role) => onChange({ ...item, role })}
      />
      <TextField
        id={`${item.id}-phone`}
        label="Their phone"
        placeholder="083 555 0199"
        type="tel"
        value={item.phone}
        onChange={(phone) => onChange({ ...item, phone })}
      />
      <TextField
        id={`${item.id}-email`}
        label="Their email"
        placeholder="thabo@example.com"
        type="email"
        value={item.email}
        onChange={(email) => onChange({ ...item, email })}
      />
      <p className="text-sm text-mist">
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
