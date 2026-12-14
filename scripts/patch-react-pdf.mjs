// Faults in react-pdf that leave the page looking right while the text
// inside the PDF is wrong, for the software that reads it. None has a setting.
import { readFileSync, writeFileSync } from "node:fs"

const patches = [
  // Spaces are squeezed to fit one more word on a line. Strict text extractors
  // then read "with nine years" as one word. This lets them shrink by almost nothing.
  {
    file: "node_modules/@react-pdf/textkit/lib/textkit.js",
    before: "    shrink: 9,\n",
    after: "    shrink: 1e6,\n",
  },
  // Some fonts swap ṅ for an n and a dot. The dot then has no meaning and reads as
  // a control character. They hold a whole ṅ too, so this puts that back.
  {
    file: "node_modules/@react-pdf/render/lib/index.js",
    before: "    const encodedGlyphs = encodeGlyphs(ctx._font, glyphs);\n",
    after: `    const whole = [];
    glyphs.forEach((glyph, i) => {
        const last = whole.at(-1);
        const [letter, ...others] = last?.glyph.codePoints ?? [];
        if (glyph.codePoints?.length === 0 && letter && !others.length && ctx._font.font.hasGlyphForCodePoint?.(letter)) {
            const { id, advanceWidth } = ctx._font.font.glyphForCodePoint(letter);
            last.glyph = { id, advanceWidth, codePoints: [letter] };
            last.position = { ...last.position, xAdvance: last.position.xAdvance + positions[i].xAdvance };
        }
        else
            whole.push({ glyph, position: positions[i] });
    });
    glyphs = whole.map(({ glyph }) => glyph);
    positions = whole.map(({ position }) => position);
    const encodedGlyphs = encodeGlyphs(ctx._font, glyphs);
`,
  },
  // Each shape is given one meaning, the first it was used for. Letters of two
  // alphabets can share a shape, so this stores it once for each meaning.
  {
    file: "node_modules/@react-pdf/render/lib/index.js",
    before: "            const gid = font.subset.includeGlyph(glyph.id);\n",
    after: `            const meaning = glyph.id + ":" + glyph.codePoints;
            font.meanings ??= {};
            let gid = font.meanings[meaning];
            if (gid == null) {
                gid = font.subset.includeGlyph(glyph.id);
                if (font.unicode[gid] != null) gid = font.subset.glyphs.push(glyph.id) - 1;
                font.meanings[meaning] = gid;
            }
`,
  },
]

for (const { file, before, after } of patches) {
  const code = readFileSync(file, "utf8")
  if (code.includes(after)) continue
  if (code.split(before).length !== 2)
    throw new Error(`${file} has changed: check if this patch is still needed`)
  writeFileSync(file, code.replace(before, after))
}
