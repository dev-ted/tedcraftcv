import * as React from "react"
import { cn } from "cn"

const START = {
  title: "Pastry chef",
  place: "Umngeni Hotel, Howick",
  details:
    "Bake 400 croissants a day for two restaurants and a café\nCut weekly butter waste from 9 kg to 2 kg",
}
type Field = keyof typeof START

/** One entry of a CV beside its form, joined the way the editor joins them. */
export function PressDemo() {
  const [entry, setEntry] = React.useState(START)
  const [active, setActive] = React.useState<Field>("details")
  const fields = React.useRef<
    Partial<Record<Field, HTMLInputElement | HTMLTextAreaElement | null>>
  >({})

  const line = (field: Field, className: string, children: React.ReactNode) => (
    <button
      type="button"
      aria-label={`Edit: ${entry[field] || field}`}
      onClick={() => fields.current[field]?.focus()}
      className={cn(
        "-mx-2.5 block w-[calc(100%+1.25rem)] rounded-[6px] px-2.5 py-1 text-left transition-[background-color,box-shadow] duration-150 hover:bg-[#14b8a6]/10",
        active === field && "bg-[#14b8a6]/12 ring-1 ring-[#14b8a6]/50",
        className
      )}
    >
      {children}
    </button>
  )
  const input = (field: Field) => ({
    id: `demo-${field}`,
    value: entry[field],
    onFocus: () => setActive(field),
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setEntry({ ...entry, [field]: e.target.value }),
    ref: (node: HTMLInputElement | HTMLTextAreaElement | null) => {
      fields.current[field] = node
    },
  })

  return (
    <div className="grid items-center lg:grid-cols-12">
      <div className="z-10 flex flex-col gap-4 rounded-[20px] border border-line bg-surface p-5 shadow-float max-lg:order-2 max-lg:mx-3 max-lg:-mt-8 sm:p-7 lg:col-span-5 lg:col-start-1 lg:row-start-1">
        <div>
          <label
            htmlFor="demo-title"
            className="mb-1.5 block text-sm font-medium"
          >
            Job title
          </label>
          <input className="field" {...input("title")} />
        </div>
        <div>
          <label
            htmlFor="demo-place"
            className="mb-1.5 block text-sm font-medium"
          >
            Employer and town
          </label>
          <input className="field" {...input("place")} />
        </div>
        <div>
          <label
            htmlFor="demo-details"
            className="mb-1.5 block text-sm font-medium"
          >
            Details
          </label>
          <textarea
            className="h-36 field resize-none leading-relaxed"
            {...input("details")}
          />
        </div>
      </div>
      <div className="lg:col-span-8 lg:col-start-5 lg:row-start-1">
        <div className="min-h-[300px] w-full rounded-[4px] px-6 pt-8 pb-16 text-[#171717] sheet sm:px-12 sm:pt-12 lg:min-h-[480px] lg:pt-16 lg:pl-40">
          <p className="border-b border-[#0f766e] pb-1 text-lg font-semibold text-[#0f766e]">
            Work
          </p>
          <div className="mt-3 flex flex-col gap-0.5 wrap-anywhere">
            {line(
              "title",
              "text-[17px] font-semibold",
              <span className="flex flex-wrap justify-between gap-x-4">
                <span>{entry.title || " "}</span>
                <span className="font-normal text-[#525252]">
                  Mar 2021 – Present
                </span>
              </span>
            )}
            {line("place", "", entry.place || " ")}
            {line(
              "details",
              "leading-relaxed",
              entry.details
                .split("\n")
                .filter((text) => text.trim())
                .map((text, i) => (
                  <span key={i} className="flex gap-2.5">
                    <span aria-hidden>•</span>
                    <span className="min-w-0">{text}</span>
                  </span>
                ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
