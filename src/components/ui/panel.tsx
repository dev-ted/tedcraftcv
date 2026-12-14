import type * as React from "react"
import { Dialog, DialogBackdrop, DialogContent } from "@ui-sdk/react/dialog"

export const titleClass = "text-lg font-semibold tracking-[-0.02em]"
export const aboutClass = "mt-2 leading-relaxed text-mist"

/** A small window over the page. Give it a DialogTitle and a DialogDescription. */
export function Panel({
  open,
  onClose,
  children,
}: {
  open: boolean
  onClose: () => void
  children: React.ReactNode
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogBackdrop className="fixed inset-0 z-50 bg-black/40 transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0" />
      <DialogContent className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[min(26rem,calc(100vw-2rem))] -translate-1/2 overflow-y-auto overscroll-contain rounded-panel border border-line bg-surface p-6 shadow-float transition-[opacity,scale] duration-200 ease-out outline-none data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
        {children}
      </DialogContent>
    </Dialog>
  )
}
