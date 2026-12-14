import {
  HeadContent,
  Link,
  Scripts,
  createRootRoute,
} from "@tanstack/react-router"
import { Mark } from "@/components/logo"
import { IdleGuard } from "@/components/privacy"
import { themeScript } from "@/components/theme-toggle"
import { buttonVariants } from "@/components/ui/button"
import appCss from "../styles.css?url"

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1, viewport-fit=cover",
      },
      { title: "Free CV builder, no account, no upload | tedcraftcv" },
      {
        name: "description",
        content:
          "Pick a layout, write your CV and download the PDF. Free, with no account, and what you write never leaves your phone or computer.",
      },
      { property: "og:site_name", content: "tedcraftcv" },
      { property: "og:title", content: "Your working life, on one good page" },
      {
        property: "og:description",
        content:
          "A free CV builder with no account. What you write never leaves your device.",
      },
      { name: "apple-mobile-web-app-title", content: "tedcraftcv" },
      { name: "format-detection", content: "telephone=no" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      { rel: "manifest", href: "/manifest.json" },
    ],
    scripts: [{ children: themeScript }],
  }),
  notFoundComponent: () => (
    <main className="grid min-h-svh place-items-center p-6 text-center">
      <div className="flex flex-col items-center">
        <Mark className="size-14" />
        <h1 className="mt-6 text-2xl font-semibold tracking-[-0.03em]">
          There's no page here
        </h1>
        <p className="mt-2 text-mist">
          The link may be old, or missing a letter.
        </p>
        <Link to="/app" className={buttonVariants({ className: "mt-6" })}>
          Go to your CVs
        </Link>
      </div>
    </main>
  ),
  shellComponent: RootDocument,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-ZA" suppressHydrationWarning>
      <head>
        <HeadContent />
        {/* Written here, not in head(): the router keeps one meta per name. */}
        <meta
          name="theme-color"
          content="#ffffff"
          media="(prefers-color-scheme: light)"
        />
        <meta
          name="theme-color"
          content="#0a0a0a"
          media="(prefers-color-scheme: dark)"
        />
      </head>
      <body>
        {children}
        <IdleGuard />
        <Scripts />
      </body>
    </html>
  )
}
