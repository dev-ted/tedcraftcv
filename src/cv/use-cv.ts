import * as React from "react"
import type { Cv } from "./model"
import { loadCv, saveCv } from "./store"

const SAVE_AFTER = 300

type Loaded = { cv: Cv; undo?: { label: string; cv: Cv } }

/** Loads one CV and saves every change to this device. */
export function useCv(id: string) {
  const [state, setState] = React.useState<Loaded | "loading" | "missing">(
    "loading"
  )
  const [saving, setSaving] = React.useState<"saved" | "saving" | "failed">(
    "saved"
  )
  const unsaved = React.useRef<Cv>(undefined)
  const timer = React.useRef<number>(undefined)
  const savedAt = React.useRef(0)

  const flush = React.useCallback(async () => {
    window.clearTimeout(timer.current)
    const cv = unsaved.current
    if (!cv) return
    try {
      await saveCv(cv)
      savedAt.current = cv.updatedAt
      if (unsaved.current !== cv) return
      unsaved.current = undefined
      setSaving("saved")
    } catch {
      setSaving("failed")
    }
  }, [])

  React.useEffect(() => {
    let current = true
    const load = async () => {
      const cv = await loadCv(id).catch(() => undefined)
      // Edits here win over a copy that another tab saved.
      if (!current || unsaved.current) return
      if (!cv) setState("missing")
      else if (cv.updatedAt > savedAt.current) {
        savedAt.current = cv.updatedAt
        setState({ cv })
      }
    }
    savedAt.current = 0
    void load()
    const onVisibility = () =>
      void (document.visibilityState === "hidden" ? flush() : load())
    document.addEventListener("visibilitychange", onVisibility)
    window.addEventListener("pagehide", flush)
    return () => {
      current = false
      document.removeEventListener("visibilitychange", onVisibility)
      window.removeEventListener("pagehide", flush)
      void flush()
    }
  }, [id, flush])

  /** Pass a label for removals, so they can be undone until the next edit. */
  const update = React.useCallback(
    (change: (cv: Cv) => Cv, undoLabel?: string) =>
      setState((previous) => {
        if (typeof previous === "string") return previous
        const cv = { ...change(previous.cv), updatedAt: Date.now() }
        return {
          cv,
          undo: undoLabel ? { label: undoLabel, cv: previous.cv } : undefined,
        }
      }),
    []
  )

  const loaded = typeof state === "string" ? undefined : state
  const cv = loaded?.cv
  React.useEffect(() => {
    if (!cv || cv.updatedAt <= savedAt.current) return
    unsaved.current = cv
    setSaving("saving")
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(flush, SAVE_AFTER)
  }, [cv, flush])

  return {
    status: typeof state === "string" ? state : ("ready" as const),
    cv,
    undo: loaded?.undo,
    saving,
    update,
    retry: flush,
  }
}

export type UpdateCv = ReturnType<typeof useCv>["update"]
