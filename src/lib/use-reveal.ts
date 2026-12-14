import * as React from "react"

/**
 * Holds back anything marked data-reveal until it is scrolled to, once. Only
 * what is still below the screen waits, so nothing on show ever disappears, and
 * without JavaScript it is all simply there. styles.css says how each arrives.
 */
export function useReveal() {
  React.useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting) continue
          target.removeAttribute("data-wait")
          observer.unobserve(target)
        }
      },
      { rootMargin: "0px 0px -14% 0px" }
    )
    for (const element of document.querySelectorAll("[data-reveal]")) {
      if (element.getBoundingClientRect().top < window.innerHeight) continue
      element.setAttribute("data-wait", "")
      observer.observe(element)
    }
    return () => observer.disconnect()
  }, [])
}

/** Arrives after the ones before it: style={nth(2)}. */
export const nth = (i: number) => ({ "--i": i }) as React.CSSProperties
