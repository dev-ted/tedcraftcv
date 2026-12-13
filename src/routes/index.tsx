import { Link, createFileRoute } from "@tanstack/react-router"
import { Wordmark } from "@/components/wordmark"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export const Route = createFileRoute("/")({ component: Home })

// The full landing page comes once there is more product to show.
function Home() {
  return (
    <div className="flex min-h-svh flex-col overflow-hidden px-5 desk sm:px-10">
      <header className="flex h-16 items-center">
        <Wordmark />
      </header>
      <main className="grid flex-1 gap-14 pt-[9svh] lg:grid-cols-[1.15fr_1fr] lg:gap-10">
        <div>
          <h1 className="max-w-[15ch] text-[clamp(38px,6vw,76px)] leading-[1.02] font-semibold tracking-[-0.04em]">
            Your CV knows a lot about you. We’d rather not.
          </h1>
          <p className="mt-6 max-w-[46ch] text-lg leading-relaxed text-(--on-desk-muted)">
            Write it here and download the PDF. It’s free, there’s no account,
            and what you type stays on your own phone or computer.
          </p>
          <Link
            to="/app"
            className={cn(
              buttonVariants({ size: "lg" }),
              "mt-8 h-12 bg-white px-6 text-base text-[#171717] hover:bg-white/90"
            )}
          >
            Write your CV
          </Link>
        </div>
        {/* The page you are about to fill, running off the edge of the desk. */}
        <div
          aria-hidden
          className="min-h-44 w-full max-w-[560px] justify-self-center bg-white px-[9%] pt-[9%] sheet lg:mt-2 lg:-mb-1"
        >
          <span className="block h-[clamp(30px,4vw,46px)] w-[3px] caret bg-[#171717]" />
        </div>
      </main>
    </div>
  )
}
