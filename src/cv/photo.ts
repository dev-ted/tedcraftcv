/** The stored JPEG stays under this many bytes. */
export const PHOTO_BYTES = 150_000

/** A larger file is refused before the browser decodes it. */
export const PHOTO_FILE_LIMIT = 8_000_000

const PREFIX = "data:image/jpeg;base64,"

export type IncomingPhoto = "jpeg" | "png" | "webp"

/** The real file type, from the bytes, or nothing we accept. */
export function incomingKind(bytes: Uint8Array): IncomingPhoto | undefined {
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  )
    return "jpeg"
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  )
    return "png"
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  )
    return "webp"
  return undefined
}

const maxBody = Math.ceil(PHOTO_BYTES / 3) * 4

const decodedLength = (body: string) => {
  const pad = body.endsWith("==") ? 2 : body.endsWith("=") ? 1 : 0
  return Math.floor((body.length * 3) / 4) - pad
}

/**
 * A JPEG data URL this app stored: the right prefix, under the size limit,
 * and JPEG bytes at the start. Anything else is refused.
 */
export function isStoredPhoto(value: unknown): value is string {
  if (typeof value !== "string" || !value.startsWith(PREFIX)) return false
  const body = value.slice(PREFIX.length)
  if (body.length > maxBody || body.length < 4 || body.length % 4 !== 0)
    return false
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(body)) return false
  if (decodedLength(body) > PHOTO_BYTES || decodedLength(body) < 3) return false
  let bytes: Uint8Array
  try {
    const raw = atob(body)
    bytes = Uint8Array.from(raw, (char) => char.charCodeAt(0))
  } catch {
    return false
  }
  return incomingKind(bytes) === "jpeg"
}
