import * as React from "react"
import {
  ArrowLeftRightIcon,
  CombineIcon,
  EllipsisIcon,
  ScissorsIcon,
} from "lucide-react"
import { TextField } from "@/components/editor/fields"
import { Button } from "@/components/ui/button"
import { Hint } from "@/components/ui/hint"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu"
import { formatDates, toLines } from "@/cv/model"
import type { Person } from "@/cv/model"
import { joinParts, splitPart, toSection } from "@/import/sort"
import type { Draft, Goes, Part } from "@/import/sort"

const PERSON: [keyof Person, string][] = [
  ["fullName", "Full name"],
  ["headline", "Your work, in a few words"],
  ["phone", "Phone"],
  ["email", "Email"],
  ["location", "Town or city"],
  ["link", "Website"],
]

const GOES: [Goes, string][] = [
  ["work", "Jobs"],
  ["study", "Education"],
  ["other", "Other things with dates"],
  ["text", "A paragraph"],
  ["list", "A list"],
  ["credentials", "Licences and registrations"],
  ["referees", "Referees"],
  ["out", "Leave it out"],
]

/** The old CV beside what we made of it, to be put right before it is saved. */
export function Review({
  draft,
  onChange,
  onAgain,
  onUse,
  titleClass,
}: {
  draft: Draft
  onChange: (draft: Draft) => void
  onAgain: () => void
  onUse: () => Promise<void>
  titleClass: string
}) {
  const heading = React.useRef<HTMLHeadingElement>(null)
  React.useEffect(() => heading.current?.focus(), [])
  const [failed, setFailed] = React.useState(false)

  const { person, parts } = draft
  const replace = (at: number, count: number, ...next: Part[]) =>
    onChange({
      ...draft,
      parts: [...parts.slice(0, at), ...next, ...parts.slice(at + count)],
    })
  const left = parts
    .filter((part) => part.goes === "out")
    .reduce((sum, part) => sum + part.lines.length, 0)

  const use = (
    <Button
      size="lg"
      onClick={() => onUse().catch(() => setFailed(true))}
      className="max-sm:w-full"
    >
      Make my CV
    </Button>
  )

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <div>
          <h1 ref={heading} tabIndex={-1} className={titleClass}>
            Check what we found
          </h1>
          <p className="mt-1 max-w-[60ch] text-mist sm:text-lg">
            Your old CV's words are beside what we made of them. Get each part
            in the right place here. You can fix the wording afterwards.
          </p>
        </div>
        <Button variant="secondary" onClick={onAgain}>
          Use a different file
        </Button>
      </div>

      <section className="mt-8 rounded-[24px] border border-line bg-surface p-4 sm:p-6">
        <h2 className="text-lg font-semibold tracking-[-0.01em]">About you</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PERSON.map(([key, label]) => (
            <TextField
              key={key}
              id={`import-${key}`}
              label={label}
              value={person[key]}
              onChange={(value) =>
                onChange({ ...draft, person: { ...person, [key]: value } })
              }
            />
          ))}
        </div>
      </section>

      {parts.map((part, at) => (
        <PartReview
          key={part.id}
          part={part}
          before={at ? parts[at - 1] : undefined}
          isFirst={at === 0}
          onChange={(next) => replace(at, 1, next)}
          onSplit={(line) => replace(at, 1, ...splitPart(part, line))}
          onJoin={() => replace(at - 1, 2, joinParts(parts[at - 1], part))}
        />
      ))}

      <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
        {use}
        <p role={failed ? "alert" : undefined} className="text-mist">
          {failed
            ? "This browser won't let us save it. It may be full, or a private window."
            : left
              ? `${left === 1 ? "1 line is" : `${left} lines are`} marked to be left out.`
              : "Every line has a place."}
        </p>
      </div>
    </>
  )
}

function PartReview({
  part,
  before,
  isFirst,
  onChange,
  onSplit,
  onJoin,
}: {
  part: Part
  before?: Part
  isFirst: boolean
  onChange: (part: Part) => void
  onSplit: (line: number) => void
  onJoin: () => void
}) {
  const [splitting, setSplitting] = React.useState(false)
  const name = part.heading || "Not placed"
  const isDated = ["work", "study", "other"].includes(part.goes)

  return (
    <section
      aria-label={name}
      className="mt-4 rounded-[24px] border border-line bg-surface"
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4 sm:px-6">
        <div className="min-w-0 flex-1 basis-48">
          <h2 className="truncate text-lg font-semibold tracking-[-0.01em]">
            {name}
          </h2>
          {!part.heading && (
            <p className="text-sm text-mist">
              We weren't sure about these lines. Leave them out, or say what
              they are.
            </p>
          )}
        </div>
        <div className="flex items-center gap-1 max-sm:w-full">
          <select
            aria-label={`What ${name} is`}
            className="field max-sm:flex-1 sm:w-60"
            value={part.goes}
            onChange={(event) =>
              onChange({ ...part, goes: event.target.value as Goes })
            }
          >
            {GOES.map(([goes, label]) => (
              <option key={goes} value={goes}>
                {label}
              </option>
            ))}
          </select>
          <Menu>
            <Hint label="Options">
              <MenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Options for ${name}`}
                    className="text-mist"
                  />
                }
              >
                <EllipsisIcon />
              </MenuTrigger>
            </Hint>
            <MenuContent align="end">
              {isDated && (
                <MenuItem
                  onClick={() => onChange({ ...part, swapped: !part.swapped })}
                >
                  <ArrowLeftRightIcon />
                  {part.goes === "work"
                    ? "Swap job title and employer"
                    : "Swap the two names"}
                </MenuItem>
              )}
              <MenuItem
                disabled={part.lines.length < 2}
                onClick={() => setSplitting(true)}
              >
                <ScissorsIcon /> Split at a line
              </MenuItem>
              <MenuItem disabled={isFirst} onClick={onJoin}>
                <CombineIcon /> Join to {before?.heading || "the part above"}
              </MenuItem>
            </MenuContent>
          </Menu>
        </div>
      </div>

      <div className="grid border-t border-line md:grid-cols-2">
        <div className="min-w-0 p-4 sm:px-6 sm:py-5">
          <h3 className="text-sm text-mist">In your old CV</h3>
          {splitting && (
            <div className="mt-2 flex items-center gap-3 rounded-[12px] bg-teal/10 py-1.5 pr-1.5 pl-3 text-sm">
              <p className="flex-1">
                Press the line that should be a heading. Everything under it
                moves with it.
              </p>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setSplitting(false)}
              >
                Cancel
              </Button>
            </div>
          )}
          <ul className="mt-2 text-[15px] leading-relaxed">
            {part.lines.map((line, i) => {
              const text = `${line.bullet ? "• " : ""}${line.text.replace(/\t/g, "   ")}`
              return (
                <li key={i} className="wrap-anywhere whitespace-pre-wrap">
                  {splitting ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSplitting(false)
                        onSplit(i)
                      }}
                      className="-mx-2 w-[calc(100%+16px)] rounded-[8px] px-2 py-1.5 text-left hover:bg-teal/15"
                    >
                      {text}
                    </button>
                  ) : (
                    text
                  )}
                </li>
              )
            })}
          </ul>
        </div>
        <div className="min-w-0 border-line p-4 max-md:border-t sm:px-6 sm:py-5 md:border-l">
          <h3 className="text-sm text-mist">On your new CV</h3>
          <div className="mt-2 text-[15px] leading-relaxed wrap-anywhere">
            <Result part={part} />
          </div>
        </div>
      </div>
    </section>
  )
}

const Missing = ({ children }: { children: string }) => (
  <span className="text-mist italic">{children}</span>
)

const Bullets = ({ lines }: { lines: string[] }) => (
  <ul className="list-disc pl-5 empty:hidden">
    {lines.map((line, i) => (
      <li key={i}>{line}</li>
    ))}
  </ul>
)

/** What a part turns into, as the form will hold it. */
function Result({ part }: { part: Part }) {
  const section = React.useMemo(() => toSection(part), [part])
  if (!section) return <Missing>Nothing. These lines are left out.</Missing>
  if (section.kind === "text")
    return toLines(section.body).map((line, i) => (
      <p key={i} className="not-first:mt-2">
        {line}
      </p>
    ))
  if (section.kind === "list") return <Bullets lines={toLines(section.body)} />
  return (
    <ul className="flex flex-col gap-4">
      {section.items.map((item) => (
        <li key={item.id}>
          {"title" in item ? (
            <>
              <p className="font-semibold">
                {item.title || <Missing>No title</Missing>}
              </p>
              {item.place && <p>{item.place}</p>}
              <p className="text-mist">
                {formatDates(item) || <Missing>No dates</Missing>}
              </p>
              <Bullets lines={toLines(item.details)} />
            </>
          ) : (
            <>
              <p className="font-semibold">
                {item.name || <Missing>No name</Missing>}
              </p>
              {("issuer" in item
                ? [
                    item.issuer,
                    item.number && `Number ${item.number}`,
                    item.expires && `Valid to ${item.expires}`,
                  ]
                : [item.role, item.phone, item.email]
              )
                .filter(Boolean)
                .map((line) => (
                  <p key={line}>{line}</p>
                ))}
            </>
          )}
        </li>
      ))}
    </ul>
  )
}
