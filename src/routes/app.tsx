import { Outlet, createFileRoute } from "@tanstack/react-router"

// CVs exist only in this browser, so there is nothing for the server to render.
export const Route = createFileRoute("/app")({
  ssr: false,
  component: Outlet,
})
