import { cn } from "cn"
import { TEMPLATES, TEMPLATE_IDS } from "@/cv/design"
import type { TemplateId } from "@/cv/design"
import { useStart } from "@/lib/use-start"

export const templateImage = (id: TemplateId, size: "" | "-small" = "") =>
  `/templates/${id}${size}.webp`

/** The layouts as real pages. Pressing one starts a CV with it. */
export function TemplateGallery({
  className,
  ids = TEMPLATE_IDS,
}: {
  className?: string
  ids?: readonly TemplateId[]
}) {
  const { start, problem } = useStart()

  return (
    <>
      {problem && <div className="mb-6">{problem}</div>}
      <ul
        className={cn(
          "grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10 md:grid-cols-3",
          className
        )}
      >
        {ids.map((id) => {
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
