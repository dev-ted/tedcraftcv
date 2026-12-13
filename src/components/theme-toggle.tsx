import * as React from "react"
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control"
import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react"
import { Hint } from "@/components/ui/hint"

const KEY = "tedcraftcv:theme"
const THEMES = [
  { value: "light", label: "Light", Icon: SunIcon },
  { value: "dark", label: "Dark", Icon: MoonIcon },
  { value: "system", label: "Same as device", Icon: MonitorIcon },
] as const

/** Runs before the first paint, so a saved theme never flashes the wrong one. */
export const themeScript = `try{var t=localStorage.getItem("${KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.colorScheme=t}catch(e){}`

export function ThemeToggle() {
  const [theme, setTheme] = React.useState("system")
  React.useEffect(
    () => setTheme(document.documentElement.dataset.colorScheme ?? "system"),
    []
  )

  const apply = (next: string) => {
    setTheme(next)
    if (next === "system") delete document.documentElement.dataset.colorScheme
    else document.documentElement.dataset.colorScheme = next
    try {
      localStorage.setItem(KEY, next)
    } catch {
      // Storage is blocked: the theme still changes, it just isn't remembered.
    }
  }

  return (
    <SegmentedControl
      aria-label="Theme"
      value={theme}
      onValueChange={(next) => next && apply(next)}
      className="relative isolate inline-flex rounded-full bg-subtle p-0.5"
    >
      <SegmentedControlIndicator className="absolute top-(--segmented-control-indicator-top) left-(--segmented-control-indicator-left) -z-10 h-(--segmented-control-indicator-height) w-(--segmented-control-indicator-width) rounded-full bg-surface shadow-card transition-[left] duration-200 ease-out not-data-visible:hidden data-[activation-direction=none]:transition-none dark:bg-[#404040]" />
      {THEMES.map(({ value, label, Icon }) => (
        <Hint key={value} label={label}>
          <SegmentedControlItem
            value={value}
            aria-label={label}
            className="grid size-7 place-items-center rounded-full text-mist transition-colors pointer-coarse:size-9 data-checked:text-ink"
          >
            <Icon className="size-3.5" aria-hidden="true" />
          </SegmentedControlItem>
        </Hint>
      ))}
    </SegmentedControl>
  )
}
