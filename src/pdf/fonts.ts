import { Font } from "@react-pdf/renderer"
import type { FontId } from "@/cv/design"

// Chosen by testing which fonts survive strict text extractors with their words intact.
const files = import.meta.glob<string>(
  "/node_modules/@fontsource/{carlito,charis-sil,fira-sans,inter,lexend,noto-sans}/files/*-{latin,latin-ext,vietnamese,greek,cyrillic}-{400,700}-normal.woff",
  { eager: true, query: "?url", import: "default" }
)

const SUBSETS = {
  latin: undefined,
  "latin-ext": undefined,
  // Also holds the dotted letters of Yoruba and Igbo names.
  vietnamese: undefined,
  greek: /\p{Script=Greek}/u,
  cyrillic: /\p{Script=Cyrillic}/u,
}

// Not in the published types.
type GlyphLookup =
  { hasGlyphForCodePoint: (code: number) => boolean } | undefined

const WEIGHTS = [400, 700] as const

// Long words, web addresses and emails may break anywhere, without gaining a hyphen.
const LONGEST_UNBROKEN = 28
Font.registerHyphenationCallback((word) =>
  word.length <= LONGEST_UNBROKEN
    ? [word]
    : [...word].map((string) => ({ string, hyphen: null }))
)

const registered = new Set<string>()

const fileFor = (font: FontId, subset: string, weight: number) =>
  files[
    `/node_modules/@fontsource/${font}/files/${font}-${subset}-${weight}-normal.woff`
  ] as string | undefined

/** Loads what `text` needs and reports the characters no font here can print. */
export async function prepareFonts(
  font: FontId,
  text: string,
  resolve: (url: string) => string
) {
  const families: string[] = []
  let unprintable = [...new Set(text)].filter((char) => !/\s/.test(char))

  // Noto Sans has every letter used in South Africa's languages, so it fills any gaps.
  for (const id of new Set<FontId>([font, "noto-sans"])) {
    for (const [subset, script] of Object.entries(SUBSETS)) {
      if (families.length && !unprintable.length) break
      if ((script && !script.test(text)) || !fileFor(id, subset, 400)) continue
      const fontFamily = `${id}-${subset}`
      if (!registered.has(fontFamily)) {
        Font.register({
          family: fontFamily,
          fonts: WEIGHTS.map((fontWeight) => ({
            fontWeight,
            src: resolve(fileFor(id, subset, fontWeight)!),
          })),
        })
        registered.add(fontFamily)
      }
      const descriptor = { fontFamily, fontWeight: 400 }
      await Font.load(descriptor)
      const data = Font.getFont(descriptor).data as GlyphLookup
      families.push(fontFamily)
      unprintable = unprintable.filter(
        (char) => !data?.hasGlyphForCodePoint(char.codePointAt(0)!)
      )
    }
  }
  return { families, unprintable }
}
