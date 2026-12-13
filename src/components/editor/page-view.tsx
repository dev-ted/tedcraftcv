import * as React from "react"
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs"
import pdfWorkerUrl from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url"
import type { Cv } from "@/cv/model"
import type { Region, RenderedPdf } from "@/pdf/render"

pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl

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
  onEdit,
}: {
  pdf?: RenderedPdf
  cv: Cv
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
    const isStale = () => drawing.signal.aborted
    let task: pdfjs.PDFDocumentLoadingTask | undefined
    void (async () => {
      const data = new Uint8Array(await pdf.blob.arrayBuffer())
      if (isStale()) return
      task = pdfjs.getDocument({ data })
      const doc = await task.promise
      const pixels = Math.min(
        width * Math.max(window.devicePixelRatio, 2),
        MAX_PIXEL_WIDTH
      )
      // Drawn off screen first, so the page on show never blinks while you type.
      const drawn: HTMLCanvasElement[] = []
      for (let n = 1; n <= doc.numPages; n++) {
        const page = await doc.getPage(n)
        const viewport = page.getViewport({
          scale: pixels / page.getViewport({ scale: 1 }).width,
        })
        const canvas = document.createElement("canvas")
        canvas.width = viewport.width
        canvas.height = viewport.height
        await page.render({ canvas, viewport }).promise
        if (isStale()) return
        drawn.push(canvas)
      }
      setPages({
        ratios: drawn.map((c) => c.width / c.height),
        regions: pdf.regions,
      })
      requestAnimationFrame(() =>
        drawn.forEach((source, i) => {
          const target = canvases.current[i]
          if (!target) return
          target.width = source.width
          target.height = source.height
          target.getContext("2d")?.drawImage(source, 0, 0)
        })
      )
    })().catch((error: unknown) => {
      if (!isStale()) console.error("Could not draw the page", error)
    })
    return () => {
      drawing.abort()
      void task?.destroy()
    }
  }, [pdf, width])

  const ratios = pages.ratios.length
    ? pages.ratios
    : [cv.design.paper === "A4" ? 210 / 297 : 8.5 / 11]

  return (
    <div ref={container} className="flex w-full flex-col gap-5">
      {ratios.map((ratio, page) => (
        <div
          key={page}
          className="relative w-full bg-white sheet"
          style={{ aspectRatio: ratio }}
        >
          <canvas
            ref={(node) => {
              canvases.current[page] = node
            }}
            className="absolute inset-0 size-full"
            aria-hidden
          />
          {pages.regions
            .filter((region) => region.page === page)
            .map((region) => (
              <button
                key={region.field}
                type="button"
                aria-label={describe(region.field, cv)}
                onClick={() => onEdit(region.field)}
                className="absolute region"
                style={{
                  left: `${region.x * 100}%`,
                  top: `${region.y * 100}%`,
                  width: `${region.width * 100}%`,
                  height: `${region.height * 100}%`,
                }}
              />
            ))}
        </div>
      ))}
    </div>
  )
}
