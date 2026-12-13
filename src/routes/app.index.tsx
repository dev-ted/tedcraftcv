import * as React from "react"
import { Link, createFileRoute, useRouter } from "@tanstack/react-router"
import { CopyIcon, EllipsisIcon, PlusIcon, Trash2Icon } from "lucide-react"
import { Wordmark } from "@/components/wordmark"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Hint } from "@/components/ui/hint"
import type { Cv } from "@/cv/model"
import { createCv, deleteCv, duplicateCv, listCvs } from "@/cv/store"

export const Route = createFileRoute("/app/")({
  loader: listCvs,
  // Always read the device again: the editor changes what is listed here.
  staleTime: 0,
  gcTime: 0,
  head: () => ({ meta: [{ title: "Your CVs | tedcraftcv" }] }),
  errorComponent: StorageBlocked,
  component: CvList,
})

function StorageBlocked() {
  return (
    <main className="grid min-h-svh place-items-center p-6 desk">
      <div className="max-w-md">
        <h1 className="text-2xl font-semibold tracking-tight">
          This browser won't let us save
        </h1>
        <p className="mt-3">
          Your CVs are kept in the browser's own storage, and it is blocked or
          full. Leave private browsing, or allow site data for this site, then
          reload.
        </p>
      </div>
    </main>
  )
}

const edited = new Intl.DateTimeFormat("en-ZA", { dateStyle: "medium" })
const displayName = (cv: Cv) => cv.person.fullName.trim() || "Untitled CV"

function CvList() {
  const cvs = Route.useLoaderData()
  const router = useRouter()
  const navigate = Route.useNavigate()
  const [deleting, setDeleting] = React.useState<Cv>()

  const create = async () => {
    const { id } = await createCv()
    await navigate({ to: "/app/$id", params: { id } })
  }

  return (
    <div className="min-h-svh pt-[env(safe-area-inset-top)] desk">
      <header className="mx-auto flex h-16 max-w-6xl items-center px-5 sm:px-8">
        <Link to="/" className="rounded-sm">
          <Wordmark />
        </Link>
      </header>
      <main className="mx-auto max-w-6xl px-5 pt-6 pb-[calc(env(safe-area-inset-bottom)+48px)] sm:px-8 sm:pt-10">
        <h1 className="text-[clamp(28px,5vw,40px)] leading-[1.1] font-semibold tracking-[-0.03em]">
          Your CVs
        </h1>
        <p className="mt-3 max-w-[60ch] text-(--on-desk-muted)">
          They are saved in this browser, on this device, and nowhere else.
          Clearing the browser's data deletes them.
        </p>

        <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 sm:gap-x-7 lg:grid-cols-4">
          <li>
            <button
              type="button"
              onClick={create}
              className="flex aspect-[210/297] w-full pressable flex-col items-center justify-center gap-3 border-2 border-dashed border-white/50 p-4 font-medium hover:border-white hover:bg-white/5"
            >
              <PlusIcon aria-hidden className="size-7" strokeWidth={1.75} />
              New CV
            </button>
          </li>
          {cvs.map((cv) => (
            <li key={cv.id}>
              <Link
                to="/app/$id"
                params={{ id: cv.id }}
                className="block aspect-[210/297] w-full pressable overflow-hidden bg-white p-[11%] text-[#171717] sheet"
              >
                <span className="line-clamp-4 text-[clamp(16px,2vw,21px)] leading-[1.15] font-semibold tracking-tight break-words">
                  {displayName(cv)}
                </span>
                <span className="mt-1.5 line-clamp-3 text-sm leading-snug break-words text-[#525252]">
                  {cv.person.headline}
                </span>
              </Link>
              <div className="mt-2 flex items-center justify-between gap-2 text-sm text-(--on-desk-muted)">
                <span>Edited {edited.format(cv.updatedAt)}</span>
                <DropdownMenu>
                  <Hint label="CV options">
                    <DropdownMenuTrigger
                      render={
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Options for ${displayName(cv)}`}
                          className="text-white hover:bg-white/15 hover:text-white aria-expanded:bg-white/15 aria-expanded:text-white"
                        />
                      }
                    >
                      <EllipsisIcon />
                    </DropdownMenuTrigger>
                  </Hint>
                  <DropdownMenuContent align="end" className="w-40">
                    <DropdownMenuItem
                      onClick={async () => {
                        await duplicateCv(cv)
                        await router.invalidate()
                      }}
                    >
                      <CopyIcon /> Duplicate
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => setDeleting(cv)}
                    >
                      <Trash2Icon /> Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </li>
          ))}
        </ul>
      </main>

      <AlertDialog
        open={deleting !== undefined}
        onOpenChange={(open) => !open && setDeleting(undefined)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this CV?</AlertDialogTitle>
            <AlertDialogDescription className="wrap-anywhere">
              “{deleting && displayName(deleting)}” is saved only on this
              device. Once it’s deleted, nobody can bring it back, including us.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={async () => {
                if (deleting) await deleteCv(deleting.id)
                setDeleting(undefined)
                await router.invalidate()
              }}
            >
              Delete CV
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
