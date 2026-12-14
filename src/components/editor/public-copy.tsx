import * as React from "react"
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog"
import { XIcon } from "lucide-react"
import { Button, buttonVariants } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import type { Cv } from "@/cv/model"
import { PRIVATE, isSame, publicCopy } from "@/cv/public"
import type { Finding, Private } from "@/cv/public"

type Props = {
  cv: Cv
  onDownload: (type: "pdf" | "docx", copy: Cv) => void
}

/** Shows what a copy for posting online leaves out, then makes it. */
export function PublicCopy({
  open,
  onClose,
  ...props
}: Props & { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogBackdrop className="fixed inset-0 z-50 bg-black/40 transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0" />
      <DialogContent className="fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[min(30rem,calc(100vw-2rem))] -translate-1/2 flex-col overflow-hidden rounded-panel border border-line bg-surface shadow-float transition-[opacity,scale] duration-200 ease-out outline-none data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
        <Choices {...props} />
      </DialogContent>
    </Dialog>
  )
}

function Choices({ cv, onDownload }: Props) {
  // One way to be reached is enough, and a phone number draws the most scams.
  const [kept, setKept] = React.useState<Finding[]>(() =>
    cv.person.email.trim()
      ? []
      : publicCopy(cv).found.filter(({ kind }) => kind === "phone")
  )
  const { found, cv: copy } = React.useMemo(
    () => publicCopy(cv, kept),
    [cv, kept]
  )
  const kinds = (Object.keys(PRIVATE) as Private[]).filter((kind) =>
    found.some((finding) => finding.kind === kind)
  )
  const { email, phone } = copy.person

  return (
    <>
      <div className="min-h-0 overflow-y-auto overscroll-contain p-6 pb-5">
        <div className="flex items-start justify-between gap-3">
          <DialogTitle className="text-lg font-semibold tracking-[-0.02em]">
            A copy to post online
          </DialogTitle>
          <DialogClose
            aria-label="Close"
            className={buttonVariants({
              variant: "ghost",
              size: "icon",
              className: "-mt-1.5 -mr-2 text-mist",
            })}
          >
            <XIcon />
          </DialogClose>
        </div>
        <DialogDescription className="mt-1 leading-relaxed text-mist">
          {found.length
            ? "For job boards and other places strangers can look. Whatever is ticked is left out. Your own CV doesn't change."
            : "We found nothing private to leave out, so this copy has everything your CV has."}
        </DialogDescription>
        {kinds.map((kind) => (
          <fieldset key={kind} className="mt-5">
            <legend className="text-sm font-medium">{PRIVATE[kind]}</legend>
            {found
              .filter((finding) => finding.kind === kind)
              .map((finding) => (
                <Choice
                  key={finding.text}
                  text={finding.text}
                  checked={!kept.some((other) => isSame(other, finding))}
                  onChange={(checked) =>
                    setKept(
                      checked
                        ? kept.filter((other) => !isSame(other, finding))
                        : [...kept, finding]
                    )
                  }
                />
              ))}
            {kind === "address" &&
              copy.person.location !== cv.person.location &&
              copy.person.location && (
                <p className="mt-1 pl-8 text-sm text-mist">
                  “{copy.person.location}” stays.
                </p>
              )}
          </fieldset>
        ))}
        <p className="mt-5 text-sm leading-relaxed text-mist">
          {!email.trim() &&
            !phone.trim() &&
            "Nobody can reach you from this copy: it has no phone or email. "}
          We look for patterns and can miss some, so read the file before you
          post it.
        </p>
      </div>
      <p className="border-t border-line px-4 pt-4 text-sm leading-relaxed text-mist">
        The Word file is one plain column. It leaves out the photo and the
        page's shapes.
      </p>
      <div className="flex flex-wrap-reverse justify-end gap-2 p-4">
        <Button variant="secondary" onClick={() => onDownload("docx", copy)}>
          Download Word
        </Button>
        <Button onClick={() => onDownload("pdf", copy)}>Download PDF</Button>
      </div>
    </>
  )
}

function Choice({
  text,
  checked,
  onChange,
}: {
  text: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  const id = React.useId()
  return (
    <div className="mt-2 flex min-h-8 items-start gap-3 pointer-coarse:min-h-11">
      <Checkbox
        id={id}
        checked={checked}
        onCheckedChange={(next) => onChange(next === true)}
      />
      <label
        htmlFor={id}
        className="min-w-0 flex-1 cursor-pointer leading-5 wrap-anywhere"
      >
        {text}
      </label>
    </div>
  )
}
