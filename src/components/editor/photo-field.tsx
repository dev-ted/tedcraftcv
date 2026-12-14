import * as React from "react"
import { showsPhoto } from "@/cv/design"
import type { Design } from "@/cv/design"
import { PHOTO_FILE_LIMIT, incomingKind, isStoredPhoto } from "@/cv/photo"
import type { UpdateCv } from "@/cv/use-cv"
import { Button } from "@/components/ui/button"

type Draft = {
  url: string
  width: number
  height: number
  fit: number
  x: number
  y: number
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value))

/** A square JPEG, about 600 px on a side and under the stored size limit. */
function exportJpeg(img: HTMLImageElement, crop: Draft) {
  const canvas = document.createElement("canvas")
  const ctx = canvas.getContext("2d")
  if (!ctx) return
  for (let edge = 600; edge >= 80; edge -= 40) {
    const out = Math.max(1, Math.round(Math.min(edge, crop.fit)))
    canvas.width = out
    canvas.height = out
    ctx.drawImage(img, crop.x, crop.y, crop.fit, crop.fit, 0, 0, out, out)
    for (let quality = 0.82; quality >= 0.45; quality -= 0.08) {
      const url = canvas.toDataURL("image/jpeg", quality)
      if (isStoredPhoto(url)) return url
    }
  }
}

export function PhotoField({
  photo,
  header,
  update,
}: {
  photo?: string
  header: Design["header"]
  update: UpdateCv
}) {
  const input = React.useRef<HTMLInputElement>(null)
  const image = React.useRef<HTMLImageElement>(null)
  const url = React.useRef<string>(undefined)
  const [draft, setDraft] = React.useState<Draft>()
  const [error, setError] = React.useState("")

  React.useEffect(
    () => () => {
      if (url.current) URL.revokeObjectURL(url.current)
    },
    []
  )

  const close = () => {
    if (url.current) URL.revokeObjectURL(url.current)
    url.current = undefined
    image.current = null
    setDraft(undefined)
  }

  const onFile = async (file: File | undefined) => {
    setError("")
    if (!file) return
    if (file.size > PHOTO_FILE_LIMIT) {
      setError("That photo is too big. Try one under 8 MB.")
      return
    }
    const bytes = new Uint8Array(await file.slice(0, 16).arrayBuffer())
    if (!incomingKind(bytes)) {
      setError("Use a JPEG, PNG or WebP photo.")
      return
    }
    const next = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      if (!img.naturalWidth || !img.naturalHeight) {
        URL.revokeObjectURL(next)
        setError("That photo couldn't be read.")
        return
      }
      if (url.current) URL.revokeObjectURL(url.current)
      url.current = next
      image.current = img
      const fit = Math.min(img.naturalWidth, img.naturalHeight)
      setDraft({
        url: next,
        width: img.naturalWidth,
        height: img.naturalHeight,
        fit,
        x: (img.naturalWidth - fit) / 2,
        y: (img.naturalHeight - fit) / 2,
      })
    }
    img.onerror = () => {
      URL.revokeObjectURL(next)
      setError("That photo couldn't be read.")
    }
    img.src = next
  }

  const move = (dx: number, dy: number) =>
    setDraft((current) =>
      current
        ? {
            ...current,
            x: clamp(current.x + dx, 0, current.width - current.fit),
            y: clamp(current.y + dy, 0, current.height - current.fit),
          }
        : current
    )

  const zoom = (by: number) =>
    setDraft((current) => {
      if (!current) return current
      const max = Math.min(current.width, current.height)
      const min = Math.max(32, max * 0.25)
      const fit = clamp(current.fit * by, min, max)
      const cx = current.x + current.fit / 2
      const cy = current.y + current.fit / 2
      return {
        ...current,
        fit,
        x: clamp(cx - fit / 2, 0, current.width - fit),
        y: clamp(cy - fit / 2, 0, current.height - fit),
      }
    })

  const usePhoto = () => {
    const img = image.current
    if (!img || !draft) return
    const stored = exportJpeg(img, draft)
    if (!stored) {
      setError("That photo couldn't be made small enough. Try a tighter crop.")
      return
    }
    update(
      (cv) => ({ ...cv, photo: stored }),
      photo ? "Replaced the photo" : undefined
    )
    close()
    setError("")
  }

  return (
    <div className="mt-4 border-t border-line pt-4">
      <p className="text-sm font-medium">Photo</p>
      <p className="mt-1 text-sm leading-relaxed text-mist">
        Some employers and countries prefer no photo. It's your choice, and the
        file stays on this device.
      </p>
      {photo && !showsPhoto(header) && (
        <p className="mt-2 text-sm leading-relaxed text-mist">
          This layout leaves the photo off the page. Placard and Stub show it.
        </p>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ""
          void onFile(file)
        }}
      />
      {photo && !draft && (
        <img
          src={photo}
          alt="Your photo, as it will be stored"
          className="mt-3 size-16 object-cover"
        />
      )}
      {draft && (
        <div className="mt-3">
          <div
            tabIndex={0}
            aria-label="Crop. Arrow keys move the photo. Plus and minus zoom."
            className="relative aspect-square w-full max-w-60 touch-none overflow-hidden bg-subtle outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"
            onPointerDown={(event) => {
              if (event.button !== 0) return
              const start = {
                px: event.clientX,
                py: event.clientY,
                x: draft.x,
                y: draft.y,
                fit: draft.fit,
              }
              const frame = event.currentTarget
              frame.setPointerCapture(event.pointerId)
              const box = frame.getBoundingClientRect().width
              const onMove = (moveEvent: PointerEvent) => {
                const scale = start.fit / box
                setDraft((current) =>
                  current
                    ? {
                        ...current,
                        x: clamp(
                          start.x + (start.px - moveEvent.clientX) * scale,
                          0,
                          current.width - current.fit
                        ),
                        y: clamp(
                          start.y + (start.py - moveEvent.clientY) * scale,
                          0,
                          current.height - current.fit
                        ),
                      }
                    : current
                )
              }
              const stop = () => {
                frame.removeEventListener("pointermove", onMove)
                frame.removeEventListener("pointerup", stop)
              }
              frame.addEventListener("pointermove", onMove)
              frame.addEventListener("pointerup", stop)
            }}
            onKeyDown={(event) => {
              const step = draft.fit / 16
              if (event.key === "ArrowLeft") move(-step, 0)
              else if (event.key === "ArrowRight") move(step, 0)
              else if (event.key === "ArrowUp") move(0, -step)
              else if (event.key === "ArrowDown") move(0, step)
              else if (event.key === "+" || event.key === "=") zoom(0.9)
              else if (event.key === "-" || event.key === "_") zoom(1.12)
              else return
              event.preventDefault()
            }}
          >
            <img
              src={draft.url}
              alt=""
              draggable={false}
              className="pointer-events-none absolute max-w-none"
              style={{
                width: `${(draft.width / draft.fit) * 100}%`,
                height: `${(draft.height / draft.fit) * 100}%`,
                left: `${(-draft.x / draft.fit) * 100}%`,
                top: `${(-draft.y / draft.fit) * 100}%`,
              }}
            />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button type="button" size="sm" onClick={usePhoto}>
              Use this photo
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => zoom(0.9)}
            >
              Zoom in
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => zoom(1.12)}
            >
              Zoom out
            </Button>
            <Button type="button" size="sm" variant="secondary" onClick={close}>
              Cancel
            </Button>
          </div>
        </div>
      )}
      {!draft && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => input.current?.click()}
          >
            {photo ? "Replace photo" : "Add a photo"}
          </Button>
          {photo && (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() =>
                update(
                  (cv) => ({ ...cv, photo: undefined }),
                  "Removed the photo"
                )
              }
            >
              Remove photo
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
