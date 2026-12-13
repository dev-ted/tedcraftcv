import * as React from "react"

export function useMediaQuery(query: string) {
  return React.useSyncExternalStore(
    React.useCallback(
      (notify) => {
        const media = window.matchMedia(query)
        media.addEventListener("change", notify)
        return () => media.removeEventListener("change", notify)
      },
      [query]
    ),
    () => window.matchMedia(query).matches,
    () => false
  )
}
