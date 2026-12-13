// react-pdf squeezes the spaces in a line to fit one more word on it. It looks
// cramped, and strict text extractors then read "with nine years" as one word.
// The library has no setting for it, so this lets spaces shrink by almost nothing.
import { readFileSync, writeFileSync } from "node:fs"

const file = "node_modules/@react-pdf/textkit/lib/textkit.js"
const code = readFileSync(file, "utf8")
const [before, after] = ["    shrink: 9,\n", "    shrink: 1e6,\n"]

if (!code.includes(after)) {
  if (code.split(before).length !== 2)
    throw new Error(`${file} has changed: check if this patch is still needed`)
  writeFileSync(file, code.replace(before, after))
}
