import type { Cv } from "@/cv/model"
import { renderPdf } from "./render"
import type { RenderedPdf } from "./render"

export type Reply = { id: number } & (
  { result: RenderedPdf } | { error: string }
)

const absolute = (url: string) => new URL(url, self.location.origin).href

self.onmessage = async ({ data }: MessageEvent<{ id: number; cv: Cv }>) => {
  let reply: Reply
  try {
    reply = { id: data.id, result: await renderPdf(data.cv, absolute) }
  } catch (error) {
    reply = { id: data.id, error: String(error) }
  }
  self.postMessage(reply)
}
