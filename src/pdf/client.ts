import * as React from "react"
import type { Cv } from "@/cv/model"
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
          setState({ pdf, failed: false })
        } catch {
          setState((previous) => ({ ...previous, failed: true }))
        }
      }
      busy.current = false
    })()
  }, [cv, enabled])

  return state
}
