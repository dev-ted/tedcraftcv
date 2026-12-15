import * as React from "react"
import { flushSync } from "react-dom"
import { Link, createFileRoute } from "@tanstack/react-router"
import {
  ChevronLeftIcon,
  DownloadIcon,
  FilePenLineIcon,
  FileTextIcon,
  GlobeIcon,
  PaletteIcon,
  MessageSquareTextIcon,
  PencilLineIcon,
  Share2Icon,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { cn } from "cn"
import { AdvertCheck } from "@/components/editor/advert-check"
import { ContentPanel } from "@/components/editor/content-panel"
import type { Open } from "@/components/editor/content-panel"
import { DesignPanel } from "@/components/editor/design-panel"
import { TipsContext, TipsPanel } from "@/components/editor/tips"
import { useTips } from "@/components/editor/use-tips"
import { FitNotice, useFit } from "@/components/editor/fit"
import { PublicCopy } from "@/components/editor/public-copy"
import { MachineView } from "@/components/editor/machine-view"
import { PageView } from "@/components/editor/page-view"
import { Mark } from "@/components/logo"
import { TabBar, tabClass } from "@/components/tab-bar"
import { Button, buttonVariants } from "@/components/ui/button"
import { toast } from "@/components/ui/toaster"
import { Hint } from "@/components/ui/hint"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu"
import { Segmented } from "@/components/ui/segmented"
import { WORD_FONTS } from "@/cv/design"
import { cvHasContent, fileName, sectionHasContent } from "@/cv/model"
import type { Cv } from "@/cv/model"
import { sampleCv } from "@/cv/samples"
import { MOST_AT_ONCE, tipKey } from "@/cv/tips"
import { isShared } from "@/cv/store"
import { useCv } from "@/cv/use-cv"
import type { UpdateCv } from "@/cv/use-cv"
import { saveFile } from "@/lib/save-file"
import { useMediaQuery } from "@/lib/use-media-query"
import { renderInWorker, usePdf, useReading } from "@/pdf/client"
import { readBack } from "@/pdf/reading"

export const Route = createFileRoute("/app/$id")({
  head: () => ({ meta: [{ title: "Edit CV | tedcraftcv" }] }),
  component: EditorRoute,
})

function EditorRoute() {
  const { id } = Route.useParams()
  const { status, cv, ...rest } = useCv(id)
  if (status === "missing") return <Missing />
  if (!cv) return <div className="min-h-svh bg-paper" />
  return <Editor key={id} cv={cv} {...rest} />
}

function Missing() {
  return (
    <main className="grid min-h-svh place-items-center p-6 text-center">
      <div className="flex max-w-md flex-col items-center">
        <Mark className="size-14" />
        <h1 className="mt-6 text-2xl font-semibold tracking-[-0.03em]">
          This CV isn't on this device
        </h1>
        <p className="mt-2 text-mist">
          CVs stay in the browser they were written in, so a link to one doesn't
          work anywhere else. It may also have been deleted here.
        </p>
        <Link to="/app" className={buttonVariants({ className: "mt-6" })}>
          See the CVs on this device
        </Link>
      </div>
    </main>
  )
}

/** The field a piece of the page belongs to, and what must be open to show it. */
function locate(
  cv: Cv,
  field: string,
  example?: Cv
): { open: Open; elementId: string } {
  const itemId = field.replace(/-details$/, "")
  if (example) {
    // Pressing part of the example goes to where you'd write your own.
    const pressed = example.sections.find(
      (s) =>
        s.id === field || ("items" in s && s.items.some((i) => i.id === itemId))
    )
    const own =
      pressed &&
      (cv.sections.find((s) => s.title === pressed.title) ??
        cv.sections.find(
          (s) =>
            s.kind === pressed.kind &&
            (s.kind !== "entries" ||
              pressed.kind !== "entries" ||
              s.topic === pressed.topic)
        ))
    if (own)
      return {
        open: { panel: own.id },
        elementId: "items" in own ? `${own.id}-title` : own.id,
      }
  }
  for (const section of cv.sections) {
    if (section.id === field)
      return { open: { panel: field }, elementId: field }
    if ("items" in section && section.items.some((i) => i.id === itemId))
      return {
        open: { panel: section.id, item: itemId },
        elementId: field === itemId ? `${itemId}-first` : field,
      }
  }
  return { open: { panel: "person" }, elementId: "person-fullName" }
}

/**
 * Until the first section is written, the page shows the layout's finished
 * example, with whatever "About you" has so far in place of the example's.
 */
function useExample({ person, sections, design }: Cv) {
  const isUnwritten = !sections.some(sectionHasContent)
  return React.useMemo(() => {
    if (!isUnwritten) return
    const example = sampleCv(design.template)
    const own = Object.entries(person).filter(([, value]) => value.trim())
    return {
      ...example,
      person: { ...example.person, ...Object.fromEntries(own) },
      design,
    }
  }, [isUnwritten, person, design])
}

type Output = "idle" | "working" | "failed"

const loadWord = () => import("@/word/document")

async function makeFile(cv: Cv, type: "pdf" | "docx", isPublic: boolean) {
  const blob =
    type === "pdf"
      ? (await renderInWorker(cv)).blob
      : await (await loadWord()).renderWord(cv)
  return new File([blob], fileName(cv, type, isPublic), { type: blob.type })
}

/** `onTrouble` is called when the file failed or has words software can't read. */
function useOutput(cv: Cv, onTrouble: () => void) {
  const [output, setOutput] = React.useState<Output>("idle")
  // Fetched ahead of time so a Word file can still be made offline.
  React.useEffect(() => void loadWord().catch(() => {}), [])

  const make = async (
    type: "pdf" | "docx",
    use: (file: File) => Promise<void> | void,
    publicCv?: Cv
  ) => {
    const source = publicCv ?? cv
    setOutput("working")
    try {
      const file = await makeFile(source, type, publicCv !== undefined)
      await use(file)
      setOutput("idle")
      // The file is already made, so failing to check it changes nothing.
      if (type === "pdf")
        void readBack(source, file).then(
          ({ missing }) => missing.length && onTrouble(),
          () => {}
        )
    } catch (error) {
      // Closing the share sheet isn't a failure.
      const cancelled = error instanceof Error && error.name === "AbortError"
      setOutput(cancelled ? "idle" : "failed")
      if (!cancelled) onTrouble()
    }
  }
  return {
    output,
    download: (type: "pdf" | "docx", publicCv?: Cv) =>
      make(
        type,
        (file) => {
          saveFile(file)
          toast.success(
            `${type === "pdf" ? "PDF" : "Word file"} saved to your downloads`
          )
        },
        publicCv
      ),
    share: () => make("pdf", (file) => navigator.share({ files: [file] })),
  }
}

const canShareFiles = () =>
  typeof navigator.canShare === "function" &&
  navigator.canShare({
    files: [new File([""], "cv.pdf", { type: "application/pdf" })],
  })

const VIEWS = [
  { value: "content", label: "Write", Icon: PencilLineIcon },
  { value: "design", label: "Design", Icon: PaletteIcon },
  { value: "tips", label: "Tips", Icon: MessageSquareTextIcon },
  { value: "page", label: "Page", Icon: FileTextIcon },
] as const
type View = (typeof VIEWS)[number]["value"]

type Reader = "people" | "software"
const READERS: { value: Reader; label: string }[] = [
  { value: "people", label: "As people see it" },
  { value: "software", label: "As a computer reads it" },
]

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
  const [view, setView] = React.useState<View>("content")
  const [open, setOpen] = React.useState<Open>({ panel: "person" })
  const [shareable] = React.useState(canShareFiles)

  const isEmpty = !cvHasContent(cv)
  const example = useExample(cv)
  const shown = example ?? cv
  const { pdf, source, failed } = usePdf(
    shown,
    isWide || view === "design" || view === "page"
  )
  const reading = useReading(pdf, source)
  const fit = useFit(cv, example ? undefined : pdf, update)
  // On phones the Design view shows a strip of the page, with no room for more.
  const canSwitchReader = isWide || view !== "design"
  const [reader, setReader] = React.useState<Reader>("people")
  // Phones show notices on the page, so that's where they're taken.
  const { output, download, share } = useOutput(
    cv,
    () => !isWide && setView("page")
  )
  const [isMakingPublic, setIsMakingPublic] = React.useState(false)
  const cannotExport = isEmpty || output === "working"

  const all = useTips(
    cv,
    view === "content" ? (open.item ?? open.panel) : undefined
  )
  const tips = React.useMemo(
    () => ({
      tips: all.slice(0, MOST_AT_ONCE),
      dismiss: (tip: (typeof all)[number]) =>
        update(
          (current) => ({
            ...current,
            dismissed: [...current.dismissed, tipKey(tip)],
          }),
          "Tip hidden"
        ),
    }),
    [all, update]
  )
  const marked = new Set(example ? [] : tips.tips.map((tip) => tip.region))

  const goTo = (target: { open: Open; elementId: string }) => {
    // Phones only raise the keyboard if focus moves inside the tap itself.
    flushSync(() => {
      setView("content")
      setOpen(target.open)
    })
    const element = document.getElementById(target.elementId)
    element?.focus({ preventScroll: true })
    element?.scrollIntoView({ block: isWide ? "center" : "start" })
  }

  // What the panel beside the page shows. Phones give the page its own view.
  const panel = view === "page" ? "content" : view

  return (
    <TipsContext value={tips}>
      <div className="flex h-dvh flex-col overflow-hidden">
        <header className="z-20 shrink-0 border-b border-line bg-paper pt-[env(safe-area-inset-top)]">
          <div className="flex h-14 items-center gap-2 pr-3 pl-1.5 sm:pr-4 sm:pl-3">
            <Hint label="Your CVs">
              <Link
                to="/app"
                aria-label="Your CVs"
                className={buttonVariants({
                  variant: "ghost",
                  className: "gap-0.5 pr-2.5 pl-1.5",
                })}
              >
                <ChevronLeftIcon aria-hidden className="size-5" />
                <Mark className="max-[359px]:hidden" />
              </Link>
            </Hint>
            <div className="min-w-0 flex-1 leading-tight">
              <h1 className="truncate text-[15px] font-semibold tracking-[-0.01em]">
                {cv.person.fullName.trim() || "New CV"}
              </h1>
              <SaveStatus saving={saving} retry={retry} />
            </div>
            {shareable && (
              <Hint label="Share PDF">
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label="Share PDF"
                  focusableWhenDisabled
                  disabled={cannotExport}
                  onClick={share}
                >
                  <Share2Icon />
                </Button>
              </Hint>
            )}
            <Menu>
              <MenuTrigger
                disabled={cannotExport}
                render={<Button focusableWhenDisabled />}
              >
                <DownloadIcon aria-hidden />
                Download
              </MenuTrigger>
              <MenuContent align="end" className="w-72">
                <FileChoice
                  name="PDF"
                  about="To send. Looks exactly like your page."
                  Icon={FileTextIcon}
                  onClick={() => download("pdf")}
                />
                <FileChoice
                  name="Word"
                  about={`To edit. One column, in ${WORD_FONTS[cv.design.font]}.`}
                  Icon={FilePenLineIcon}
                  onClick={() => download("docx")}
                />
                <FileChoice
                  name="Public copy"
                  about="To post online, minus private details."
                  Icon={GlobeIcon}
                  onClick={() => setIsMakingPublic(true)}
                />
              </MenuContent>
            </Menu>
          </div>
        </header>

        <div className="flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-[minmax(400px,460px)_1fr]">
          <main
            // Each panel opens at its top.
            key={panel}
            className={cn(
              "relative min-h-0 flex-1 scroll-py-24 overflow-y-auto overscroll-contain bg-paper lg:border-r lg:border-line",
              "max-lg:pb-[calc(env(safe-area-inset-bottom)+100px)]"
            )}
            hidden={!isWide && view === "page"}
          >
            <div className="sticky top-0 z-10 bg-paper/90 px-4 pt-4 pb-3 backdrop-blur-md max-lg:hidden">
              <Segmented
                label="What to change"
                value={panel}
                onChange={setView}
                options={VIEWS.slice(0, 3).map(({ value, label, Icon }) => ({
                  value,
                  label: (
                    <>
                      <Icon aria-hidden className="size-4" />
                      {label}
                      {value === "tips" && <TipCount tips={tips.tips.length} />}
                    </>
                  ),
                }))}
              />
            </div>
            <div className="px-4 pt-4 pb-8 lg:pt-1">
              {view === "design" ? (
                <DesignPanel design={cv.design} update={update} fit={fit} />
              ) : view === "tips" ? (
                <TipsPanel
                  more={all.length - tips.tips.length}
                  isExample={example !== undefined}
                  onGo={goTo}
                >
                  <AdvertCheck
                    cv={cv}
                    isExample={example !== undefined}
                    update={update}
                  />
                </TipsPanel>
              ) : (
                <ContentPanel
                  cv={cv}
                  update={update}
                  open={open}
                  onOpen={setOpen}
                />
              )}
            </div>
          </main>

          <div
            className={cn(
              "relative min-h-0 overflow-y-auto overscroll-contain bg-canvas max-lg:order-first",
              view === "design"
                ? "max-lg:h-[42%] max-lg:shrink-0 max-lg:border-b max-lg:border-line"
                : "max-lg:flex-1 max-lg:pb-[calc(env(safe-area-inset-bottom)+92px)]"
            )}
            hidden={!isWide && (view === "content" || view === "tips")}
          >
            <div className="mx-auto w-full max-w-[860px] px-4 py-5 sm:px-10 sm:py-8">
              {canSwitchReader && (
                <Segmented
                  label="Show the page"
                  value={reader}
                  onChange={setReader}
                  options={READERS}
                  className="mx-auto mb-5 max-w-sm bg-ink/7"
                />
              )}
              <Notices
                failed={failed}
                outputFailed={output === "failed"}
                unprintable={pdf?.unprintable ?? []}
                missing={reader === "software" ? [] : (reading?.missing ?? [])}
              />
              {view !== "design" && reader === "people" && (
                <FitNotice fit={fit} />
              )}
              {example && (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm">
                  <p className="text-mist">
                    {isEmpty
                      ? "This is an example. Write your own and it goes."
                      : "The rest is an example. Only what you write is in your download."}
                  </p>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      const { person, sections } = example
                      update(
                        (current) => ({ ...current, person, sections }),
                        "Example copied into your CV"
                      )
                    }}
                  >
                    Edit this example
                  </Button>
                </div>
              )}
              {reader === "software" && canSwitchReader ? (
                <MachineView reading={reading} />
              ) : (
                <PageView
                  pdf={pdf}
                  cv={shown}
                  marked={marked}
                  onEdit={(field) => goTo(locate(cv, field, example))}
                />
              )}
            </div>
          </div>
        </div>

        <TabBar label="CV">
          {VIEWS.map(({ value, label, Icon }) => (
            <button
              key={value}
              type="button"
              aria-current={view === value ? "page" : undefined}
              onClick={() => setView(value)}
              className={tabClass}
            >
              <Icon aria-hidden />
              <span className="flex items-center gap-1">
                {label}
                {value === "tips" && <TipCount tips={tips.tips.length} />}
              </span>
            </button>
          ))}
        </TabBar>

        <PublicCopy
          cv={cv}
          open={isMakingPublic}
          onClose={() => setIsMakingPublic(false)}
          onDownload={(type, copy) => {
            setIsMakingPublic(false)
            void download(type, copy)
          }}
        />
        {undo && <UndoToast key={cv.updatedAt} undo={undo} update={update} />}
      </div>
    </TipsContext>
  )
}

function TipCount({ tips }: { tips: number }) {
  if (!tips) return null
  return (
    <span className="grid h-4 min-w-4 place-items-center rounded-full bg-coral px-1 text-[11px] leading-none font-semibold text-[#171717] tabular-nums">
      {tips}
    </span>
  )
}

function FileChoice({
  name,
  about,
  Icon,
  onClick,
}: {
  name: string
  about: string
  Icon: LucideIcon
  onClick: () => void
}) {
  return (
    <MenuItem onClick={onClick}>
      <Icon aria-hidden className="shrink-0" />
      <span className="py-2 leading-snug">
        <span className="block font-medium">{name}</span>
        <span className="block text-[13px] text-mist">{about}</span>
      </span>
    </MenuItem>
  )
}

const UNDO_SHOWN_FOR = 10_000

function UndoToast({
  undo,
  update,
}: {
  undo: { label: string; cv: Cv }
  update: UpdateCv
}) {
  const [shown, setShown] = React.useState(true)
  const button = React.useRef<HTMLButtonElement>(null)

  React.useEffect(() => {
    const timer = window.setInterval(() => {
      // Never taken away from under someone who is about to press it.
      if (!button.current?.matches(":focus-visible, :hover")) setShown(false)
    }, UNDO_SHOWN_FOR)
    return () => window.clearInterval(timer)
  }, [])

  if (!shown) return null
  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+92px)] z-40 mx-auto flex w-fit max-w-[min(24rem,calc(100vw-2rem))] rise items-center gap-3 rounded-full bg-ink py-1.5 pr-1.5 pl-5 text-sm text-paper shadow-float lg:bottom-6"
    >
      <span className="min-w-0 truncate">{undo.label}</span>
      <Button
        ref={button}
        // What was pressed is gone, and keyboard focus with it, so it lands here.
        autoFocus={/^(?:Removed|Fitted)/.test(undo.label)}
        size="sm"
        variant="ghost"
        className="bg-paper/15 text-paper hover:bg-paper/25"
        onClick={() => update(() => undo.cv)}
      >
        Undo
      </Button>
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
      <p role="alert" className="text-xs text-danger">
        Not saved. This browser is full, or won't let us save.{" "}
        <button type="button" onClick={retry} className="underline">
          Try again
        </button>
      </p>
    )
  return (
    <p className="truncate text-xs text-mist">
      {isShared()
        ? "Not being saved"
        : saving === "saving"
          ? "Saving"
          : "Saved on this device"}
    </p>
  )
}

function Notices({
  failed,
  outputFailed,
  unprintable,
  missing,
}: {
  failed: boolean
  outputFailed: boolean
  unprintable: string[]
  missing: string[]
}) {
  // Words with a character nothing can print are covered by that notice.
  const unread = missing.filter(
    (word) => !unprintable.some((character) => word.includes(character))
  )
  const notices = [
    failed &&
      "The page couldn't be redrawn. Your text is safe; it tries again on your next change.",
    outputFailed && "The file couldn't be made. Try again in a moment.",
    unprintable.length > 0 &&
      `No font here can print ${unprintable.slice(0, 8).join(" ")}, so ${unprintable.length === 1 ? "it is" : "they are"} left out of the PDF.`,
    unread.length > 0 &&
      `A computer can't read ${unread.slice(0, 5).join(", ")}${unread.length > 5 ? ` and ${unread.length - 5} more words` : ""} in this PDF. “As a computer reads it” shows what it gets.`,
  ].filter((notice) => typeof notice === "string")
  if (!notices.length) return null
  return (
    <div role="status" className="mb-4 flex flex-col gap-2">
      {notices.map((notice) => (
        <p
          key={notice}
          className="rounded-card border border-line bg-surface px-4 py-3 text-sm"
        >
          {notice}
        </p>
      ))}
    </div>
  )
}
