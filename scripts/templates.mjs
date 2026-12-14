// Draws each template's example with the real PDF maker, for the gallery and
// the landing page. Run after changing a template: npm run templates
// Needs poppler (pdftoppm, pdftotext) and cwebp.
import { execFileSync } from "node:child_process"
import { mkdirSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { runnerImport } from "vite"

const config = { configFile: false, resolve: { tsconfigPaths: true } }
const load = async (path) => (await runnerImport(path, config)).module

const { renderPdf } = await load("./src/pdf/render.tsx")
const { sampleCv } = await load("./src/cv/samples.ts")
const { TEMPLATE_IDS } = await load("./src/cv/design.ts")

mkdirSync("public/templates", { recursive: true })
for (const id of TEMPLATE_IDS) {
  const { blob, pages } = await renderPdf(sampleCv(id), (url) => `.${url}`)
  if (pages !== 1) throw new Error(`${id} runs to ${pages} pages`)
  const out = join(tmpdir(), `tedcraftcv-${id}`)
  writeFileSync(`${out}.pdf`, Buffer.from(await blob.arrayBuffer()))
  const size = ["-scale-to-x", "1500", "-scale-to-y", "-1"]
  execFileSync("pdftoppm", ["-png", "-singlefile", ...size, `${out}.pdf`, out])
  const image = `public/templates/${id}.webp`
  execFileSync("cwebp", ["-quiet", "-q", "82", `${out}.png`, "-o", image])
  const small = ["-resize", "420", "0", "-o", image.replace(".", "-small.")]
  execFileSync("cwebp", ["-quiet", "-q", "80", `${out}.png`, ...small])
}

// What a strict text extractor reads from the layout that looks hardest to read.
const pdf = join(tmpdir(), "tedcraftcv-margin.pdf")
const text = execFileSync("pdftotext", ["-raw", pdf, "-"], { encoding: "utf8" })
writeFileSync("src/components/landing/extracted.txt", text.replace(/\f/g, ""))
