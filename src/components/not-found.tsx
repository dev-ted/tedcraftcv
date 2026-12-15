import { Link, useRouterState } from "@tanstack/react-router"
import { Logo } from "@/components/logo"
import { buttonVariants } from "@/components/ui/button"

/** A missing page, fed out of the same press as the home page, with the address printed on it. */
export function NotFound() {
  const path = useRouterState({ select: (s) => s.location.pathname })
  return (
    <main className="relative isolate flex min-h-svh flex-col overflow-clip bg-canvas">
      <div className="mx-auto flex h-[72px] w-full max-w-[1440px] items-center px-4 pt-[env(safe-area-inset-top)] sm:px-8">
        <Link to="/" aria-label="tedcraftcv home" className="rounded-md">
          <Logo />
        </Link>
      </div>
      <div className="mx-auto flex max-w-[640px] flex-col items-center px-4 pt-[clamp(0.5rem,6svh,4rem)] text-center">
        <h1 className="font-display text-[clamp(40px,9vw,80px)] leading-[1.04] tracking-[-0.045em]">
          <span className="silver">This page didn't print</span>
        </h1>
        <p className="mt-4 text-balance text-mist sm:text-lg">
          The link may be old, or missing a letter.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-2">
          <Link to="/" className={buttonVariants({ size: "lg" })}>
            Back to the start
          </Link>
          <Link
            to="/app"
            className={buttonVariants({ size: "lg", variant: "secondary" })}
          >
            Your CVs
          </Link>
        </div>
      </div>
      <div className="feed mt-auto pt-[clamp(1.5rem,6svh,4rem)]">
        <div className="h-[max(var(--u)*2.6,170px)] overflow-clip">
          <div
            aria-hidden
            className="feed-page px-[8%] pt-[calc(var(--u)*0.4)] text-[#171717]"
          >
            <p className="font-display text-[calc(var(--u)*1.25)] leading-none tracking-[-0.04em]">
              404
            </p>
            <p className="mt-[calc(var(--u)*0.12)] truncate text-[calc(var(--u)*0.17)] text-[#737373]">
              Nothing at {path}
            </p>
            <div className="mt-[calc(var(--u)*0.25)] h-px bg-[#e5e5e5]" />
            <div className="mt-[calc(var(--u)*0.22)] grid gap-[calc(var(--u)*0.12)] *:h-[calc(var(--u)*0.08)] *:rounded-full *:bg-[#ececec]">
              <div className="w-[92%]" />
              <div className="w-[78%]" />
              <div className="w-[85%]" />
            </div>
          </div>
        </div>
        <div className="press" />
      </div>
    </main>
  )
}
