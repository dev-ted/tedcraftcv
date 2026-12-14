import type { Cv } from "./model"

/*
 * Locking CVs with a passcode, using only the browser's own cryptography. The
 * passcode is never stored. It opens a random key, and that key opens the CVs,
 * so without the passcode there is nothing here to read and no way back in.
 */

/** A CV as stored behind a passcode. Only its random id can be read. */
export type Sealed = { id: string; iv: Bytes; data: ArrayBuffer }

/** What is stored to check a passcode against: the key, itself locked. */
export type Lock = {
  name: "passcode"
  /** Different each time a passcode is set, so a tab knows if its key is old. */
  id: string
  salt: Bytes
  rounds: number
  iv: Bytes
  key: ArrayBuffer
}
export type Key = { id: string; secret: CryptoKey }
type Bytes = Uint8Array<ArrayBuffer>

/** Makes each guess slow. OWASP's figure for PBKDF2 with SHA-256. */
const ROUNDS = 600_000

const random = (length: number) =>
  crypto.getRandomValues(new Uint8Array(length))

/** Numbers alone are quickly guessed by a computer, so they must be longer. */
export const isStrongEnough = (passcode: string) =>
  /^(?=.*\D).{8,}$|^\d{12,}$/su.test(passcode)

const importKey = (bytes: Bytes) =>
  // false: not even this page can read the key back out.
  crypto.subtle.importKey("raw", bytes, "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ])

async function keyFrom(passcode: string, salt: Bytes, rounds: number) {
  const typed = await crypto.subtle.importKey(
    "raw",
    // The same letters typed on another keyboard can arrive as other bytes.
    new TextEncoder().encode(passcode.normalize("NFKC")),
    "PBKDF2",
    false,
    ["deriveKey"]
  )
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: rounds },
    typed,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  )
}

export async function makeLock(
  passcode: string
): Promise<{ lock: Lock; key: Key }> {
  const id = crypto.randomUUID()
  const [salt, iv, bytes] = [random(16), random(12), random(32)]
  const opener = await keyFrom(passcode, salt, ROUNDS)
  const locked = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    opener,
    bytes
  )
  const key = { id, secret: await importKey(bytes) }
  return {
    lock: { name: "passcode", id, salt, rounds: ROUNDS, iv, key: locked },
    key,
  }
}

/** The key behind a lock, or nothing if the passcode is wrong. */
export async function openLock(
  { id, salt, rounds, iv, key }: Lock,
  passcode: string
): Promise<Key | undefined> {
  const opener = await keyFrom(passcode, salt, rounds)
  const bytes = await crypto.subtle
    .decrypt({ name: "AES-GCM", iv }, opener, key)
    .catch(() => undefined)
  return bytes && { id, secret: await importKey(new Uint8Array(bytes)) }
}

/** The id is part of the seal, so one CV can't be passed off as another. */
const sealFor = (id: string, iv: Bytes) => ({
  name: "AES-GCM",
  iv,
  additionalData: new TextEncoder().encode(id),
})

export async function seal({ secret }: Key, cv: Cv): Promise<Sealed> {
  const iv = random(12)
  const text = new TextEncoder().encode(JSON.stringify(cv))
  const data = await crypto.subtle.encrypt(sealFor(cv.id, iv), secret, text)
  return { id: cv.id, iv, data }
}

export async function unseal({ secret }: Key, { id, iv, data }: Sealed) {
  const text = await crypto.subtle.decrypt(sealFor(id, iv), secret, data)
  return JSON.parse(new TextDecoder().decode(text)) as Cv
}
