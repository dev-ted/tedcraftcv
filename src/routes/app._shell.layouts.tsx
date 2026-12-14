import { Link, createFileRoute } from "@tanstack/react-router"
import { TemplateGallery } from "@/components/template-gallery"

export const Route = createFileRoute("/app/_shell/layouts")({
  head: () => ({ meta: [{ title: "CV layouts | tedcraftcv" }] }),
  component: Layouts,
})

function Layouts() {
  return (
    <>
      <h1 className="text-[32px] leading-tight font-semibold tracking-[-0.04em] sm:text-[40px]">
        Layouts
      </h1>
      <p className="mt-1 max-w-[56ch] text-mist sm:text-lg">
        Pick one to start a CV. You can switch later, and your words stay put.
        Have a CV already?{" "}
        <Link
          to="/app/import"
          className="text-ink underline underline-offset-4"
        >
          Bring it in
        </Link>
        .
      </p>
      <TemplateGallery className="mt-8 sm:mt-10" />
    </>
  )
}
