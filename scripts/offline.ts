import { createHash } from "node:crypto"
import { readFileSync, readdirSync } from "node:fs"
import { join } from "node:path"
import type { Plugin } from "vite"

/** Writes /sw.js, listing every file this build needs to run without internet. */
export function offline(): Plugin {
  return {
    name: "tedcraftcv:offline",
    apply: "build",
    applyToEnvironment: ({ name }) => name === "client",
    generateBundle: {
      order: "post",
      handler(_, bundle) {
        const assets = Object.keys(bundle)
          .filter(
            (name) => name.startsWith("assets/") && !name.endsWith(".map")
          )
          .map((name) => `/${name}`)
          .sort()
        const others = readdirSync("public", {
          recursive: true,
          encoding: "utf8",
        })
          .filter((name) => /\.(?:png|svg|webp|json)$/.test(name))
          .map((name) => `/${name.replaceAll("\\", "/")}`)
          .sort()
        const worker = readFileSync("src/offline/sw.js", "utf8")
        const version = createHash("sha256").update(worker + assets.join())
        for (const name of others)
          version.update(readFileSync(join("public", name)))

        this.emitFile({
          type: "asset",
          fileName: "sw.js",
          source: worker
            .replace("__VERSION__", version.digest("hex").slice(0, 12))
            .replace("__ASSETS__", JSON.stringify(assets))
            .replace("__OTHER_FILES__", JSON.stringify(others)),
        })
      },
    },
  }
}
