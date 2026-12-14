import { useState } from "react"
import { Link, createFileRoute } from "@tanstack/react-router"
import { TemplateGallery } from "@/components/template-gallery"
import { TAGS, TEMPLATE_IDS, TEMPLATES } from "@/cv/design"
import type { Tag } from "@/cv/design"

export const Route = createFileRoute("/app/_shell/layouts")({
  head: () => ({ meta: [{ title: "CV layouts | tedcraftcv" }] }),
  component: Layouts,
})

const FILTERS = ["all", "quiet", "colour", "pattern", "photo"] as const

function Layouts() {
  const [tag, setTag] = useState<(typeof FILTERS)[number]>("all")
  const ids =
    tag === "all"
      ? TEMPLATE_IDS
      : TEMPLATE_IDS.filter((id) =>
          (TEMPLATES[id].tags as readonly Tag[]).includes(tag)
        )

  return (
    <>
      <h1 className="text-[32px] leading-tight font-semibold tracking-[-0.04em] sm:text-[40px]">
        Layouts
      </h1>
      <p className="mt-1 max-w-[56ch] text-mist sm:text-lg">
        Pick one to start a CV. You can switch later, and your words stay put.
        Have a CV already?{" "}
        <Link
          to="/app/import"
          className="text-ink underline underline-offset-4"
        >
          Bring it in
        </Link>
        .
      </p>
      <div
        role="group"
        aria-label="Kinds of layout"
        className="mt-6 flex flex-wrap gap-2"
      >
        {FILTERS.map((id) => {
          const pressed = tag === id
          return (
            <button
              key={id}
              type="button"
              aria-pressed={pressed}
              onClick={() => setTag(id)}
              className={
                pressed
                  ? "h-9 rounded-full bg-ink px-3 text-sm font-medium text-paper"
                  : "h-9 rounded-full bg-subtle px-3 text-sm text-ink"
              }
            >
              {id === "all" ? "All" : TAGS[id]}
            </button>
          )
        })}
      </div>
      <TemplateGallery className="mt-8 sm:mt-10" ids={ids} />
    </>
  )
}
