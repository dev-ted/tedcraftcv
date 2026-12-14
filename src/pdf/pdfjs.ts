import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs"
import pdfWorkerUrl from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url"

// Tests run outside a browser, where pdf.js finds its worker by itself.
if (typeof window !== "undefined")
  pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl

export { pdfjs }
