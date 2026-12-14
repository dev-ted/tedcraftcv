import { Link, Outlet, createFileRoute } from "@tanstack/react-router"
import { FilesIcon, LayoutTemplateIcon, ShieldCheckIcon } from "lucide-react"
import { Logo } from "@/components/logo"
import { SharedBar } from "@/components/privacy"
import { TabBar, tabClass } from "@/components/tab-bar"
import { ThemeToggle } from "@/components/theme-toggle"

export const Route = createFileRoute("/app/_shell")({
  component: Shell,
})

const NAV = [
  { to: "/app", label: "Your CVs", Icon: FilesIcon },
  { to: "/app/layouts", label: "Layouts", Icon: LayoutTemplateIcon },
] as const

function Shell() {
  return (
    <div className="min-h-svh bg-paper">
      <header className="sticky top-0 z-30 border-b border-line bg-paper/85 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-4 sm:px-6">
          <Link to="/" aria-label="tedcraftcv home" className="rounded-md">
            <Logo />
          </Link>
          <nav aria-label="App" className="-mb-px flex h-full max-lg:hidden">
            {NAV.map(({ to, label }) => (
              <Link
                key={to}
                to={to}
                activeOptions={{ exact: true }}
                className="flex h-full items-center border-b-2 border-transparent px-3 text-sm text-mist transition-colors hover:text-ink data-[status=active]:border-teal data-[status=active]:font-medium data-[status=active]:text-ink"
              >
                {label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <span className="flex items-center gap-1.5 text-xs text-mist max-md:hidden">
              <ShieldCheckIcon
                className="size-4 text-teal-ink"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              CVs never leave this device
            </span>
            <ThemeToggle />
          </div>
        </div>
      </header>
      <SharedBar />
      <main className="mx-auto max-w-6xl px-4 py-8 max-lg:pb-[calc(env(safe-area-inset-bottom)+112px)] sm:px-6 sm:py-12">
        <Outlet />
      </main>
      <TabBar label="App">
        {NAV.map(({ to, label, Icon }) => (
          <Link
            key={to}
            to={to}
            activeOptions={{ exact: true }}
            className={tabClass}
          >
            <Icon aria-hidden />
            {label}
          </Link>
        ))}
      </TabBar>
    </div>
  )
}
