import { contrast, mix, readable } from "./design"
import type { Design } from "./design"

export const INK = "#171717"
export const MUTED = "#525252"
const MARGINS = { narrow: 34, normal: 48, wide: 64 }

/** The same hue, darkened only until a shape still shows on white. */
function visible(hex: string) {
  let colour = hex
  while (contrast(colour, "#ffffff") < 3) colour = mix(colour, "#000000", 0.1)
  return colour
}

/** Turns design choices into the measurements and colours every part shares. */
export function theme(design: Design) {
  const { size, spacing } = design
  const onAccent =
    contrast(design.accent, "#ffffff") >= 4.5 ? "#ffffff" : "#171717"
  return {
    design: {
      ...design,
      // Two columns on the left would leave no room for the words.
      dates:
        design.headings === "side" && design.dates === "left"
          ? ("under" as const)
          : design.dates,
    },
    accent: readable(design.accent),
    onAccent,
    /** A shape, dark enough to see on white, including a pale accent. */
    mark: visible(design.accent),
    tint: mix(design.accent, "#ffffff", 0.9),
    margin: MARGINS[design.margin],
    lineHeight: 1.22 + 0.16 * spacing,
    /** A gap that grows with both the text and the spacing choice. */
    gap: (ems: number) => ems * size * spacing,
    em: (ems: number) => ems * size,
  }
}
