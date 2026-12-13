import type * as React from "react"
import * as MenuPrimitive from "@ui-sdk/react/menu"
import { cn } from "cn"

export const Menu = MenuPrimitive.Menu
export const MenuTrigger = MenuPrimitive.MenuTrigger
export const MenuGroup = MenuPrimitive.MenuGroup

export function MenuContent({
  className,
  ...props
}: Omit<React.ComponentProps<typeof MenuPrimitive.MenuContent>, "className"> & {
  className?: string
}) {
  return (
    <MenuPrimitive.MenuContent
      sideOffset={6}
      className={cn(
        "z-50 max-h-(--available-height) min-w-40 origin-(--transform-origin) overflow-y-auto rounded-card border border-line bg-surface p-1 shadow-float transition-[opacity,scale] duration-150 ease-out outline-none data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0",
        className
      )}
      {...props}
    />
  )
}

export function MenuLabel({ children }: { children: React.ReactNode }) {
  return (
    <MenuPrimitive.MenuGroupLabel className="px-3 pt-2.5 pb-1 text-xs text-mist">
      {children}
    </MenuPrimitive.MenuGroupLabel>
  )
}

export function MenuItem({
  danger,
  ...props
}: React.ComponentProps<typeof MenuPrimitive.MenuItem> & { danger?: boolean }) {
  return (
    <MenuPrimitive.MenuItem
      className={cn(
        "flex min-h-9 items-center gap-2.5 rounded-field px-3 text-sm outline-none select-none data-highlighted:bg-subtle pointer-coarse:min-h-11 data-disabled:opacity-40 [&_svg]:size-4 [&_svg]:text-mist",
        danger && "text-danger [&_svg]:text-danger"
      )}
      {...props}
    />
  )
}
