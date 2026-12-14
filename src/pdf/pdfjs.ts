import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs"
import pdfWorkerUrl from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url"

// Tests run outside a browser, where pdf.js finds its worker by itself.
if (typeof window !== "undefined")
  pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl

// One for the whole visit: starting another for every PDF is slow.
let worker: InstanceType<typeof pdfjs.PDFWorker> | undefined

/** Opens a PDF we made ourselves. Anybody else's gets a worker of its own. */
export async function openPdf(blob: Blob) {
  const data = new Uint8Array(await blob.arrayBuffer())
  worker ??= new pdfjs.PDFWorker()
  return pdfjs.getDocument({ data, worker, verbosity: 0 })
}

export { pdfjs }
