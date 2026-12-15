import {
  Toast,
  ToastDescription,
  ToastRegion,
  ToastTitle,
} from "@ui-sdk/react/toast"
import { CircleAlertIcon, CircleCheckIcon } from "lucide-react"

export { toast } from "@ui-sdk/react/toast"

export function Toaster() {
  return (
    <ToastRegion side="bottom" align="center" aria-label="Messages">
      {() => (
        <Toast className="flex items-start gap-2.5 rounded-[20px] bg-ink px-4 py-3 text-sm text-paper shadow-float">
          <CircleCheckIcon
            data-show="success"
            aria-hidden
            className="mt-px size-4 shrink-0 text-teal not-in-data-[type=success]:hidden"
          />
          <CircleAlertIcon
            data-show="error"
            aria-hidden
            className="mt-px size-4 shrink-0 text-danger not-in-data-[type=error]:hidden"
          />
          <div className="min-w-0">
            <ToastTitle className="font-medium" />
            <ToastDescription className="mt-0.5 text-paper/70" />
          </div>
        </Toast>
      )}
    </ToastRegion>
  )
}
