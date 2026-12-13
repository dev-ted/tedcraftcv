import { Font } from "@react-pdf/renderer"
import type { FontId } from "@/cv/model"

// Each font here passed two checks: strict text extractors read its words
// correctly, and it has every letter used in South Africa's languages.
const files = import.meta.glob<string>(
  "/node_modules/@fontsource/{carlito,inter,noto-sans}/files/*-{latin,latin-ext,greek,cyrillic}-{400,700}-normal.woff",
  { eager: true, query: "?url", import: "default" }
)

const SUBSETS = {
  latin: undefined,
  "latin-ext": undefined,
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

/** Loads what `text` needs and reports the characters no font here can print. */
export async function prepareFonts(
  font: FontId,
  text: string,
  resolve: (url: string) => string
) {
  const families: string[] = []
  for (const [subset, script] of Object.entries(SUBSETS)) {
    if (script && !script.test(text)) continue
    const family = `${font}-${subset}`
    families.push(family)
    if (registered.has(family)) continue
    Font.register({
      family,
      fonts: WEIGHTS.map((fontWeight) => ({
        fontWeight,
        src: resolve(
          files[
            `/node_modules/@fontsource/${font}/files/${family}-${fontWeight}-normal.woff`
          ]
        ),
      })),
    })
    registered.add(family)
  }

  const fonts = await Promise.all(
    families.map(async (fontFamily) => {
      const descriptor = { fontFamily, fontWeight: 400 }
      await Font.load(descriptor)
      return Font.getFont(descriptor).data as GlyphLookup
    })
  )

  const unprintable = [...new Set(text)].filter(
    (char) =>
      !/\s/.test(char) &&
      !fonts.some((f) => f?.hasGlyphForCodePoint(char.codePointAt(0)!))
  )
  return { families, unprintable }
}
