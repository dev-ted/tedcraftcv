import { CheckIcon, TriangleAlertIcon } from "lucide-react"
import type { Reading } from "@/pdf/reading"
import { countWords } from "@/pdf/reading"

/** The finished PDF read back as text, the way job sites get it. */
export function MachineView({ reading }: { reading?: Reading }) {
  const { text = "", missing = [] } = reading ?? {}
  const Icon = missing.length ? TriangleAlertIcon : CheckIcon
  return (
    <section aria-label="As software reads it" aria-busy={!reading}>
      <p className="leading-relaxed text-mist">
        Many job sites never see your layout. Their software opens your PDF and
        takes only the words. This is your finished PDF, read back that way.
      </p>
      {reading && (
        <div className="mt-4 flex gap-2.5">
          <Icon
            aria-hidden
            className={
              missing.length
                ? "mt-0.5 size-5 shrink-0 text-danger"
                : "mt-0.5 size-5 shrink-0 text-teal-ink"
            }
          />
          {missing.length ? (
            <div className="min-w-0">
              <p className="font-semibold">
                {missing.length === 1
                  ? "1 word didn't come through"
                  : `${missing.length} words didn't come through`}
              </p>
              <p className="mt-0.5 wrap-anywhere">
                {missing.slice(0, 20).join(", ")}
                {missing.length > 20 && ` and ${missing.length - 20} more`}
              </p>
              <p className="mt-0.5 text-mist">
                Try another spelling, or other characters.
              </p>
            </div>
          ) : (
            <p>
              <span className="font-semibold">Every word came through.</span>{" "}
              <span className="text-mist">
                {countWords(text)} words, in this order.
              </span>
            </p>
          )}
        </div>
      )}
      <div className="mt-5 min-h-60 rounded-[16px] border border-line bg-surface p-4 font-mono text-[13px] leading-relaxed wrap-anywhere whitespace-pre-wrap sm:p-6">
        {text || (reading ? "" : "Reading your PDF…")}
      </div>
    </section>
  )
}
