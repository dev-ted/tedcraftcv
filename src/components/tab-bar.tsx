import type * as React from "react"
import { cn } from "cn"

/** The floating bar phones get, in thumb reach. Its tabs are links or buttons styled by `tabClass`. */
export function TabBar({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <nav
      aria-label={label}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-3 pb-[max(12px,env(safe-area-inset-bottom))] lg:hidden"
    >
      <div className="pointer-events-auto mx-auto grid max-w-sm auto-cols-fr grid-flow-col gap-1 rounded-[22px] border border-line bg-surface/85 p-1.5 shadow-float backdrop-blur-xl">
        {children}
      </div>
    </nav>
  )
}

export const tabClass = cn(
  "flex flex-col items-center gap-0.5 rounded-[16px] pt-1.5 pb-1 text-[11px] font-medium text-mist transition-[background-color,color,scale] duration-150 ease-out select-none active:scale-[0.96]",
  "aria-[current]:bg-subtle aria-[current]:text-ink [&_svg]:size-[22px] [&_svg]:stroke-[1.75]"
)
