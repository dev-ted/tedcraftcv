import { expect, test } from "vitest"
import {
  PHOTO_BYTES,
  PHOTO_FILE_LIMIT,
  incomingKind,
  isStoredPhoto,
} from "./photo"

/** A generated square, not a person. */
export const SOLID_JPEG =
  "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAASABIAAD/4QBMRXhpZgAATU0AKgAAAAgAAYdpAAQAAAABAAAAGgAAAAAAA6ABAAMAAAABAAEAAKACAAQAAAABAAAAIKADAAQAAAABAAAAIAAAAAD/7QA4UGhvdG9zaG9wIDMuMAA4QklNBAQAAAAAAAA4QklNBCUAAAAAABDUHYzZjwCyBOmACZjs+EJ+/8AAEQgAIAAgAwEiAAIRAQMRAf/EAB8AAAEFAQEBAQEBAAAAAAAAAAABAgMEBQYHCAkKC//EALUQAAIBAwMCBAMFBQQEAAABfQECAwAEEQUSITFBBhNRYQcicRQygZGhCCNCscEVUtHwJDNicoIJChYXGBkaJSYnKCkqNDU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6g4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2drh4uPk5ebn6Onq8fLz9PX29/j5+v/EAB8BAAMBAQEBAQEBAQEAAAAAAAABAgMEBQYHCAkKC//EALURAAIBAgQEAwQHBQQEAAECdwABAgMRBAUhMQYSQVEHYXETIjKBCBRCkaGxwQkjM1LwFWJy0QoWJDThJfEXGBkaJicoKSo1Njc4OTpDREVGR0hJSlNUVVZXWFlaY2RlZmdoaWpzdHV2d3h5eoKDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uLj5OXm5+jp6vLz9PX29/j5+v/bAEMAAgICAgICAwICAwUDAwMFBgUFBQUGCAYGBgYGCAoICAgICAgKCgoKCgoKCgwMDAwMDA4ODg4ODw8PDw8PDw8PD//bAEMBAgICBAQEBwQEBxALCQsQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEP/dAAQAAv/aAAwDAQACEQMRAD8A+Q6KKK/oQ/CwooooA//Q+Q6KKK/oQ/CwooooA//Z"

const bytes = (...values: number[]) => new Uint8Array(values)

test("jpeg, png and webp are recognised from their bytes", () => {
  expect(incomingKind(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("jpeg")
  expect(
    incomingKind(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))
  ).toBe("png")
  const webp = bytes(0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50)
  expect(incomingKind(webp)).toBe("webp")
})

test("a renamed svg or a text file is refused", () => {
  const svg = new TextEncoder().encode(
    "<svg xmlns='http://www.w3.org/2000/svg'/>"
  )
  expect(incomingKind(svg)).toBeUndefined()
  expect(incomingKind(new TextEncoder().encode("not a photo"))).toBeUndefined()
  expect(PHOTO_FILE_LIMIT).toBeLessThan(10_000_000)
})

test("only a small jpeg data URL is stored", () => {
  expect(isStoredPhoto(SOLID_JPEG)).toBe(true)
  expect(isStoredPhoto(undefined)).toBe(false)
  expect(isStoredPhoto("data:image/png;base64,iVBORw0KGgo=")).toBe(false)
  expect(isStoredPhoto("data:image/svg+xml;base64,PHN2Zy8+")).toBe(false)
  expect(isStoredPhoto(SOLID_JPEG.slice(0, 40))).toBe(false)
  const huge = new Uint8Array(PHOTO_BYTES + 1)
  huge[0] = 0xff
  huge[1] = 0xd8
  huge[2] = 0xff
  expect(
    isStoredPhoto(
      `data:image/jpeg;base64,${Buffer.from(huge).toString("base64")}`
    )
  ).toBe(false)
})
