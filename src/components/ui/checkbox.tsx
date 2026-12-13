import type * as React from "react"
import {
  CheckboxIndicator,
  Checkbox as CheckboxPrimitive,
} from "@ui-sdk/react/checkbox"
import { CheckIcon } from "lucide-react"

export function Checkbox(
  props: React.ComponentProps<typeof CheckboxPrimitive>
) {
  return (
    <CheckboxPrimitive
      className="relative grid size-5 shrink-0 place-items-center rounded-[6px] border border-mist/60 bg-surface transition-colors after:absolute after:-inset-3 hover:border-mist data-checked:border-ink data-checked:bg-ink data-checked:text-paper"
      {...props}
    >
      <CheckboxIndicator>
        <CheckIcon className="size-3.5" strokeWidth={3} />
      </CheckboxIndicator>
    </CheckboxPrimitive>
  )
}
