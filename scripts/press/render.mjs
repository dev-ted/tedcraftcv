import { createRequire } from "node:module"
import fs from "node:fs"
const { chromium } = createRequire(
  new URL("../../package.json", import.meta.url)
)("playwright-core")
const [, , W, H, samples, out, light] = process.argv
const b = await chromium.launch({
    channel: "chrome",
    args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"],
  }),
  p = await b.newPage({ viewport: { width: +W, height: +H } })
p.on("pageerror", (e) => console.log("ERR", e.message))
p.on(
  "console",
  (m) => m.type() === "error" && console.log(m.text().slice(0, 300))
)
await p.goto("file://" + process.cwd() + "/press.html")
const t = Date.now()
const r = await p.evaluate((a) => window.make(a), {
  W: +W,
  H: +H,
  samples: +samples,
  light: !!light,
})
fs.writeFileSync(out, Buffer.from(r.data.split(",")[1], "base64"))
console.log((Date.now() - t) / 1000, "s", r.px)
await b.close()
