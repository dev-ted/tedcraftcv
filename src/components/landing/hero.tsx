import * as React from "react"
import { Link } from "@tanstack/react-router"
import { templateImage } from "@/components/template-gallery"
import { Button } from "@/components/ui/button"
import { sampleCv } from "@/cv/samples"
import { useStart } from "@/lib/use-start"
import { HOME_IDS } from "./fan"

type HomeId = (typeof HOME_IDS)[number]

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
  const [under, setUnder] = React.useState<HomeId>()
  const [name, setName] = React.useState("")
  const typed = React.useDeferredValue(name.trim())

  return (
    <section className="relative isolate overflow-clip">
      <div className="mx-auto flex w-full max-w-[1100px] flex-col items-center px-4 pt-[clamp(0.75rem,5svh,2.5rem)] text-center sm:px-8 sm:pt-[clamp(0.5rem,9svh-2.5rem,5rem)]">
        <h1 className="font-display text-[clamp(34px,11.3vw,60px)] leading-[1.04] tracking-[-0.045em] sm:text-[clamp(56px,min(6.4vw,10.5svh),92px)]">
          <span className="silver block">Your working life,</span>{" "}
          <span className="silver block">on one good page</span>
        </h1>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            void start(template, { fullName: name.trim() })
          }}
          className="mt-7 flex w-full max-w-[440px] gap-2 rounded-full border border-ink/15 bg-surface/70 p-1.5 text-left transition-colors focus-within:border-ink/50 sm:mt-[3.5svh]"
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
        <div className="mt-5 leading-relaxed text-balance text-mist">
          {problem || (
            <p>
              Watch it land on the page below. It's free, with no account to
              make.
              <br />
              Have a CV already?{" "}
              <Link
                to="/app/import"
                className="inline-block text-ink underline decoration-ink/35 underline-offset-4 transition-colors hover:decoration-ink"
              >
                Add it here
              </Link>
            </p>
          )}
        </div>
      </div>

      <div className="feed pt-[clamp(1rem,4.5svh,2.5rem)] sm:pt-[3.5svh]">
        {/* The last page stays put until the new one has fed up over it. */}
        <div className="grid *:[grid-area:1/1]">
          {under && <Page key={under} id={under} name={typed} hidden />}
          <Page key={template} id={template} name={typed} />
        </div>
        <div className="press">
          <fieldset className="press-keys pointer-events-auto flex max-w-[calc(100vw-1rem)] min-w-0 [scrollbar-width:none] gap-0.5 overflow-x-auto rounded-full border border-ink/10 bg-paper/80 p-1">
            <legend className="sr-only">See an example for</legend>
            {HOME_IDS.map((id) => (
              <label key={id} className="shrink-0 pressable cursor-pointer">
                <input
                  type="radio"
                  name="hero-layout"
                  className="peer sr-only"
                  checked={template === id}
                  onChange={() => {
                    setUnder(template)
                    setTemplate(id)
                  }}
                />
                <span className="flex h-10 items-center rounded-full px-4 text-sm font-medium text-mist transition-colors peer-checked:bg-ink peer-checked:text-paper peer-focus-visible:outline-2 peer-focus-visible:outline-offset-[-3px] peer-focus-visible:outline-teal hover:text-ink peer-checked:hover:text-paper">
                  {PEOPLE[id]}
                </span>
              </label>
            ))}
          </fieldset>
        </div>
      </div>
    </section>
  )
}

function Page({
  id,
  name,
  hidden,
}: {
  id: HomeId
  name: string
  hidden?: boolean
}) {
  const cv = React.useMemo(
    () => (name ? exampleFor(id, name) : undefined),
    [id, name]
  )
  return (
    <div
      role={hidden ? undefined : "img"}
      aria-hidden={hidden}
      aria-label={
        hidden ? undefined : `An example CV for a ${PEOPLE[id].toLowerCase()}`
      }
      className="feed-page"
    >
      <img
        src={templateImage(id)}
        alt=""
        fetchPriority="high"
        className="size-full"
      />
      {cv && (
        <React.Suspense>
          <FirstPage cv={cv} />
        </React.Suspense>
      )}
    </div>
  )
}
