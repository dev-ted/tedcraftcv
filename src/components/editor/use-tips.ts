import * as React from "react"
import type { Cv } from "@/cv/model"
import { findTips, tipKey } from "@/cv/tips"
import type { Tip } from "@/cv/tips"

const AFTER_TYPING = 700

const isSame = (a: Tip) => (b: Tip) =>
  a.rule === b.rule && a.elementId === b.elementId

/**
 * The tips for a CV, kept out of the way of writing. What is being written,
 * `writing`, is never criticised half done: a tip there can go when it's dealt
 * with, but a new one waits until the person has moved on.
 */
export function useTips(cv: Cv, writing?: string) {
  const [tips, setTips] = React.useState<Tip[]>(() => findTips(cv))
  const latest = React.useRef(cv)

  React.useEffect(() => {
    latest.current = cv
    const timer = window.setTimeout(
      () =>
        setTips((shown) =>
          findTips(cv).filter(
            (tip) =>
              (tip.open.item ?? tip.open.panel) !== writing ||
              shown.some(isSame(tip))
          )
        ),
      AFTER_TYPING
    )
    return () => window.clearTimeout(timer)
  }, [cv, writing])

  React.useEffect(() => setTips(findTips(latest.current)), [writing])

  // A dismissed tip goes at once, without waiting for the next check.
  return tips.filter((tip) => !cv.dismissed.includes(tipKey(tip)))
}
