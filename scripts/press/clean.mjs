import { createRequire } from "node:module"
import fs from "node:fs"
const { chromium } = createRequire(
  new URL("../../package.json", import.meta.url)
)("playwright-core")
const [, , src, out, light] = process.argv
const b = await chromium.launch({ channel: "chrome" }),
  p = await b.newPage()
const d = await p.evaluate(
  async ([src, light]) => {
    const i = new Image()
    i.src = src
    await i.decode()
    const c = document.createElement("canvas")
    const W = (c.width = i.width),
      H = (c.height = i.height),
      x = c.getContext("2d")
    x.drawImage(i, 0, 0)
    const m = x.getImageData(0, 0, W, H),
      a = m.data,
      g = new Float32Array(W * H)
    for (let k = 0; k < W * H; k++)
      g[k] = a[k * 4] * 0.3 + a[k * 4 + 1] * 0.59 + a[k * 4 + 2] * 0.11
    // Edge-keeping smooth: average only neighbours of nearly the same grey.
    const o = new Float32Array(W * H),
      R = 4
    for (let y = 0; y < H; y++)
      for (let z = 0; z < W; z++) {
        const v = g[y * W + z]
        let s = 0,
          n = 0
        for (let dy = -R; dy <= R; dy++)
          for (let dx = -R; dx <= R; dx++) {
            const Y = y + dy,
              X = z + dx
            if (Y < 0 || X < 0 || Y >= H || X >= W) continue
            const q = g[Y * W + X],
              t = Math.exp(
                -((q - v) ** 2) / (2 * 13 * 13) - (dx * dx + dy * dy) / 14
              )
            s += q * t
            n += t
          }
        o[y * W + z] = s / n
      }
    const u = W / 14,
      cut = 0.8 * u,
      l = 3.3 * u,
      r = 10.7 * u
    let seed = 1
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    for (let y = 0; y < H; y++)
      for (let z = 0; z < W; z++) {
        const k = y * W + z
        let q = o[k]
        const y0 = (2.07 * u) | 0,
          y1 = (2.32 * u) | 0
        if (!light && z < 0.82 * u && y > y0 && y < y1) {
          const t = (y - y0) / (y1 - y0)
          q = Math.min(q, o[y0 * W + z] * (1 - t) + o[y1 * W + z] * t)
        }
        let v = Math.max(10, q + (rnd() - 0.5) * 3)
        a[k * 4] = a[k * 4 + 1] = a[k * 4 + 2] = v
        if (y < cut && z >= l && z < r) a[k * 4 + 3] = 0
      }
    x.putImageData(m, 0, 0)
    return c.toDataURL("image/png")
  },
  ["data:image/png;base64," + fs.readFileSync(src).toString("base64"), !!light]
)
fs.writeFileSync(out, Buffer.from(d.split(",")[1], "base64"))
await b.close()
