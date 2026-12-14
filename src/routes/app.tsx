import * as React from "react"
import { Outlet, createFileRoute } from "@tanstack/react-router"
import { Mark } from "@/components/logo"
import { keepOffline } from "@/components/install"
import { LockScreen } from "@/components/privacy"
import { Button } from "@/components/ui/button"
import { isLocked, startShared } from "@/cv/store"

// CVs exist only in this browser, so there is nothing for the server to render.
export const Route = createFileRoute("/app")({
  ssr: false,
  beforeLoad: async () => ({ isLocked: await isLocked() }),
  component: App,
  errorComponent: StorageBlocked,
})

/** While locked no other page is drawn, and the store has no key to read for one. */
function App() {
  React.useEffect(keepOffline, [])
  return Route.useRouteContext().isLocked ? <LockScreen /> : <Outlet />
}

function StorageBlocked() {
  return (
    <main className="grid min-h-svh place-items-center p-6 text-center">
      <div className="flex max-w-md flex-col items-center">
        <Mark className="size-14" />
        <h1 className="mt-6 text-2xl font-semibold tracking-[-0.03em]">
          This browser won't let us save
        </h1>
        <p className="mt-2 text-mist">
          Your CVs are kept here in your browser, but it's full or won't allow
          it. If this is a private window, open this page in a normal one and
          try again.
        </p>
        <Button className="mt-6" variant="secondary" onClick={startShared}>
          Write without saving
        </Button>
      </div>
    </main>
  )
}
