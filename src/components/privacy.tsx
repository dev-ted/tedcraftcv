import * as React from "react"
import { Link, useRouter } from "@tanstack/react-router"
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog"
import { LockKeyholeIcon, MonitorIcon } from "lucide-react"
import { Mark } from "@/components/logo"
import { Button, buttonVariants } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Confirm } from "@/components/ui/confirm"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu"
import {
  changePasscode,
  clearShared,
  eraseEverything,
  finishShared,
  hasUnsavedCvs,
  isShared,
  isUnlocked,
  lockNow,
  relock,
  startShared,
  unlock,
} from "@/cv/store"
import { isStrongEnough } from "@/cv/vault"

const MINUTE = 60_000
const IDLE_AFTER = 15 * MINUTE
const CLEARED_AFTER = IDLE_AFTER + MINUTE

/**
 * For somebody who walks away: locks CVs behind their passcode again, or on a
 * shared computer asks, then clears them. Also keeps the browser from bringing
 * a finished page back.
 */
export function IdleGuard() {
  const [isAsking, setIsAsking] = React.useState(false)

  React.useEffect(() => {
    let usedAt = Date.now()
    const check = () => {
      const idle = Date.now() - usedAt
      setIsAsking(isShared() && idle >= IDLE_AFTER)
      if (isShared() && idle >= CLEARED_AFTER) clearShared()
      if (isUnlocked() && idle >= IDLE_AFTER) void relock()
    }
    const onUse = () => {
      // A press that comes after the time is up is the next person's.
      check()
      usedAt = Date.now()
      setIsAsking(false)
    }
    const onHide = () => {
      if (isShared() || isUnlocked())
        document.documentElement.style.visibility = "hidden"
    }
    const onShow = ({ persisted }: PageTransitionEvent) => {
      if (persisted && (isShared() || isUnlocked())) window.location.reload()
    }
    const onLeave = (event: BeforeUnloadEvent) => {
      if (hasUnsavedCvs()) event.preventDefault()
    }

    const uses = ["pointerdown", "keydown", "wheel"] as const
    for (const use of uses)
      window.addEventListener(use, onUse, { capture: true, passive: true })
    document.addEventListener("visibilitychange", check)
    window.addEventListener("pagehide", onHide)
    window.addEventListener("pageshow", onShow)
    if (isShared()) window.addEventListener("beforeunload", onLeave)
    const timer = window.setInterval(check, 5000)
    return () => {
      for (const use of uses)
        window.removeEventListener(use, onUse, { capture: true })
      document.removeEventListener("visibilitychange", check)
      window.removeEventListener("pagehide", onHide)
      window.removeEventListener("pageshow", onShow)
      window.removeEventListener("beforeunload", onLeave)
      window.clearInterval(timer)
    }
  }, [])

  return (
    <Panel open={isAsking} onClose={() => setIsAsking(false)}>
      <DialogTitle className={titleClass}>Are you still there?</DialogTitle>
      <DialogDescription className={aboutClass}>
        Nobody has touched this page for a while. In a minute your CV will be
        cleared from this computer.
      </DialogDescription>
      <div className="mt-6 flex justify-end">
        <DialogClose className={buttonVariants()}>Keep going</DialogClose>
      </div>
    </Panel>
  )
}

const titleClass = "text-lg font-semibold tracking-[-0.02em]"
const aboutClass = "mt-2 leading-relaxed text-mist"

function Panel({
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

/** Shown on every page of the app while nothing is being saved. */
export function SharedBar() {
  const [isFinishing, setIsFinishing] = React.useState(false)
  if (!isShared()) return null
  return (
    <div className="border-b border-line bg-subtle">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2 text-sm sm:px-6">
        <p>
          <span className="font-medium">Nothing is being saved.</span>{" "}
          <span className="text-mist">
            It's cleared when you finish, close this tab, or leave it for 15
            minutes.
          </span>
        </p>
        <Button
          size="sm"
          onClick={() =>
            hasUnsavedCvs() ? setIsFinishing(true) : finishShared()
          }
        >
          Finish
        </Button>
      </div>
      <Confirm
        open={isFinishing}
        title="Finish and clear everything?"
        action="Clear everything"
        cancel="Not yet"
        onClose={() => setIsFinishing(false)}
        onConfirm={finishShared}
      >
        What you wrote here will be gone for good, so download it first. Files
        you've downloaded stay on this computer: send them to yourself, then
        delete them and empty the bin.
      </Confirm>
    </div>
  )
}

type Change = "set" | "change" | "remove"

/** Who else can open what is written here, and what to do about it. */
export function PrivacyOptions({
  hasPasscode,
  onNews,
}: {
  hasPasscode: boolean
  onNews: (text: string) => void
}) {
  const [change, setChange] = React.useState<Change>("set")
  const [isChanging, setIsChanging] = React.useState(false)
  if (isShared()) return null
  const start = (next: Change) => {
    setChange(next)
    setIsChanging(true)
  }
  const quiet = {
    variant: "ghost",
    size: "sm",
    className: "text-mist",
  } as const

  return (
    <div className="mt-3 -ml-3 flex flex-wrap">
      {hasPasscode ? (
        <>
          <Button {...quiet} onClick={lockNow}>
            <LockKeyholeIcon aria-hidden />
            Lock now
          </Button>
          <Menu>
            <MenuTrigger render={<Button {...quiet} />}>Passcode</MenuTrigger>
            <MenuContent align="start">
              <MenuItem onClick={() => start("change")}>Change it</MenuItem>
              <MenuItem onClick={() => start("remove")}>Turn it off</MenuItem>
            </MenuContent>
          </Menu>
        </>
      ) : (
        <>
          <Button {...quiet} onClick={() => start("set")}>
            <LockKeyholeIcon aria-hidden />
            Set a passcode
          </Button>
          <Button {...quiet} onClick={startShared}>
            <MonitorIcon aria-hidden />
            This is a shared computer
          </Button>
        </>
      )}
      <Panel open={isChanging} onClose={() => setIsChanging(false)}>
        <PasscodeForm
          change={change}
          onDone={(text) => {
            setIsChanging(false)
            onNews(text)
          }}
        />
      </Panel>
    </div>
  )
}

const WORDS: Record<
  Change,
  { title: string; about: string; action: string; done: string }
> = {
  set: {
    title: "Set a passcode",
    about:
      "Your CVs are scrambled on this device and only the passcode opens them. If you forget it, nobody can get them back, and that includes us. Keep a backup somewhere private.",
    action: "Set passcode",
    done: "Passcode set. You'll be asked for it each time you open this page, and after 15 minutes away.",
  },
  change: {
    title: "Change your passcode",
    about: "The old one stops working straight away.",
    action: "Change passcode",
    done: "Passcode changed.",
  },
  remove: {
    title: "Turn off your passcode?",
    about: "Anyone who uses this browser will be able to open your CVs.",
    action: "Turn off",
    done: "Passcode turned off.",
  },
}

function PasscodeForm({
  change,
  onDone,
}: {
  change: Change
  onDone: (text: string) => void
}) {
  const { title, about, action, done } = WORDS[change]
  const [current, setCurrent] = React.useState("")
  const [next, setNext] = React.useState("")
  const [again, setAgain] = React.useState("")
  const [isShown, setIsShown] = React.useState(false)
  const [isWorking, setIsWorking] = React.useState(false)
  const [problem, setProblem] = React.useState<string>()
  const showId = React.useId()
  const type = isShown ? "text" : "password"

  const submit = async () => {
    if (change !== "remove") {
      if (!isStrongEnough(next))
        return setProblem(
          "That's too easy to guess. Use at least 8 letters and numbers, or 12 numbers. A few words together work well."
        )
      if (next !== again) return setProblem("The two new passcodes differ.")
    }
    setIsWorking(true)
    setProblem(undefined)
    try {
      const isRight = await changePasscode(
        change === "remove" ? undefined : next,
        current
      )
      if (isRight) onDone(done)
      else setProblem("That isn't your current passcode.")
    } catch {
      setProblem("That didn't work, and nothing was changed. Try again.")
    }
    setIsWorking(false)
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        if (!isWorking) void submit()
      }}
    >
      <DialogTitle className={titleClass}>{title}</DialogTitle>
      <DialogDescription className={aboutClass}>{about}</DialogDescription>
      <div className="mt-5 flex flex-col gap-4">
        {change !== "set" && (
          <Passcode
            label="Current passcode"
            type={type}
            value={current}
            onChange={setCurrent}
          />
        )}
        {change !== "remove" && (
          <>
            <Passcode
              label="New passcode"
              type={type}
              value={next}
              onChange={setNext}
              isNew
            />
            <Passcode
              label="New passcode again"
              type={type}
              value={again}
              onChange={setAgain}
              isNew
            />
          </>
        )}
        <div className="flex items-center gap-2.5 text-sm">
          <Checkbox
            id={showId}
            checked={isShown}
            onCheckedChange={(checked) => setIsShown(checked === true)}
          />
          <label htmlFor={showId} className="cursor-pointer">
            Show what I type
          </label>
        </div>
        {change !== "remove" && (
          <p className="text-sm text-mist">
            If your browser offers to remember it, say no. Otherwise anyone
            using this browser can unlock your CVs.
          </p>
        )}
      </div>
      <p role="alert" className="mt-4 text-sm text-danger empty:hidden">
        {problem}
      </p>
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <DialogClose className={buttonVariants({ variant: "secondary" })}>
          Cancel
        </DialogClose>
        <Button type="submit" focusableWhenDisabled disabled={isWorking}>
          {action}
        </Button>
      </div>
    </form>
  )
}

function Passcode({
  label,
  type,
  value,
  onChange,
  isNew,
  ...input
}: {
  label: string
  value: string
  onChange: (value: string) => void
  isNew?: boolean
} & Omit<React.ComponentProps<"input">, "value" | "onChange">) {
  const id = React.useId()
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        type={type}
        className="field"
        autoComplete={isNew ? "new-password" : "current-password"}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        required
        value={value}
        onChange={(event) => onChange(event.target.value)}
        {...input}
      />
    </div>
  )
}

/** Stands in for the whole app until the passcode is given. */
export function LockScreen() {
  const router = useRouter()
  const [passcode, setPasscode] = React.useState("")
  const [isWorking, setIsWorking] = React.useState(false)
  const [problem, setProblem] = React.useState<string>()
  const [isErasing, setIsErasing] = React.useState(false)

  return (
    <main className="grid min-h-svh place-items-center bg-paper p-6">
      <div className="w-full max-w-sm">
        <Link to="/" aria-label="tedcraftcv home" className="inline-block">
          <Mark className="size-14" />
        </Link>
        <h1 className="mt-6 text-2xl font-semibold tracking-[-0.03em]">
          Your CVs are locked
        </h1>
        <form
          className="mt-5"
          onSubmit={async (event) => {
            event.preventDefault()
            if (isWorking) return
            setIsWorking(true)
            setProblem(undefined)
            try {
              if (await unlock(passcode)) return await router.invalidate()
              setProblem("That isn't the passcode. Try again.")
            } catch {
              setProblem("That didn't work. Reload the page and try again.")
            }
            setIsWorking(false)
          }}
        >
          <Passcode
            label="Passcode"
            type="password"
            value={passcode}
            onChange={setPasscode}
            autoFocus
          />
          <p role="alert" className="mt-3 text-sm text-danger empty:hidden">
            {problem}
          </p>
          <Button
            type="submit"
            size="lg"
            className="mt-4 w-full"
            focusableWhenDisabled
            disabled={isWorking}
          >
            Unlock
          </Button>
        </form>
        <p className="mt-6 text-sm leading-relaxed text-mist">
          Forgotten it? Nobody can open these CVs without it. You can{" "}
          <button
            type="button"
            className="text-ink underline underline-offset-2"
            onClick={() => setIsErasing(true)}
          >
            delete them and start again
          </button>
          , then bring them back if you made a backup.
        </p>
      </div>
      <Confirm
        open={isErasing}
        title="Delete every CV here?"
        action="Delete them all"
        cancel="Keep them"
        onClose={() => setIsErasing(false)}
        onConfirm={async () => {
          try {
            await eraseEverything()
            await router.invalidate()
          } catch {
            setIsErasing(false)
            setProblem(
              "They couldn't be deleted. Reload the page and try again."
            )
          }
        }}
      >
        All the CVs saved in this browser will be deleted, and the passcode with
        them. Only a backup you made can bring them back.
      </Confirm>
    </main>
  )
}
