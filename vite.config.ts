import { defineConfig } from "vitest/config"
import { tanstackStart } from "@tanstack/react-start/plugin/vite"
import viteReact from "@vitejs/plugin-react"
import { nitro } from "nitro/vite"
import tailwindcss from "@tailwindcss/vite"
import { offline } from "./scripts/offline.ts"
import { ASSET_HEADERS } from "./src/lib/security.ts"

export default defineConfig(({ mode }) => ({
  resolve: { tsconfigPaths: true },
  plugins:
    mode === "test"
      ? []
      : [
          tailwindcss(),
          tanstackStart(),
          offline(),
          nitro({
            // Workers take their security policy from their own file, not from the page.
            routeRules: {
              "/assets/**": { headers: ASSET_HEADERS },
              "/sw.js": {
                headers: { ...ASSET_HEADERS, "cache-control": "no-cache" },
              },
            },
          }),
          // src/pdf runs in a worker, where React's hot reload code has no window.
          viteReact({ exclude: [/node_modules/, /src\/pdf\//] }),
        ],
  worker: { format: "es" },
  build: { assetsInlineLimit: 0 },
}))
