import * as React from "react"
import { Button } from "@/components/ui/button"
import type { Cv } from "@/cv/model"
import type { UpdateCv } from "@/cv/use-cv"
import { renderInWorker } from "@/pdf/client"
import { fitTo, isSpilling } from "@/pdf/fit"
import type { RenderedPdf } from "@/pdf/render"

const pagesText = (pages: number) => (pages === 1 ? "1 page" : `${pages} pages`)

/** Getting a CV that runs over onto one page fewer. */
export function useFit(cv: Cv, pdf: RenderedPdf | undefined, update: UpdateCv) {
  const [isWorking, setIsWorking] = React.useState(false)
  // Only true of the CV it was said about, so any change takes it away.
  const [problem, setProblem] = React.useState<{ cv: Cv; text: string }>()
  const pages = (pdf?.pages ?? 1) - 1

  const fit = async () => {
    setIsWorking(true)
    try {
      const result = await fitTo(cv, pages, renderInWorker)
      if ("design" in result) {
        const { size, spacing, margin } = result.design
        update(
          (current) => ({
            ...current,
            design: { ...current.design, size, spacing, margin },
          }),
          `Fitted to ${pagesText(pages)}`
        )
      } else {
        const { linesOver } = result
        setProblem({
          cv,
          text: `Even at its tightest it's about ${linesOver === 1 ? "1 line" : `${linesOver} lines`} too long for ${pagesText(pages)}. Cut what matters least, often the oldest jobs.`,
        })
      }
    } catch {
      setProblem({ cv, text: "That didn't work. Try again in a moment." })
    }
    setIsWorking(false)
  }

  return {
    fit,
    pages,
    isWorking,
    isSpilling: pdf !== undefined && isSpilling(pdf),
    problem: problem?.cv === cv ? problem.text : undefined,
  }
}

export type Fit = ReturnType<typeof useFit>

export function FitButton({ fit }: { fit: Fit }) {
  return (
    <Button
      variant="secondary"
      size="sm"
      focusableWhenDisabled
      disabled={fit.isWorking || fit.problem !== undefined}
      onClick={fit.fit}
    >
      Fit to {pagesText(fit.pages)}
    </Button>
  )
}

/** Shown above the page when its last page is nearly empty. */
export function FitNotice({ fit }: { fit: Fit }) {
  if (!fit.isSpilling) return null
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm">
      <p role="status" className="min-w-0 flex-1 basis-56 text-mist">
        {fit.problem ?? `Only a little of your CV is on page ${fit.pages + 1}.`}
      </p>
      <FitButton fit={fit} />
    </div>
  )
}
