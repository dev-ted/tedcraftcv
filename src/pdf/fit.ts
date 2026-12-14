import { SPACING } from "@/cv/design"
import type { Design } from "@/cv/design"
import type { Cv } from "@/cv/model"
import { theme } from "@/cv/theme"
import type { RenderedPdf } from "./render"

/** Smaller than this is hard going on paper. People can still choose it themselves. */
const SMALLEST_TEXT = 9

/**
 * Ever tighter versions of a design, each a small step from the last. Space
 * goes before text size, because nobody misses a little space.
 */
export function tighter(start: Design): Design[] {
  const designs: Design[] = []
  let design = start
  const step = (change: Partial<Design>) =>
    designs.push((design = { ...design, ...change }))
  const spacingTo = (least: number) => {
    while (design.spacing > least)
      step({
        spacing: Math.max(
          least,
          Math.round((design.spacing - SPACING.step) * 100) / 100
        ),
      })
  }
  const sizeTo = (least: number) => {
    while (design.size > least)
      step({ size: Math.max(least, design.size - 0.5) })
  }

  spacingTo(1)
  if (design.margin === "wide") step({ margin: "normal" })
  sizeTo(10)
  if (design.margin === "normal") step({ margin: "narrow" })
  spacingTo(0.85)
  sizeTo(SMALLEST_TEXT)
  spacingTo(SPACING.min)
  return designs
}

const PAPER_HEIGHT = { A4: 841.89, LETTER: 792 }

/** How far down the last page the CV goes, from 0 to 1. */
const bottomOf = ({ pages, regions }: RenderedPdf) =>
  Math.max(
    0,
    ...regions
      .filter(({ page }) => page === pages - 1)
      .map(({ y, height }) => y + height)
  )

/** Roughly how many lines of body text don't fit on `pages`. */
function linesOver(pdf: RenderedPdf, design: Design, pages: number) {
  const { margin, em, lineHeight } = theme(design)
  const height = PAPER_HEIGHT[design.paper]
  const lastPage = bottomOf(pdf) * height - margin
  const fullPages = (pdf.pages - pages - 1) * (height - 2 * margin)
  return Math.max(1, Math.ceil((lastPage + fullPages) / em(lineHeight)))
}

/**
 * The gentlest of those that gets a CV onto `pages`. If none does, about how
 * many lines too long it still is at the tightest.
 */
export async function fitTo(
  cv: Cv,
  pages: number,
  render: (cv: Cv) => Promise<RenderedPdf>
): Promise<{ design: Design } | { linesOver: number }> {
  const designs = [cv.design, ...tighter(cv.design)]
  const draw = (design: Design) => render({ ...cv, design })

  let best = designs[designs.length - 1]
  const tightest = await draw(best)
  if (tightest.pages > pages)
    return { linesOver: linesOver(tightest, best, pages) }
  let from = 0
  let to = designs.length - 1
  while (from < to) {
    const middle = Math.floor((from + to) / 2)
    if ((await draw(designs[middle])).pages <= pages) {
      best = designs[middle]
      to = middle
    } else from = middle + 1
  }
  return { design: best }
}

/** Whether the last page holds so little that it looks like a mistake. */
export const isSpilling = (pdf: RenderedPdf) =>
  pdf.pages > 1 && bottomOf(pdf) < 0.35
