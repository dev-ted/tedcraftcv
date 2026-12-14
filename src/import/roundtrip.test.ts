import { expect, test } from "vitest"
import { TEMPLATE_IDS } from "@/cv/design"
import { formatDates } from "@/cv/model"
import type { Cv } from "@/cv/model"
import { sampleCv } from "@/cv/samples"
import { renderPdf } from "@/pdf/render"
import { renderWord } from "@/word/document"
import type { Line } from "./line"
import { readPdf } from "./pdf"
import { sortLines, toCv } from "./sort"
import { readWord } from "./word"

/** A CV as plain words, so two can be compared without ids or looks. */
const outline = ({ person, sections }: Cv) => ({
  person,
  sections: sections.map((section) =>
    "items" in section
      ? {
          title: section.title,
          items: section.items.map((item) =>
            "title" in item
              ? [item.title, item.place, formatDates(item), item.details]
              : "issuer" in item
                ? // Printed as one line, so where the name stops is a guess.
                  [`${item.name}, ${item.issuer}`, item.number, item.expires]
                : Object.values({ ...item, id: "" })
          ),
        }
      : { title: section.title, body: section.body }
  ),
})

const bytes = async (blob: Blob) => new Uint8Array(await blob.arrayBuffer())
const back = (lines: Line[]) => outline(toCv(sortLines(lines)))

test.each(TEMPLATE_IDS)("our own PDF comes back whole (%s)", async (id) => {
  const cv = sampleCv(id)
  const { blob } = await renderPdf(cv, (url) => `.${url}`)
  expect(back(await readPdf(await bytes(blob)))).toEqual(outline(cv))
})

test.each(TEMPLATE_IDS)(
  "our own Word file comes back whole (%s)",
  async (id) => {
    const cv = sampleCv(id)
    expect(back(readWord(await bytes(await renderWord(cv))))).toEqual(
      outline(cv)
    )
  }
)
