import { openPdf } from "./pdfjs"

/**
 * Draws a PDF's pages to canvases that aren't on screen yet, so what's on show
 * never blinks. Resolves to nothing if `signal` aborts first.
 */
export async function drawPdf(
  blob: Blob,
  pixelWidth: number,
  signal: AbortSignal,
  maxPages = Infinity
) {
  const isAborted = () => signal.aborted
  if (isAborted()) return
  const task = await openPdf(blob)
  try {
    const doc = await task.promise
    const pages: HTMLCanvasElement[] = []
    for (
      let n = 1;
      n <= Math.min(doc.numPages, maxPages) && !isAborted();
      n++
    ) {
      const page = await doc.getPage(n)
      const viewport = page.getViewport({
        scale: pixelWidth / page.getViewport({ scale: 1 }).width,
      })
      const canvas = document.createElement("canvas")
      canvas.width = viewport.width
      canvas.height = viewport.height
      await page.render({ canvas, viewport }).promise
      pages.push(canvas)
    }
    return isAborted() ? undefined : pages
  } finally {
    void task.destroy()
  }
}

export function copyCanvas(from: HTMLCanvasElement, to: HTMLCanvasElement) {
  to.width = from.width
  to.height = from.height
  to.getContext("2d")?.drawImage(from, 0, 0)
}
