import * as React from "react"
import type { Cv } from "@/cv/model"
import { readBack } from "./reading"
import type { Reading } from "./reading"
import type { RenderedPdf } from "./render"
import type { Reply } from "./worker"

type Job = {
  resolve: (result: RenderedPdf) => void
  reject: (error: Error) => void
}

const jobs = new Map<number, Job>()
let worker: Worker | undefined
let nextId = 0

function getWorker() {
  if (worker) return worker
  worker = new Worker(new URL("./worker.ts", import.meta.url), {
    type: "module",
  })
  worker.onmessage = ({ data }: MessageEvent<Reply>) => {
    const job = jobs.get(data.id)
    jobs.delete(data.id)
    if ("error" in data) job?.reject(new Error(data.error))
    else job?.resolve(data.result)
  }
  // A crashed worker never answers, so fail what's waiting and start fresh next time.
  worker.onerror = () => {
    worker?.terminate()
    worker = undefined
    for (const job of jobs.values()) job.reject(new Error("PDF worker stopped"))
    jobs.clear()
  }
  return worker
}

export function renderInWorker(cv: Cv) {
  return new Promise<RenderedPdf>((resolve, reject) => {
    const id = nextId++
    jobs.set(id, { resolve, reject })
    getWorker().postMessage({ id, cv })
  })
}

/** The PDF for `cv`, redrawn as it changes. Edits made mid-draw are drawn once, together. */
export function usePdf(cv: Cv, enabled: boolean) {
  const [state, setState] = React.useState<{
    pdf?: RenderedPdf
    /** What `pdf` was drawn from. */
    source?: Cv
    failed: boolean
  }>({ failed: false })
  const latest = React.useRef(cv)
  const busy = React.useRef(false)

  React.useEffect(() => {
    latest.current = cv
    if (!enabled || busy.current) return
    busy.current = true
    void (async () => {
      let drawn: Cv | undefined
      while (drawn !== latest.current) {
        drawn = latest.current
        try {
          const pdf = await renderInWorker(drawn)
          setState({ pdf, source: drawn, failed: false })
        } catch {
          setState((previous) => ({ ...previous, failed: true }))
        }
      }
      busy.current = false
    })()
  }, [cv, enabled])

  return state
}

const PAUSE_IN_TYPING = 500

/** The finished PDF read back as software would, once typing pauses. */
export function useReading(pdf?: RenderedPdf, source?: Cv) {
  const [reading, setReading] = React.useState<Reading>()
  React.useEffect(() => {
    if (!pdf || !source) return
    let isStale = false
    const timer = window.setTimeout(() => {
      readBack(source, pdf.blob)
        .then((next) => !isStale && setReading(next))
        .catch((error: unknown) =>
          console.error("Could not read the PDF back", error)
        )
    }, PAUSE_IN_TYPING)
    return () => {
      isStale = true
      window.clearTimeout(timer)
    }
  }, [pdf, source])
  return reading
}
