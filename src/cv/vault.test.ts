import { expect, test } from "vitest"
import { SOLID_JPEG } from "./photo.test"
import { sampleCv } from "./samples"
import { isStrongEnough, makeLock, openLock, seal, unseal } from "./vault"

const cv = sampleCv("ledger")
const PASSCODE = "three blue kettles"

test("a CV comes back only with the right passcode", async () => {
  const { lock, key } = await makeLock(PASSCODE)
  const sealed = await seal(key, cv)

  expect(await openLock(lock, "three blue kettle")).toBeUndefined()
  expect(await openLock(lock, "")).toBeUndefined()
  const opened = await openLock(lock, PASSCODE)
  expect(opened?.id).toBe(lock.id)
  expect(await unseal(opened!, sealed)).toEqual(cv)
})

test("nothing stored gives away the CV, the passcode or the key", async () => {
  const { lock, key } = await makeLock(PASSCODE)
  const sealed = await seal(key, cv)
  const stored = Buffer.concat(
    [sealed.data, lock.key, lock.salt, lock.iv].map((part) =>
      Buffer.from(part as ArrayBuffer)
    )
  ).toString("latin1")
  for (const secret of [cv.person.fullName, cv.person.email, "kettles"])
    expect(stored).not.toContain(secret)
  expect(Object.keys(sealed).sort()).toEqual(["data", "id", "iv"])
  await expect(crypto.subtle.exportKey("raw", key.secret)).rejects.toThrow()
})

test("a changed or swapped record is refused", async () => {
  const { key } = await makeLock(PASSCODE)
  const sealed = await seal(key, cv)
  await expect(unseal(key, { ...sealed, id: "another" })).rejects.toThrow()
  new Uint8Array(sealed.data)[3] ^= 1
  await expect(unseal(key, sealed)).rejects.toThrow()
})

test("the same CV and passcode never look the same twice", async () => {
  const [a, b] = [await makeLock(PASSCODE), await makeLock(PASSCODE)]
  expect(a.lock.salt).not.toEqual(b.lock.salt)
  expect(await openLock(b.lock, PASSCODE)).toBeDefined()
  const [one, two] = [await seal(a.key, cv), await seal(a.key, cv)]
  expect(one.iv).not.toEqual(two.iv)
  expect(new Uint8Array(one.data)).not.toEqual(new Uint8Array(two.data))
})

test("a photo is sealed with the CV and is not readable without the passcode", async () => {
  const withPhoto = { ...cv, photo: SOLID_JPEG }
  const { lock, key } = await makeLock(PASSCODE)
  const sealed = await seal(key, withPhoto)
  const stored = Buffer.from(sealed.data).toString("latin1")
  expect(stored).not.toContain("data:image")
  expect(stored).not.toContain(SOLID_JPEG.slice(30, 60))
  const opened = await openLock(lock, PASSCODE)
  expect(await unseal(opened!, sealed)).toEqual(withPhoto)
})

test("an accent typed as one character or two is the same passcode", async () => {
  const { lock } = await makeLock("café melktert")
  expect(await openLock(lock, "café melktert")).toBeDefined()
})

test("numbers alone must be long", () => {
  for (const weak of ["", "short", "12345678", "90010150090"])
    expect(isStrongEnough(weak)).toBe(false)
  for (const strong of ["three blue kettles", "melktert9", "123456789012"])
    expect(isStrongEnough(strong)).toBe(true)
})
