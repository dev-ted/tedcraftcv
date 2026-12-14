import * as React from "react"
import { Link, useNavigate } from "@tanstack/react-router"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import { TEMPLATES, TEMPLATE_IDS } from "@/cv/design"
import type { TemplateId } from "@/cv/design"
import { sampleCv } from "@/cv/samples"
import { LockedError, createCv } from "@/cv/store"
import { templateImage } from "@/components/template-gallery"
import { HeroBackdrop } from "./backdrop"

// The PDF maker loads once somebody types, not when the page opens.
const loadFirstPage = () => import("@/components/first-page")
const FirstPage = React.lazy(async () => ({
  default: (await loadFirstPage()).FirstPage,
}))

/** A layout's example with the visitor's own name in place of the invented one. */
function exampleFor(template: TemplateId, fullName: string) {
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
  const navigate = useNavigate()
  const [template, setTemplate] = React.useState<TemplateId>("banner")
  const [name, setName] = React.useState("")
  const [drawn, setDrawn] = React.useState(false)
  const [failed, setFailed] = React.useState(false)

  const typed = React.useDeferredValue(name.trim())
  const cv = React.useMemo(
    () => (typed ? exampleFor(template, typed) : undefined),
    [template, typed]
  )

  const start = async (event: React.FormEvent) => {
    event.preventDefault()
    try {
      const { id } = await createCv(template, { fullName: name.trim() })
      await navigate({ to: "/app/$id", params: { id } })
    } catch (error) {
      if (error instanceof LockedError) await navigate({ to: "/app" })
      else setFailed(true)
    }
  }

  return (
    <section className="relative isolate">
      <HeroBackdrop />
      <div className="mx-auto grid w-full max-w-6xl items-center gap-x-16 gap-y-14 px-4 pt-12 pb-16 sm:px-6 sm:pt-16 lg:min-h-[calc(100svh-72px)] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:pt-6 lg:pb-12">
        <div>
          <h1 className="text-[clamp(44px,12vw,60px)] leading-[0.98] font-semibold tracking-[-0.05em] lg:text-[clamp(60px,6.2vw,84px)]">
            Your working life, on one good page
          </h1>
          <p className="mt-6 max-w-[40ch] text-lg leading-relaxed text-mist sm:text-xl">
            Pick a layout, write your CV and download the PDF. It's free,
            there's no account, and nothing you write leaves your device.
          </p>

          <form
            onSubmit={start}
            className="mt-9 flex max-w-md flex-col gap-2 rounded-[28px] border border-line bg-surface p-2 shadow-card transition-shadow focus-within:border-teal focus-within:ring-4 focus-within:ring-teal/20 sm:flex-row sm:rounded-full"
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
              className="h-12 min-w-0 shrink-0 rounded-full bg-transparent px-4 text-lg outline-none placeholder:text-mist sm:flex-1"
            />
            <Button type="submit" size="lg">
              Start my CV
            </Button>
          </form>
          {failed ? (
            <p role="alert" className="mt-3 px-2 text-sm text-danger">
              This browser won't let us save a CV. Leave private browsing, or
              allow site data for this site, and try again.
            </p>
          ) : (
            <p className="mt-3 px-2 text-sm text-mist">
              It lands on the page as you type. Got a CV already?{" "}
              <Link
                to="/app/import"
                className="text-ink underline underline-offset-4"
              >
                Bring it in
              </Link>
              .
            </p>
          )}
        </div>

        <div className="w-full max-w-[470px] justify-self-center lg:justify-self-end">
          <div className="relative">
            <div
              aria-hidden
              className="absolute inset-0 translate-x-3 translate-y-3 rotate-[2.5deg] rounded-[4px] opacity-60 sheet"
            />
            <div
              role="img"
              aria-label={`The ${TEMPLATES[template].name} layout, filled in as an example`}
              className="relative aspect-[210/297] overflow-hidden rounded-[4px] sheet"
            >
              {TEMPLATE_IDS.map((id) => (
                <img
                  key={id}
                  src={templateImage(id)}
                  alt=""
                  width={1100}
                  height={1556}
                  // Hidden ones wait until the page has finished loading.
                  loading={id === template ? "eager" : "lazy"}
                  className={cn(
                    "absolute inset-0 size-full transition-opacity duration-300",
                    // The example's name mustn't show through behind a typed one.
                    id === template && !(cv && drawn)
                      ? "opacity-100"
                      : "opacity-0"
                  )}
                />
              ))}
              {cv && (
                <React.Suspense>
                  <FirstPage cv={cv} onDrawn={() => setDrawn(true)} />
                </React.Suspense>
              )}
            </div>
          </div>

          <fieldset className="-mx-2 mt-8 grid grid-cols-3 justify-center gap-0.5 sm:flex">
            <legend className="sr-only">Try a layout</legend>
            {TEMPLATE_IDS.map((id) => (
              <label key={id} className="pressable cursor-pointer">
                <input
                  type="radio"
                  name="hero-layout"
                  className="peer sr-only"
                  checked={template === id}
                  onChange={() => setTemplate(id)}
                />
                <span className="flex h-9 items-center justify-center rounded-full px-2.5 text-sm font-medium text-mist transition-colors peer-checked:bg-surface peer-checked:text-ink peer-checked:shadow-card peer-focus-visible:outline-2 peer-focus-visible:outline-teal hover:text-ink dark:peer-checked:bg-subtle">
                  {TEMPLATES[id].name}
                </span>
              </label>
            ))}
          </fieldset>
        </div>
      </div>
    </section>
  )
}
