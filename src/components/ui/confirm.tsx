import type * as React from "react"
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@ui-sdk/react/alert-dialog"
import { Button, buttonVariants } from "./button"

/** Asks before something that can't be undone. */
export function Confirm({
  open,
  title,
  children,
  action,
  cancel,
  onConfirm,
  onClose,
}: {
  open: boolean
  title: string
  children: React.ReactNode
  action: string
  cancel: string
  onConfirm: () => void
  onClose: () => void
}) {
  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && onClose()}>
      <AlertDialogBackdrop className="fixed inset-0 z-50 bg-black/40 transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0" />
      <AlertDialogContent className="fixed top-1/2 left-1/2 z-50 w-[min(26rem,calc(100vw-2rem))] -translate-1/2 rounded-panel border border-line bg-surface p-6 shadow-float transition-[opacity,scale] duration-200 ease-out outline-none data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
        <AlertDialogTitle className="text-lg font-semibold tracking-[-0.02em]">
          {title}
        </AlertDialogTitle>
        <AlertDialogDescription className="mt-2 leading-relaxed wrap-anywhere text-mist">
          {children}
        </AlertDialogDescription>
        <div className="mt-6 flex justify-end gap-2">
          <AlertDialogClose
            className={buttonVariants({ variant: "secondary" })}
          >
            {cancel}
          </AlertDialogClose>
          <Button variant="danger" onClick={onConfirm}>
            {action}
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  )
}
