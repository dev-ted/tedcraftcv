import * as React from "react"
import { Link, createFileRoute, useRouter } from "@tanstack/react-router"
import {
  CopyIcon,
  EllipsisIcon,
  FileUpIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react"
import { BackupButtons } from "@/components/backup"
import { PrivacyOptions } from "@/components/privacy"
import { FirstPage } from "@/components/first-page"
import { TemplateGallery } from "@/components/template-gallery"
import { Button, buttonVariants } from "@/components/ui/button"
import { toast } from "@/components/ui/toaster"
import { Confirm } from "@/components/ui/confirm"
import { Hint } from "@/components/ui/hint"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu"
import { cvHasContent } from "@/cv/model"
import type { Cv } from "@/cv/model"
import {
  deleteCv,
  duplicateCv,
  hasPasscode,
  isShared,
  listCvs,
} from "@/cv/store"

export const Route = createFileRoute("/app/_shell/")({
  loader: async () => ({
    cvs: await listCvs(),
    isPrivate: await hasPasscode(),
  }),
  // Always read the device again: the editor changes what is listed here.
  staleTime: 0,
  gcTime: 0,
  head: () => ({ meta: [{ title: "Your CVs | tedcraftcv" }] }),
  component: CvList,
})

const edited = new Intl.DateTimeFormat("en-ZA", { dateStyle: "medium" })
/** Long news, like where a backup went, stays up long enough to read. */
const tell = ({ text, failed }: { text: string; failed?: boolean }) =>
  (failed ? toast.error : toast.success)(text, {
    duration: text.length > 60 ? 10_000 : 5000,
  })

const displayName = (cv: Cv) => cv.person.fullName.trim() || "Untitled CV"

function CvList() {
  const { cvs, isPrivate } = Route.useLoaderData()
  const router = useRouter()
  const [deleting, setDeleting] = React.useState<Cv>()
  const [confirming, setConfirming] = React.useState(false)

  const bringIn = (
    <Link
      to="/app/import"
      className={buttonVariants({
        variant: cvs.length ? "secondary" : "primary",
      })}
    >
      <FileUpIcon aria-hidden />
      Bring in a CV
    </Link>
  )
  const backup = (
    <BackupButtons
      cvs={cvs.filter(cvHasContent)}
      onNews={(latest) => {
        tell(latest)
        void router.invalidate()
      }}
    />
  )
  const privacy = (
    <PrivacyOptions
      hasPasscode={isPrivate}
      onNews={(text) => {
        tell({ text })
        void router.invalidate()
      }}
    />
  )

  if (!cvs.length)
    return (
      <>
        <h1 className="text-[32px] leading-tight font-semibold tracking-[-0.04em] sm:text-[40px]">
          Pick a layout to start
        </h1>
        <p className="mt-1 max-w-[56ch] text-mist sm:text-lg">
          Each one is a finished example. Put your own words in its place, and
          change the layout whenever you like.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3">
          <div className="flex flex-wrap gap-2">
            {bringIn}
            {backup}
          </div>
          <p className="text-sm text-mist">
            Start from a PDF or Word CV you have, or from a backup you made
            here.
          </p>
        </div>
        {privacy}
        <TemplateGallery className="mt-8 sm:mt-10" />
      </>
    )

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <div>
          <h1 className="text-[32px] leading-tight font-semibold tracking-[-0.04em] sm:text-[40px]">
            Your CVs
          </h1>
          <p className="mt-1 max-w-[56ch] text-mist sm:text-lg">
            {isShared()
              ? "Nothing here is saved. Download what you need before you finish."
              : "They're only here, in this browser. Clear it and they're gone, so keep a backup."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {bringIn}
          {backup}
        </div>
      </div>
      {privacy}

      <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:mt-10 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
        <li className="flex flex-col">
          <Link
            to="/app/layouts"
            className="group flex aspect-[8/11] pressable flex-col items-center justify-center gap-3 rounded-[18px] border-2 border-dashed border-line font-medium transition-colors hover:border-teal hover:bg-teal/5"
          >
            <span className="grid size-11 place-items-center rounded-full bg-ink text-paper">
              <PlusIcon aria-hidden className="size-5" />
            </span>
            New CV
          </Link>
        </li>
        {cvs.map((cv) => (
          <li key={cv.id} className="min-w-0">
            <Link
              to="/app/$id"
              params={{ id: cv.id }}
              aria-label={`Open ${displayName(cv)}`}
              className="group block pressable rounded-[18px] bg-canvas p-[9%]"
            >
              <span className="relative block aspect-[210/297] overflow-hidden rounded-[3px] sheet transition-transform duration-300 ease-out group-hover:-translate-y-1">
                <FirstPage cv={cv} />
              </span>
            </Link>
            <div className="mt-3 flex items-start gap-1">
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold tracking-[-0.01em]">
                  {displayName(cv)}
                </p>
                <p className="truncate text-sm text-mist">
                  {cv.person.headline.trim() ||
                    `Edited ${edited.format(cv.updatedAt)}`}
                </p>
              </div>
              <Menu>
                <Hint label="Options">
                  <MenuTrigger
                    render={
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Options for ${displayName(cv)}`}
                        className="-mt-1 -mr-2 text-mist"
                      />
                    }
                  >
                    <EllipsisIcon />
                  </MenuTrigger>
                </Hint>
                <MenuContent align="end">
                  <MenuItem
                    onClick={async () => {
                      await duplicateCv(cv)
                      await router.invalidate()
                      toast.success(`Copy made of ${displayName(cv)}`)
                    }}
                  >
                    <CopyIcon /> Duplicate
                  </MenuItem>
                  <MenuItem
                    danger
                    onClick={() => {
                      setDeleting(cv)
                      setConfirming(true)
                    }}
                  >
                    <Trash2Icon /> Delete
                  </MenuItem>
                </MenuContent>
              </Menu>
            </div>
          </li>
        ))}
      </ul>

      <Confirm
        open={confirming}
        title="Delete this CV?"
        action="Delete CV"
        cancel="Keep it"
        onClose={() => setConfirming(false)}
        onConfirm={async () => {
          if (deleting) await deleteCv(deleting.id)
          setConfirming(false)
          await router.invalidate()
          if (deleting) toast.success(`${displayName(deleting)} deleted`)
        }}
      >
        “{deleting && displayName(deleting)}” is only on this device. Once it's
        deleted, only a backup you made can bring it back.
      </Confirm>
    </>
  )
}
