import type * as React from "react"
import { Button as ButtonPrimitive } from "@ui-sdk/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

const styles = cva(
  "inline-flex shrink-0 pressable items-center justify-center gap-2 rounded-full text-sm font-medium whitespace-nowrap select-none disabled:pointer-events-none disabled:opacity-40 aria-disabled:opacity-40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        primary: "bg-ink text-paper hover:bg-ink/85",
        secondary: "border border-line bg-surface text-ink hover:bg-subtle",
        ghost: "text-ink hover:bg-subtle aria-expanded:bg-subtle",
        danger: "bg-danger text-white hover:bg-danger/85 dark:text-[#0a0a0a]",
      },
      size: {
        sm: "h-8 px-3 pointer-coarse:h-10",
        md: "h-10 px-4 pointer-coarse:h-11",
        lg: "h-12 px-6 text-base",
        icon: "size-9 pointer-coarse:size-11",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  }
)

type Look = VariantProps<typeof styles> & { className?: string }

/** The same look for a link. Later classes win over the variant's own. */
export const buttonVariants = ({ className, ...look }: Look = {}) =>
  cn(styles(look), className)

export function Button({
  className,
  variant,
  size,
  ...props
}: Omit<React.ComponentProps<typeof ButtonPrimitive>, "className"> & Look) {
  return (
    <ButtonPrimitive
      className={buttonVariants({ variant, size, className })}
      {...props}
    />
  )
}
