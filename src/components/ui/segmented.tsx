import type * as React from "react"
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control"
import { cn } from "cn"

/** A few choices side by side, with the chosen one sliding between them. */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: {
  label: string
  value: T
  options: { value: T; label: React.ReactNode }[]
  onChange: (value: T) => void
  className?: string
}) {
  return (
    <SegmentedControl
      aria-label={label}
      value={value}
      onValueChange={(next) => next && onChange(next)}
      className={cn(
        "relative isolate grid auto-cols-fr grid-flow-col rounded-full bg-subtle p-1",
        className
      )}
    >
      <SegmentedControlIndicator className="absolute top-(--segmented-control-indicator-top) left-(--segmented-control-indicator-left) -z-10 h-(--segmented-control-indicator-height) w-(--segmented-control-indicator-width) rounded-full bg-surface shadow-card transition-[left] duration-200 ease-out not-data-visible:hidden data-[activation-direction=none]:transition-none dark:bg-[#404040]" />
      {options.map((option) => (
        <SegmentedControlItem
          key={option.value}
          value={option.value}
          className="flex h-8 items-center justify-center gap-1.5 rounded-full px-3 text-sm font-medium text-mist transition-colors select-none pointer-coarse:h-10 data-checked:text-ink"
        >
          {option.label}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  )
}
