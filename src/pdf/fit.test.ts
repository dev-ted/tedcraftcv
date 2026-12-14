import { expect, test } from "vitest"
import { TEMPLATE_IDS } from "@/cv/design"
import { sampleCv } from "@/cv/samples"
import type { Cv } from "@/cv/model"
import { fitTo, isSpilling, tighter } from "./fit"
import { renderPdf } from "./render"

const render = (cv: Cv) => renderPdf(cv, (url) => `.${url}`)

/** An example with `lines` more under its first job. */
function longer(cv: Cv, lines: number): Cv {
  const line = "\nChecked the stock every morning and ordered what was low"
  return {
    ...cv,
    sections: cv.sections.map((section) =>
      section.kind === "entries" && section.topic === "work"
        ? {
            ...section,
            items: section.items.map((item, i) =>
              i ? item : { ...item, details: item.details + line.repeat(lines) }
            ),
          }
        : section
    ),
  }
}

/** The fewest extra lines that start another page. */
async function spilled(cv: Cv) {
  for (let lines = 1; ; lines++) {
    const long = longer(cv, lines)
    const pdf = await render(long)
    if (pdf.pages === 2) return { long, pdf }
  }
}

test.each(TEMPLATE_IDS)(
  "a few lines too many are brought back in %s",
  async (id) => {
    const { long, pdf } = await spilled(sampleCv(id))
    expect(isSpilling(pdf)).toBe(true)
    const fitted = await fitTo(long, 1, render)
    if (!("design" in fitted)) throw new Error("expected a design")
    expect((await render({ ...long, design: fitted.design })).pages).toBe(1)
    // Only what is needed: a small overflow never costs readable text.
    expect(fitted.design.size).toBeGreaterThanOrEqual(
      Math.min(long.design.size, 10)
    )
    const { size, spacing, margin, ...look } = fitted.design
    expect(long.design).toMatchObject(look)
  },
  30_000
)

test("a CV that can't fit says how far off it is, after one look", async () => {
  let looks = 0
  const over = async (lines: number) => {
    const result = await fitTo(longer(sampleCv("ledger"), lines), 1, (next) => {
      looks++
      return render(next)
    })
    return "linesOver" in result ? result.linesOver : 0
  }
  const [some, more, pages] = [await over(60), await over(70), await over(160)]
  expect(looks).toBe(3)
  // Ten lines longer is about ten lines further off, over page ends too.
  expect(some).toBeGreaterThan(0)
  expect(more - some).toBeGreaterThanOrEqual(9)
  expect(more - some).toBeLessThanOrEqual(13)
  expect(pages - more).toBeGreaterThanOrEqual(85)
  expect(pages - more).toBeLessThanOrEqual(115)
})

test("a CV that already fits keeps its design", async () => {
  const cv = sampleCv("ledger")
  expect(await fitTo(cv, 1, render)).toEqual({ design: cv.design })
})

test("a full last page isn't called a mistake", async () => {
  expect(isSpilling(await render(longer(sampleCv("ledger"), 45)))).toBe(false)
  expect(isSpilling(await render(sampleCv("ledger")))).toBe(false)
})

test("each step is tighter, and none goes past the limits", () => {
  for (const id of TEMPLATE_IDS) {
    const { design } = sampleCv(id)
    const steps = tighter(design)
    expect(steps.length).toBeGreaterThan(5)
    let last = design
    for (const step of steps) {
      expect(step.size).toBeLessThanOrEqual(last.size)
      expect(step.spacing).toBeLessThanOrEqual(last.spacing)
      expect(step).not.toEqual(last)
      last = step
    }
    expect(last).toMatchObject({ size: 9, spacing: 0.7, margin: "narrow" })
  }
  // Text somebody already made smaller stays as they chose.
  const small = { ...sampleCv("ledger").design, size: 8.5 }
  expect(tighter(small).every(({ size }) => size === 8.5)).toBe(true)
})
