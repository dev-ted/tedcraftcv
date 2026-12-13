import {
  HeadContent,
  Link,
  Scripts,
  createRootRoute,
} from "@tanstack/react-router"
import appCss from "../styles.css?url"

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1, viewport-fit=cover",
      },
      { title: "tedcraftcv | A free CV builder that stays on your device" },
      {
        name: "description",
        content:
          "Write your CV and download it as a PDF. Free, no account, and what you type never leaves your phone or computer.",
      },
      { name: "theme-color", content: "#0f766e" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
    ],
  }),
  notFoundComponent: () => (
    <main className="grid min-h-svh place-items-center p-6 desk">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          There's no page here
        </h1>
        <Link to="/app" className="mt-4 block underline underline-offset-4">
          Go to your CVs
        </Link>
      </div>
    </main>
  ),
  shellComponent: RootDocument,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-ZA">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  )
}
