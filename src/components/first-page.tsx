import * as React from "react"
import type { Cv } from "@/cv/model"
import { renderInWorker } from "@/pdf/client"
import { copyCanvas, drawPdf } from "@/pdf/draw"

/** The first page of a CV, drawn from its real PDF at the size it is shown. Fills its parent. */
export function FirstPage({ cv, onDrawn }: { cv: Cv; onDrawn?: () => void }) {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const drawn = React.useEffectEvent(() => onDrawn?.())

  React.useEffect(() => {
    const drawing = new AbortController()
    const width = canvas.current?.clientWidth ?? 0
    void (async () => {
      const { blob } = await renderInWorker(cv)
      const pages = await drawPdf(
        blob,
        width * window.devicePixelRatio,
        drawing.signal,
        1
      )
      if (!pages || !canvas.current) return
      copyCanvas(pages[0], canvas.current)
      canvas.current.style.opacity = "1"
      drawn()
    })().catch(() => {
      // The card still names the CV, and opening it explains what went wrong.
    })
    return () => drawing.abort()
  }, [cv])

  return (
    <canvas
      ref={canvas}
      aria-hidden
      className="absolute inset-x-0 top-0 w-full opacity-0 transition-opacity duration-300"
    />
  )
}
