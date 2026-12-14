import * as React from "react"
import { Link } from "@tanstack/react-router"
import { templateImage } from "@/components/template-gallery"
import { Button } from "@/components/ui/button"
import { sampleCv } from "@/cv/samples"
import { useStart } from "@/lib/use-start"
import { CutPage, HOME_IDS } from "./cut-page"
import type { HomeId } from "./cut-page"

// The PDF maker loads once somebody types, not when the page opens.
const loadFirstPage = () => import("@/components/first-page")
const FirstPage = React.lazy(async () => ({
  default: (await loadFirstPage()).FirstPage,
}))

/** Whose example each layout shows. */
const PEOPLE: Record<HomeId, string> = {
  ledger: "Pastry chef",
  banner: "Electrician",
  register: "Teacher",
  margin: "Designer",
  timeline: "Nurse",
  compact: "Developer",
}

/** A layout's example with the visitor's own name in place of the invented one. */
function exampleFor(template: HomeId, fullName: string) {
  const cv = sampleCv(template)
  const address = fullName
    .normalize("NFD")
    .toLowerCase()
    .match(/[a-z]+/g)
    ?.join(".")
  return {
    ...cv,
    person: {
      ...cv.person,
      fullName,
      email: `${address ?? "you"}@example.com`,
    },
  }
}

export function Hero() {
  const { start, problem } = useStart()
  const [template, setTemplate] = React.useState<HomeId>("ledger")
  const [name, setName] = React.useState("")

  const typed = React.useDeferredValue(name.trim())
  const cv = React.useMemo(
    () => (typed ? exampleFor(template, typed) : undefined),
    [template, typed]
  )

  return (
    <section className="relative isolate">
      <div aria-hidden className="mesh">
        <span />
        <span />
        <span />
        <span />
      </div>
      <div className="mx-auto flex w-full max-w-[1100px] flex-col items-center px-4 pt-8 text-center sm:px-8 sm:pt-[clamp(1.5rem,6svh,4.5rem)]">
        <h1 className="text-[clamp(44px,13.4vw,72px)] leading-[0.98] font-semibold tracking-[-0.05em] sm:text-[clamp(64px,min(7.4vw,13svh),104px)]">
          <span className="sm:block">Your working life,</span>{" "}
          <span className="sm:block sm:whitespace-nowrap">
            on one <span className="ink-gradient">good page</span>
          </span>
        </h1>
        <div className="mt-8 flex w-full flex-col items-center gap-5 sm:mt-10">
          <form
            onSubmit={(event) => {
              event.preventDefault()
              void start(template, { fullName: name.trim() })
            }}
            className="flex w-full max-w-[460px] gap-2 rounded-full border border-ink/15 bg-surface p-1.5 text-left shadow-card transition-shadow focus-within:border-teal focus-within:ring-4 focus-within:ring-teal/20"
          >
            <label htmlFor="hero-name" className="sr-only">
              Your name
            </label>
            <input
              id="hero-name"
              value={name}
              onFocus={() => void loadFirstPage()}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
              placeholder="Type your name"
              autoComplete="name"
              className="h-12 min-w-0 flex-1 rounded-full bg-transparent pl-4 text-lg outline-none placeholder:text-mist max-[350px]:pl-3 max-[350px]:text-base"
            />
            <Button type="submit" size="lg" className="max-sm:px-4">
              Start my CV
            </Button>
          </form>
          <div className="text-lg leading-snug text-balance">
            {problem || (
              <p>
                Watch it land on the page below. It's free, with no account to
                make.
                <br />
                <Link
                  to="/app/import"
                  className="mt-2 inline-block underline decoration-teal decoration-2 underline-offset-4"
                >
                  I have a CV already
                </Link>
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="px-4 pt-10 sm:pt-14">
        <div
          role="img"
          aria-label={`An example CV for a ${PEOPLE[template].toLowerCase()}, put together line by line`}
          className="@container relative mx-auto aspect-[210/297] w-full max-w-[740px] rounded-[4px] sheet"
        >
          <link
            rel="preload"
            as="image"
            href={templateImage("ledger")}
            fetchPriority="high"
          />
          <CutPage key={template} template={template} whole={!!cv} />
          {cv && (
            <React.Suspense>
              <div className="absolute inset-0 overflow-hidden rounded-[4px]">
                <FirstPage cv={cv} />
              </div>
            </React.Suspense>
          )}
        </div>
      </div>

      <div className="pointer-events-none sticky bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-20 -mt-4 flex justify-center sm:bottom-5">
        <fieldset className="pointer-events-auto mx-2 flex min-w-0 [scrollbar-width:none] gap-0.5 overflow-x-auto rounded-full border border-line bg-surface p-1 shadow-float">
          <legend className="sr-only">See an example for</legend>
          {HOME_IDS.map((id) => (
            <label key={id} className="shrink-0 pressable cursor-pointer">
              <input
                type="radio"
                name="hero-layout"
                className="peer sr-only"
                checked={template === id}
                onChange={() => setTemplate(id)}
              />
              <span className="flex h-10 items-center rounded-full px-4 text-sm font-medium text-mist transition-colors peer-checked:bg-ink peer-checked:text-paper peer-focus-visible:outline-2 peer-focus-visible:outline-offset-[-3px] peer-focus-visible:outline-teal hover:text-ink peer-checked:hover:text-paper">
                {PEOPLE[id]}
              </span>
            </label>
          ))}
        </fieldset>
      </div>
    </section>
  )
}
