import * as React from "react"
import type { Cv } from "@/cv/model"
import { copyCanvas, drawPdf } from "@/pdf/draw"
import type { Region, RenderedPdf } from "@/pdf/render"

// Sharp enough to pinch into on a phone without holding huge bitmaps.
const MAX_PIXEL_WIDTH = 1800

function describe(field: string, cv: Cv) {
  if (field === "person") return "Edit your details"
  for (const section of cv.sections) {
    if (section.id === field) return `Edit ${section.title}`
    if ("items" in section)
      for (const item of section.items) {
        const name = "title" in item ? item.title || item.place : item.name
        if (item.id === field) return `Edit ${name}`
        if (`${item.id}-details` === field) return `Edit details of ${name}`
      }
  }
  return "Edit"
}

/** The real PDF, drawn page by page. Pressing part of it goes to the matching field. */
export function PageView({
  pdf,
  cv,
  marked,
  onEdit,
}: {
  pdf?: RenderedPdf
  cv: Cv
  /** Parts with a tip, marked in the margin. */
  marked: Set<string>
  onEdit: (field: string) => void
}) {
  const container = React.useRef<HTMLDivElement>(null)
  const canvases = React.useRef<(HTMLCanvasElement | null)[]>([])
  const [pages, setPages] = React.useState<{
    ratios: number[]
    regions: Region[]
  }>({ ratios: [], regions: [] })
  const [width, setWidth] = React.useState(0)

  React.useEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      setWidth(Math.round(entry.contentRect.width))
    )
    if (container.current) observer.observe(container.current)
    return () => observer.disconnect()
  }, [])

  React.useEffect(() => {
    if (!pdf || !width) return
    const drawing = new AbortController()
    const pixels = Math.min(
      width * Math.max(window.devicePixelRatio, 2),
      MAX_PIXEL_WIDTH
    )
    drawPdf(pdf.blob, pixels, drawing.signal)
      .then((drawn) => {
        if (!drawn) return
        setPages({
          ratios: drawn.map((c) => c.width / c.height),
          regions: pdf.regions,
        })
        requestAnimationFrame(() =>
          drawn.forEach((source, i) => {
            const target = canvases.current[i]
            if (target) copyCanvas(source, target)
          })
        )
      })
      .catch((error: unknown) => {
        if (!drawing.signal.aborted)
          console.error("Could not draw the page", error)
      })
    return () => drawing.abort()
  }, [pdf, width])

  const ratios = pages.ratios.length
    ? pages.ratios
    : [cv.design.paper === "A4" ? 210 / 297 : 8.5 / 11]

  return (
    <div ref={container} className="flex w-full flex-col gap-6">
      {ratios.map((ratio, page) => (
        <div key={page}>
          <div
            className="relative w-full rounded-[3px] sheet"
            style={{ aspectRatio: ratio }}
          >
            <canvas
              ref={(node) => {
                canvases.current[page] = node
              }}
              className="absolute inset-0 size-full rounded-[3px]"
              aria-hidden
            />
            {pages.regions
              .filter((region) => region.page === page)
              .map((region) => (
                <button
                  key={region.field}
                  type="button"
                  aria-label={`${describe(region.field, cv)}${marked.has(region.field) ? ", has a tip" : ""}`}
                  data-marked={marked.has(region.field) || undefined}
                  onClick={() => onEdit(region.field)}
                  className="region absolute"
                  style={{
                    left: `${region.x * 100}%`,
                    top: `${region.y * 100}%`,
                    width: `${region.width * 100}%`,
                    height: `${region.height * 100}%`,
                  }}
                />
              ))}
          </div>
          {ratios.length > 1 && (
            <p className="mt-2.5 text-center text-xs text-mist">
              Page {page + 1} of {ratios.length}
            </p>
          )}
        </div>
      ))}
    </div>
  )
}
