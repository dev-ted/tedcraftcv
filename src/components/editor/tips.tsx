import * as React from "react"
import { CheckIcon, XIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Hint } from "@/components/ui/hint"
import type { Place, Tip } from "@/cv/tips"

type Tips = { tips: Tip[]; dismiss: (tip: Tip) => void }

export const TipsContext = React.createContext<Tips>({
  tips: [],
  dismiss: () => {},
})

/** The pencil line that marks the same place on the page. */
const Mark = () => (
  <span aria-hidden className="w-[3px] shrink-0 rounded-full bg-coral" />
)

export const useFieldTip = (elementId: string) =>
  React.use(TipsContext).tips.find((tip) => tip.elementId === elementId)

/** The tip about one field, shown under it while it's being fixed. */
export function FieldTip({ id, tip }: { id: string; tip?: Tip }) {
  const { dismiss } = React.use(TipsContext)
  if (!tip) return null
  return (
    <div className="mt-3 flex items-start gap-1">
      <div className="flex flex-1 gap-3">
        <Mark />
        <p id={`${id}-tip`} className="py-0.5 text-sm leading-relaxed">
          {tip.advice}
        </p>
      </div>
      <Dismiss
        tip={tip}
        onDismiss={() => {
          dismiss(tip)
          document.getElementById(id)?.focus()
        }}
      />
    </div>
  )
}

function Dismiss({ tip, onDismiss }: { tip: Tip; onDismiss: () => void }) {
  return (
    <Hint label="Don't show this again">
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Don't show this again: ${tip.quote}`}
        className="text-mist"
        onClick={onDismiss}
      >
        <XIcon />
      </Button>
    </Hint>
  )
}

export function TipsPanel({
  more,
  isExample,
  onGo,
  children,
}: {
  /** How many are waiting behind the ones shown. */
  more: number
  isExample: boolean
  onGo: (place: Place) => void
  children: React.ReactNode
}) {
  const { tips, dismiss } = React.use(TipsContext)
  const heading = React.useRef<HTMLHeadingElement>(null)

  return (
    <section aria-labelledby="tips-heading">
      <h2
        id="tips-heading"
        ref={heading}
        tabIndex={-1}
        className="text-xl font-semibold tracking-[-0.02em] outline-none"
      >
        {tips.length
          ? "Worth another look"
          : isExample
            ? "No tips yet"
            : "Nothing to point out"}
      </h2>
      <p className="mt-1 text-mist">
        {tips.length
          ? "Press a note to go to that line. You decide what stays."
          : isExample
            ? "Write something of your own first. Notes about it appear here."
            : "That doesn't make it perfect. Ask somebody you trust to read it too."}
      </p>

      <ul className="mt-5 divide-y divide-line rounded-panel border border-line bg-surface empty:hidden">
        {tips.map((tip) => (
          <li
            key={`${tip.rule}-${tip.elementId}`}
            className="flex items-start p-1.5"
          >
            <button
              type="button"
              onClick={() => onGo(tip)}
              className="flex min-w-0 flex-1 pressable gap-3 rounded-[14px] p-2.5 text-left hover:bg-subtle"
            >
              <Mark />
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 font-medium wrap-anywhere">
                  {tip.quote}
                </span>
                <span className="mt-1 block text-sm leading-relaxed text-mist">
                  {tip.advice}
                </span>
              </span>
            </button>
            <Dismiss
              tip={tip}
              onDismiss={() => {
                dismiss(tip)
                heading.current?.focus()
              }}
            />
          </li>
        ))}
      </ul>
      {more > 0 && (
        <p className="mt-3 text-sm text-mist">
          {more === 1 ? "1 more comes" : `${more} more come`} up as you deal
          with these.
        </p>
      )}

      {children}

      <div className="mt-8 border-t border-line pt-5 text-sm">
        <h3 className="font-medium">What the tips look for</h3>
        <ul className="mt-2.5 flex flex-col gap-2 text-mist">
          {[
            "Dates that can't be right, and long gaps between jobs",
            "Lines that don't say what you did, or how much",
            "Registrations with no number, or that have run out",
            "ID numbers, bank accounts and street addresses",
          ].map((check) => (
            <li key={check} className="flex gap-2">
              <CheckIcon
                aria-hidden
                className="mt-0.5 size-4 shrink-0 text-teal-ink"
              />
              {check}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-mist">
          These are fixed rules, not AI. They run on your device and know
          English best.
        </p>
      </div>
    </section>
  )
}
