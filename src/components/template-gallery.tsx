import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import { cn } from "cn"
import { TEMPLATES, TEMPLATE_IDS } from "@/cv/design"
import type { TemplateId } from "@/cv/design"
import { createCv } from "@/cv/store"

export const templateImage = (id: TemplateId, size: "" | "-small" = "") =>
  `/templates/${id}${size}.webp`

/** The layouts as real pages. Pressing one starts a CV with it. */
export function TemplateGallery({ className }: { className?: string }) {
  const navigate = useNavigate()
  const [failed, setFailed] = React.useState(false)

  const start = async (template: TemplateId) => {
    try {
      const { id } = await createCv(template)
      await navigate({ to: "/app/$id", params: { id } })
    } catch {
      setFailed(true)
    }
  }

  return (
    <>
      {failed && (
        <p role="alert" className="mb-6 text-danger">
          This browser won't let us save a CV. Leave private browsing, or allow
          site data for this site, and try again.
        </p>
      )}
      <ul
        className={cn(
          "grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10 md:grid-cols-3",
          className
        )}
      >
        {TEMPLATE_IDS.map((id) => {
          const { name, about } = TEMPLATES[id]
          return (
            <li key={id}>
              <button
                type="button"
                onClick={() => start(id)}
                aria-label={`Start a CV with ${name}`}
                className="group block w-full pressable rounded-panel text-left"
              >
                <span className="block overflow-hidden rounded-[18px] bg-canvas px-[9%] pt-[9%] transition-colors group-hover:bg-teal/15 sm:rounded-[24px]">
                  <img
                    src={templateImage(id)}
                    alt=""
                    width={1100}
                    height={1556}
                    loading="lazy"
                    className="mb-[-28%] block aspect-[210/297] h-auto w-full rounded-t-[4px] sheet transition-transform duration-300 ease-out group-hover:-translate-y-2"
                  />
                </span>
                <span className="mt-3 block font-semibold tracking-[-0.01em]">
                  {name}
                </span>
                <span className="mt-0.5 block text-sm text-mist">{about}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </>
  )
}
