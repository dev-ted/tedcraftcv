import * as React from "react"
import { flushSync } from "react-dom"
import { Link, createFileRoute } from "@tanstack/react-router"
import {
  ChevronLeftIcon,
  DownloadIcon,
  FileTextIcon,
  PencilLineIcon,
  Share2Icon,
} from "lucide-react"
import { PageView } from "@/components/editor/page-view"
import { WritePane } from "@/components/editor/write-pane"
import { Button } from "@/components/ui/button"
import { Hint } from "@/components/ui/hint"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { FONTS, cvHasContent, fileName } from "@/cv/model"
import type { Cv, FontId } from "@/cv/model"
import { useCv } from "@/cv/use-cv"
import type { UpdateCv } from "@/cv/use-cv"
import { useMediaQuery } from "@/lib/use-media-query"
import { renderInWorker, usePdf } from "@/pdf/client"

export const Route = createFileRoute("/app/$id")({
  head: () => ({ meta: [{ title: "Edit CV | tedcraftcv" }] }),
  component: EditorRoute,
})

function EditorRoute() {
  const { id } = Route.useParams()
  const { status, cv, ...rest } = useCv(id)
  if (status === "missing") return <Missing />
  if (!cv) return <div className="min-h-svh bg-background" />
  return <Editor key={id} cv={cv} {...rest} />
}

function Missing() {
  return (
    <main className="grid min-h-svh place-items-center p-6 desk">
      <div className="max-w-md">
        <h1 className="text-2xl font-semibold tracking-tight">
          This CV isn't on this device
        </h1>
        <p className="mt-3 mb-6">
          CVs stay in the browser they were written in, so a link to one doesn't
          work anywhere else. It may also have been deleted here.
        </p>
        <Link to="/app" className="underline underline-offset-4">
          See the CVs on this device
        </Link>
      </div>
    </main>
  )
}

/** Which form field a piece of the page belongs to, and the entry that must open to show it. */
function locate(cv: Cv, field: string) {
  if (field === "person") return { elementId: "person-fullName" }
  const itemId = field.replace(/-details$/, "")
  const isItem = cv.sections.some(
    (s) => "items" in s && s.items.some((i) => i.id === itemId)
  )
  if (!isItem) return { elementId: field }
  return {
    openItem: itemId,
    elementId: field === itemId ? `${itemId}-first` : field,
  }
}

type Output = "idle" | "working" | "failed"

function useOutput(cv: Cv) {
  const [output, setOutput] = React.useState<Output>("idle")
  const make = async (use: (file: File) => Promise<void> | void) => {
    setOutput("working")
    try {
      const { blob } = await renderInWorker(cv)
      await use(new File([blob], fileName(cv), { type: "application/pdf" }))
      setOutput("idle")
    } catch (error) {
      // Closing the share sheet isn't a failure.
      const cancelled = error instanceof Error && error.name === "AbortError"
      setOutput(cancelled ? "idle" : "failed")
    }
  }
  return {
    output,
    download: () =>
      make((file) => {
        const url = URL.createObjectURL(file)
        const link = document.createElement("a")
        link.href = url
        link.download = file.name
        link.click()
        // Some phones read the file well after the click.
        window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
      }),
    share: () => make((file) => navigator.share({ files: [file] })),
  }
}

const canShareFiles = () =>
  typeof navigator.canShare === "function" &&
  navigator.canShare({
    files: [new File([""], "cv.pdf", { type: "application/pdf" })],
  })

function Editor({
  cv,
  undo,
  saving,
  update,
  retry,
}: {
  cv: Cv
  undo?: { label: string; cv: Cv }
  saving: "saved" | "saving" | "failed"
  update: UpdateCv
  retry: () => void
}) {
  const isWide = useMediaQuery("(min-width: 1024px)")
  const [view, setView] = React.useState<"write" | "page">("write")
  const [openItem, setOpenItem] = React.useState<string>()

  const { pdf, failed } = usePdf(cv, isWide || view === "page")
  const { output, download, share } = useOutput(cv)
  const empty = !cvHasContent(cv)
  const [shareable] = React.useState(canShareFiles)

  const edit = (field: string) => {
    const target = locate(cv, field)
    // Phones only raise the keyboard if focus moves inside the tap itself.
    flushSync(() => {
      setView("write")
      if (target.openItem) setOpenItem(target.openItem)
    })
    const element = document.getElementById(target.elementId)
    element?.focus({ preventScroll: true })
    // To the top, under the header: a long field is taller than the screen.
    element?.scrollIntoView({ block: "start" })
  }

  return (
    <div className="h-dvh overflow-hidden lg:grid lg:grid-cols-[minmax(400px,480px)_1fr]">
      <div
        className="relative h-full scroll-pt-24 overflow-y-auto overscroll-contain bg-background max-lg:pb-[calc(env(safe-area-inset-bottom)+150px)]"
        hidden={!isWide && view !== "write"}
      >
        <header className="sticky top-0 z-20 bg-background/90 pt-[env(safe-area-inset-top)] backdrop-blur-md">
          <div className="flex h-14 items-center justify-between gap-3 pr-5 pl-2 sm:pr-8 sm:pl-5">
            <Link
              to="/app"
              className="flex h-11 items-center gap-1 rounded-md pr-2 text-[15px] font-medium"
            >
              <ChevronLeftIcon aria-hidden className="size-5" />
              Your CVs
            </Link>
            <SaveStatus saving={saving} retry={retry} />
          </div>
        </header>
        <main className="px-5 pt-5 pb-10 sm:px-8">
          <h1 className="sr-only">Edit your CV</h1>
          <WritePane
            cv={cv}
            update={update}
            openItem={openItem}
            onOpenItem={setOpenItem}
          />
        </main>
      </div>

      <div
        className="relative h-full overflow-y-auto overscroll-contain desk max-lg:pb-[calc(env(safe-area-inset-bottom)+96px)]"
        hidden={!isWide && view !== "page"}
      >
        <div className="mx-auto w-full max-w-[860px] px-4 pt-[env(safe-area-inset-top)] pb-10 sm:px-10">
          <div className="flex min-h-14 flex-wrap items-center gap-2 py-2 lg:min-h-18">
            <DesignControls design={cv.design} update={update} />
            <div className="ml-auto flex gap-2 max-lg:hidden">
              {shareable && (
                <Hint label="Share PDF">
                  <Button
                    size="icon-lg"
                    variant="ghost"
                    aria-label="Share PDF"
                    focusableWhenDisabled
                    disabled={empty || output === "working"}
                    onClick={share}
                    className="text-white hover:bg-white/15 hover:text-white"
                  >
                    <Share2Icon />
                  </Button>
                </Hint>
              )}
              <Button
                size="lg"
                disabled={empty || output === "working"}
                onClick={download}
                className="bg-white text-[#171717] hover:bg-white/90"
              >
                <DownloadIcon data-icon="inline-start" />
                Download PDF
              </Button>
            </div>
          </div>
          <Notices
            failed={failed}
            outputFailed={output === "failed"}
            unprintable={pdf?.unprintable ?? []}
            font={cv.design.font}
          />
          <div className="relative">
            <PageView pdf={pdf} cv={cv} onEdit={edit} />
            {empty && (
              <p className="absolute inset-x-0 top-[12%] mx-auto max-w-[30ch] text-center text-[15px] leading-relaxed text-[#525252]">
                Start with your name. The page fills in as you write, and you
                can press any line here to change it.
              </p>
            )}
          </div>
        </div>
      </div>

      <TabBar
        view={view}
        onView={setView}
        disabled={empty || output === "working"}
        onShare={shareable ? share : undefined}
        onDownload={download}
      />

      {undo && (
        <div
          role="status"
          className="fixed inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+84px)] z-40 mx-auto flex max-w-sm undo items-center justify-between gap-3 rounded-lg bg-foreground py-1.5 pr-1.5 pl-4 text-sm text-background shadow-lg lg:right-auto lg:bottom-5 lg:left-8"
        >
          <span className="min-w-0 truncate">{undo.label}</span>
          {/* The pressed button has just gone, so keyboard focus moves here. */}
          <Button
            key={cv.updatedAt}
            autoFocus
            variant="ghost"
            className="text-background hover:bg-background/15 hover:text-background"
            onClick={() => update(() => undo.cv)}
          >
            Undo
          </Button>
        </div>
      )}
    </div>
  )
}

function SaveStatus({
  saving,
  retry,
}: {
  saving: "saved" | "saving" | "failed"
  retry: () => void
}) {
  if (saving === "failed")
    return (
      <p role="alert" className="text-sm text-destructive">
        Not saved. This browser's storage is blocked or full.{" "}
        <button type="button" onClick={retry} className="underline">
          Try again
        </button>
      </p>
    )
  return (
    <p className="text-sm text-muted-foreground">
      {saving === "saving" ? "Saving" : "Saved on this device"}
    </p>
  )
}

function DesignControls({
  design,
  update,
}: {
  design: Cv["design"]
  update: UpdateCv
}) {
  const set = (change: Partial<Cv["design"]>) =>
    update((cv) => ({ ...cv, design: { ...cv.design, ...change } }))
  return (
    <>
      <NativeSelect
        aria-label="Font"
        className="on-desk"
        value={design.font}
        onChange={(e) => set({ font: e.target.value as FontId })}
      >
        {Object.entries(FONTS).map(([id, name]) => (
          <NativeSelectOption key={id} value={id}>
            {name}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      <NativeSelect
        aria-label="Paper size"
        className="on-desk"
        value={design.paper}
        onChange={(e) =>
          set({ paper: e.target.value as Cv["design"]["paper"] })
        }
      >
        <NativeSelectOption value="A4">A4</NativeSelectOption>
        <NativeSelectOption value="LETTER">US Letter</NativeSelectOption>
      </NativeSelect>
    </>
  )
}

function Notices({
  failed,
  outputFailed,
  unprintable,
  font,
}: {
  failed: boolean
  outputFailed: boolean
  unprintable: string[]
  font: FontId
}) {
  const notices = [
    failed &&
      "The page couldn't be redrawn. Your text is safe; it tries again on your next change.",
    outputFailed && "The PDF couldn't be made. Try again in a moment.",
    unprintable.length > 0 &&
      `${FONTS[font]} can't print ${unprintable.slice(0, 8).join(" ")}, so ${unprintable.length === 1 ? "it is" : "they are"} left out of the PDF.`,
  ].filter((notice) => typeof notice === "string")
  if (!notices.length) return null
  return (
    <div role="status" className="mb-4 flex flex-col gap-2">
      {notices.map((notice) => (
        <p
          key={notice}
          className="border-t-2 border-(--coral) pt-2 text-[15px] leading-snug"
        >
          {notice}
        </p>
      ))}
    </div>
  )
}

function TabBar({
  view,
  onView,
  disabled,
  onShare,
  onDownload,
}: {
  view: "write" | "page"
  onView: (view: "write" | "page") => void
  disabled: boolean
  onShare?: () => void
  onDownload: () => void
}) {
  return (
    <nav
      aria-label="CV"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <div className="mx-auto grid max-w-lg auto-cols-fr grid-flow-col">
        <TabButton
          label="Write"
          Icon={PencilLineIcon}
          active={view === "write"}
          onClick={() => onView("write")}
        />
        <TabButton
          label="Page"
          Icon={FileTextIcon}
          active={view === "page"}
          onClick={() => onView("page")}
        />
        {onShare && (
          <TabButton
            label="Share"
            Icon={Share2Icon}
            disabled={disabled}
            onClick={onShare}
          />
        )}
        <TabButton
          label="Download"
          Icon={DownloadIcon}
          disabled={disabled}
          onClick={onDownload}
        />
      </div>
    </nav>
  )
}

function TabButton({
  label,
  Icon,
  active,
  ...button
}: {
  label: string
  Icon: typeof FileTextIcon
  active?: boolean
} & React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      aria-current={active ? "page" : undefined}
      className="flex h-15 pressable flex-col items-center justify-center gap-1 text-xs font-medium text-muted-foreground select-none disabled:opacity-40 aria-[current]:text-(--teal-ink)"
      {...button}
    >
      <Icon aria-hidden className="size-[22px]" strokeWidth={1.75} />
      {label}
    </button>
  )
}
