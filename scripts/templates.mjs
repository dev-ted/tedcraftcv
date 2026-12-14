// Draws each template's example with the real PDF maker, for the gallery and
// the landing page. Run after changing a template: npm run templates
// Needs poppler (pdftoppm, pdftotext) and cwebp.
import { execFileSync } from "node:child_process"
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { runnerImport } from "vite"

const config = { configFile: false, resolve: { tsconfigPaths: true } }
const load = async (path) => (await runnerImport(path, config)).module

const { renderPdf } = await load("./src/pdf/render.tsx")
const { sampleCv } = await load("./src/cv/samples.ts")
const { TEMPLATE_IDS } = await load("./src/cv/design.ts")

/**
 * Where the pieces of a page are, as [left, top, width, height] in hundredths of
 * a percent: every printed line, cut again where it has a wide gap in it. The
 * landing page cuts its example into strips here.
 */
function findStrips(pgm) {
  const file = readFileSync(pgm)
  const [header, w, h] = /^P5\s+(\d+)\s+(\d+)\s+\d+\s/.exec(
    file.toString("latin1", 0, 40)
  )
  const [width, height] = [Number(w), Number(h)]
  const hasInk = (x, y) => file[header.length + y * width + x] < 245
  /** The stretches of 0 to `size` that have ink, joined over gaps up to `gap`. */
  const stretches = (size, gap, isInked) => {
    const found = []
    for (let at = 0; at < size; at++) {
      if (!isInked(at)) continue
      const last = found.at(-1)
      if (last && at - last.to <= gap) last.to = at + 1
      else found.push({ from: at, to: at + 1 })
    }
    return found
  }
  const some = (from, to, test) => {
    for (let at = from; at < to; at++) if (test(at)) return true
    return false
  }
  const share = (pixels, whole) =>
    Math.round((Math.min(Math.max(pixels, 0), whole) / whole) * 10000)

  const lines = stretches(height, 0, (y) => some(0, width, (x) => hasInk(x, y)))
  return lines.flatMap((line, i) => {
    // A little paper around each line, but never over the lines beside it.
    const above = lines[i - 1]?.to ?? 0
    const below = lines[i + 1]?.from ?? height
    const top = share(Math.max(line.from - 4, (above + line.from) / 2), height)
    const end = share(Math.min(line.to + 4, (line.to + below) / 2), height)
    return stretches(width, 60, (x) =>
      some(line.from, line.to, (y) => hasInk(x, y))
    ).map(({ from, to }) => {
      const left = share(from - 14, width)
      return [left, top, share(to + 14, width) - left, end - top]
    })
  })
}

const strips = {}
mkdirSync("public/templates", { recursive: true })
for (const id of TEMPLATE_IDS) {
  const { blob, pages } = await renderPdf(sampleCv(id), (url) => `.${url}`)
  if (pages !== 1) throw new Error(`${id} runs to ${pages} pages`)
  const out = join(tmpdir(), `tedcraftcv-${id}`)
  writeFileSync(`${out}.pdf`, Buffer.from(await blob.arrayBuffer()))
  const size = ["-scale-to-x", "1500", "-scale-to-y", "-1"]
  execFileSync("pdftoppm", ["-png", "-singlefile", ...size, `${out}.pdf`, out])
  execFileSync("pdftoppm", ["-gray", "-singlefile", ...size, `${out}.pdf`, out])
  strips[id] = findStrips(`${out}.pgm`)
  const image = `public/templates/${id}.webp`
  execFileSync("cwebp", ["-quiet", "-q", "82", `${out}.png`, "-o", image])
  const small = ["-resize", "420", "0", "-o", image.replace(".", "-small.")]
  execFileSync("cwebp", ["-quiet", "-q", "80", `${out}.png`, ...small])
}

writeFileSync("src/components/landing/strips.json", JSON.stringify(strips))

// What a strict text extractor reads from the layout that looks hardest to read.
const pdf = join(tmpdir(), "tedcraftcv-margin.pdf")
const text = execFileSync("pdftotext", ["-raw", pdf, "-"], { encoding: "utf8" })
writeFileSync("src/components/landing/extracted.txt", text.replace(/\f/g, ""))
