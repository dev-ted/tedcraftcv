import * as React from "react"
import { ChevronDownIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { LONGEST_ADVERT, compareAdvert } from "@/cv/advert"
import type { Piece } from "@/cv/advert"
import type { Cv } from "@/cv/model"
import type { UpdateCv } from "@/cv/use-cv"

/** A pasted job advert, with the words this CV never mentions marked in it. */
export function AdvertCheck({
  cv,
  isExample,
  update,
}: {
  cv: Cv
  isExample: boolean
  update: UpdateCv
}) {
  const [draft, setDraft] = React.useState(cv.advert)
  const [isWriting, setIsWriting] = React.useState(false)
  const heading = React.useRef<HTMLHeadingElement>(null)
  const showForm = isWriting || !cv.advert

  const finish = (advert: string, undoLabel?: string) => {
    update((current) => ({ ...current, advert }), undoLabel)
    setDraft(advert)
    setIsWriting(false)
    heading.current?.focus()
  }

  return (
    <section
      aria-labelledby="advert-heading"
      className="mt-8 border-t border-line pt-6"
    >
      <h2
        id="advert-heading"
        ref={heading}
        tabIndex={-1}
        className="text-xl font-semibold tracking-[-0.02em] outline-none"
      >
        Compare with a job advert
      </h2>
      {showForm ? (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            finish(draft.trim())
          }}
        >
          <p id="advert-hint" className="mt-1 text-mist">
            Paste the whole advert. It stays on this device and is never
            printed.
          </p>
          <textarea
            autoComplete="off"
            aria-labelledby="advert-heading"
            aria-describedby="advert-hint"
            value={draft}
            maxLength={LONGEST_ADVERT}
            onChange={(event) => setDraft(event.target.value)}
            className="mt-3 field min-h-40 resize-y leading-relaxed"
          />
          <div className="mt-3 flex gap-2">
            <Button
              type="submit"
              variant="secondary"
              focusableWhenDisabled
              disabled={!draft.trim()}
            >
              Compare
            </Button>
            {cv.advert && (
              <Button variant="ghost" onClick={() => finish(cv.advert)}>
                Cancel
              </Button>
            )}
          </div>
        </form>
      ) : (
        <>
          {isExample ? (
            <p className="mt-1 text-mist">
              Your advert is saved. Write some of your CV, then come back here
              to compare them.
            </p>
          ) : (
            <Results cv={cv} />
          )}
          <div className="mt-5 flex gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                setDraft(cv.advert)
                setIsWriting(true)
              }}
            >
              Change advert
            </Button>
            <Button
              variant="ghost"
              onClick={() => finish("", "Advert removed")}
            >
              Remove
            </Button>
          </div>
        </>
      )}
    </section>
  )
}

function Results({ cv }: { cv: Cv }) {
  const { missing, covered, unchecked } = React.useMemo(
    () => compareAdvert(cv, cv.advert),
    [cv]
  )
  return (
    <>
      <p className="mt-1 text-mist">
        {missing.length
          ? "Your CV never uses the marked words. If one is true of you, say so in your CV. If it isn't, leave it out."
          : covered.length
            ? "Your CV touches on every line we could compare."
            : "We found nothing to compare in this advert. Check that all of it was pasted."}
      </p>
      <ul className="mt-4 divide-y divide-line rounded-panel border border-line bg-surface empty:hidden">
        {missing.map((line, i) => (
          <li key={i} className="px-4 py-3 leading-relaxed wrap-anywhere">
            <AdvertLine line={line} />
          </li>
        ))}
      </ul>
      <Group
        title={`Already in your CV (${covered.length})`}
        lines={covered.map((line, i) => (
          <AdvertLine key={i} line={line} />
        ))}
      />
      <Group
        title={`Not compared (${unchecked.length})`}
        about="The company, pay, how to apply, and things anybody could say."
        lines={unchecked}
      />
      <p className="mt-4 text-sm text-mist">
        This compares words, so it can't count your years or know that two
        different words mean the same. Nobody outside an employer can tell you
        how they score a CV.
      </p>
    </>
  )
}

function AdvertLine({ line }: { line: Piece[] }) {
  return line.map(({ text, isMissing }, i) =>
    isMissing ? (
      <React.Fragment key={i}>
        <mark className="rounded-[4px] bg-coral/25 box-decoration-clone px-0.5 text-ink">
          {text}
        </mark>
        <span className="sr-only"> (not in your CV)</span>
      </React.Fragment>
    ) : (
      text
    )
  )
}

function Group({
  title,
  about,
  lines,
}: {
  title: string
  about?: string
  lines: React.ReactNode[]
}) {
  if (!lines.length) return null
  return (
    <details className="group border-b border-line">
      <summary className="flex min-h-12 list-none items-center justify-between gap-3 font-medium select-none [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDownIcon
          aria-hidden
          className="size-4 shrink-0 text-mist transition-transform group-open:rotate-180"
        />
      </summary>
      {about && <p className="text-sm text-mist">{about}</p>}
      <ul className="pt-1 pb-4 text-sm leading-relaxed wrap-anywhere">
        {lines.map((line, i) => (
          <li key={i} className="py-1">
            {line}
          </li>
        ))}
      </ul>
    </details>
  )
}
