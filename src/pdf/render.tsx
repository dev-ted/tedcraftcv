import { pdf } from "@react-pdf/renderer"
import type { Cv } from "@/cv/model"
import { prepareFonts } from "./fonts"
import { CvDocument } from "./page"

/** Where a piece of the CV landed, as fractions of its page. */
export type Region = {
  field: string
  page: number
  x: number
  y: number
  width: number
  height: number
}

export type RenderedPdf = {
  blob: Blob
  regions: Region[]
  pages: number
  /** Characters left out because no font can print them. */
  unprintable: string[]
}

type LayoutNode = {
  props?: Record<string, unknown>
  box?: { left: number; top: number; width: number; height: number }
  children?: LayoutNode[]
}

function findRegions(layout: LayoutNode) {
  const regions: Region[] = []
  layout.children?.forEach((page, index) => {
    const { width, height } = page.box!
    const visit = (node: LayoutNode, left: number, top: number) => {
      const x = left + (node.box?.left ?? 0)
      const y = top + (node.box?.top ?? 0)
      const field = node.props?.["data-field"]
      if (typeof field === "string" && node.box)
        regions.push({
          field,
          page: index,
          x: x / width,
          y: y / height,
          width: node.box.width / width,
          height: node.box.height / height,
        })
      node.children?.forEach((child) => visit(child, x, y))
    }
    page.children?.forEach((node) => visit(node, 0, 0))
  })
  return regions
}

const mapText = <T,>(value: T, change: (text: string) => string): T => {
  if (typeof value === "string") return change(value) as T
  if (Array.isArray(value)) return value.map((v) => mapText(v, change)) as T
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, mapText(v, change)])
    ) as T
  return value
}

const textOf = (value: unknown): string =>
  typeof value === "string"
    ? value
    : value && typeof value === "object"
      ? Object.values(value).map(textOf).join("\n")
      : ""

export async function renderPdf(
  source: Cv,
  resolveUrl: (url: string) => string = (url) => url
): Promise<RenderedPdf> {
  // Text copied from a Mac often stores é as e plus an accent, which fonts draw badly.
  // The second replace drops control and invisible joining characters.
  const cv = mapText(source, (text) =>
    text.normalize("NFC").replace(/[^\P{C}\n\t]|\p{Variation_Selector}/gu, "")
  )
  const { families, unprintable } = await prepareFonts(
    cv.design.font,
    textOf([cv.person, cv.sections]),
    resolveUrl
  )
  const missing = new Set(unprintable)
  const printable = missing.size
    ? mapText(cv, (text) => [...text].filter((c) => !missing.has(c)).join(""))
    : cv

  let layout: LayoutNode = {}
  const document = CvDocument({ cv: printable, families })
  const blob = await pdf({
    ...document,
    props: {
      ...document.props,
      onRender: (result: object) => {
        layout = (result as { _INTERNAL__LAYOUT__DATA_: LayoutNode })
          ._INTERNAL__LAYOUT__DATA_
      },
    },
  }).toBlob()
  return {
    blob,
    regions: findRegions(layout),
    pages: layout.children?.length ?? 1,
    unprintable,
  }
}
