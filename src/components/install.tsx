import * as React from "react"
import {
  DialogClose,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog"
import { DownloadIcon, SmartphoneIcon } from "lucide-react"
import { Button, buttonVariants } from "@/components/ui/button"
import { Panel, aboutClass, titleClass } from "@/components/ui/panel"

/** Chrome and Edge offer this when the app can be installed. Others never do. */
type InstallEvent = Event & { prompt: () => Promise<unknown> }

let offer: InstallEvent | undefined
const listeners = new Set<() => void>()
const setOffer = (next: InstallEvent | undefined) => {
  offer = next
  for (const listener of listeners) listener()
}

// Listening from the start: the offer is made once, often before the app is drawn.
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault()
    setOffer(event as InstallEvent)
  })
  window.addEventListener("appinstalled", () => setOffer(undefined))
}

const isInstalled = () =>
  window.matchMedia("(display-mode: standalone)").matches

/** iPads say they are Macs, but no Mac has a touch screen. */
const isApple = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)

/** Keeps a copy of the app on this device, so it opens without internet. */
export function keepOffline() {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return
  const { connection } = navigator as { connection?: { saveData?: boolean } }
  // About 3 MB, which somebody saving data hasn't agreed to unless they install.
  if (connection?.saveData && !isInstalled()) return
  navigator.serviceWorker.register("/sw.js").catch(() => {
    // The app works the same without it, as long as there is internet.
  })
  // Asks the browser not to clear CVs when space runs low. Installed apps get a yes.
  if (isInstalled()) void navigator.storage.persist().catch(() => {})
}

export function InstallButton() {
  const canInstall = React.useSyncExternalStore(
    (notify) => {
      listeners.add(notify)
      return () => listeners.delete(notify)
    },
    () => offer !== undefined,
    () => false
  )
  const [isExplaining, setIsExplaining] = React.useState(false)
  if (isInstalled() || !(canInstall || isApple())) return null

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        className="text-mist"
        onClick={async () => {
          if (!offer) return setIsExplaining(true)
          await offer.prompt()
          // Each offer can be used once. The browser makes another if it was turned down.
          setOffer(undefined)
        }}
      >
        {isApple() ? (
          <SmartphoneIcon aria-hidden />
        ) : (
          <DownloadIcon aria-hidden />
        )}
        Install the app
      </Button>
      <Panel open={isExplaining} onClose={() => setIsExplaining(false)}>
        <DialogTitle className={titleClass}>
          Put it on your home screen
        </DialogTitle>
        <DialogDescription className={aboutClass}>
          It opens like any other app, works without internet, and keeps your
          CVs safer. Safari can delete what a website saved if you don't visit
          it for a week.
        </DialogDescription>
        <ol className="mt-4 list-decimal space-y-2 pl-5 leading-relaxed marker:text-mist">
          <li>
            If you have CVs here, press Back up first. The app starts empty.
          </li>
          <li>Press your browser's Share button.</li>
          <li>Choose Add to Home Screen.</li>
          <li>Open the app, press Restore and choose your backup.</li>
        </ol>
        <div className="mt-6 flex justify-end">
          <DialogClose className={buttonVariants()}>Got it</DialogClose>
        </div>
      </Panel>
    </>
  )
}
