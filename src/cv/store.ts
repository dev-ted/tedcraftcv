import { cvHasContent, newCv } from "./model"
import type { Cv, Person } from "./model"
import { designFor } from "./design"
import type { TemplateId } from "./design"
import { makeLock, openLock, seal, unseal } from "./vault"
import type { Key, Lock, Sealed } from "./vault"

const DB = "tedcraftcv"
const CVS = "cvs"
const LOCKS = "locks"

/*
 * Shared-computer mode. CVs stay in this tab's memory and never touch its
 * storage. Only the choice itself is remembered, and only for this tab, so a
 * reload can't quietly go back to saving.
 */
const SHARED = "tedcraftcv:shared"
const memory = wasShared() ? new Map<string, Cv>() : undefined

function wasShared() {
  try {
    return sessionStorage.getItem(SHARED) !== null
  } catch {
    // There is no storage on the server, or the browser blocks it.
    return false
  }
}

export const isShared = () => memory !== undefined
export const hasUnsavedCvs = () =>
  memory !== undefined && [...memory.values()].some(cvHasContent)

/** Starts again with nothing of what came before left in memory. */
export function startShared() {
  sessionStorage.setItem(SHARED, "1")
  window.location.reload()
}

/** `memory` stays in use until the page is gone, so a late save has nowhere else to go. */
export function clearShared() {
  memory?.clear()
  window.location.replace("/app")
}

export function finishShared() {
  memory?.clear()
  sessionStorage.removeItem(SHARED)
  window.location.replace("/")
}

/** Opens what is stored while this tab is unlocked. Never stored itself. */
let key: Key | undefined
export const isUnlocked = () => key !== undefined

/** The CVs have a passcode, and this tab doesn't hold the key they need now. */
export class LockedError extends Error {}

let lastWrite: Promise<unknown> = Promise.resolve()

/** Reloading drops the key and everything drawn with it. Unsaved work is kept on screen. */
export const relock = () =>
  lastWrite.then(
    () => window.location.reload(),
    () => {}
  )

// Locking, or changing the passcode, reaches every other open tab.
const tabs =
  typeof window === "undefined" ? undefined : new BroadcastChannel(DB)
if (tabs) tabs.onmessage = () => !memory && void relock()

export function lockNow() {
  tabs?.postMessage("lock")
  return relock()
}

let db: Promise<IDBDatabase> | undefined

function open() {
  db ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB, 2)
    request.onupgradeneeded = ({ oldVersion }) => {
      if (oldVersion < 1)
        request.result.createObjectStore(CVS, { keyPath: "id" })
      request.result.createObjectStore(LOCKS, { keyPath: "name" })
    }
    request.onsuccess = () => {
      const opened = request.result
      // Browsers can close the connection on their own, such as when site data is cleared.
      opened.onclose = () => (db = undefined)
      // A newer version in another tab can't start until this one lets go.
      opened.onversionchange = () => {
        opened.close()
        db = undefined
      }
      resolve(opened)
    }
    request.onerror = () => reject(request.error)
  }).catch((error: unknown) => {
    db = undefined
    throw error
  })
  return db
}

const answer = <T>(request: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })

/** Everything `action` does is kept, or none of it. It may only wait for `answer`. */
async function run<T>(
  mode: IDBTransactionMode,
  action: (cvs: IDBObjectStore, locks: IDBObjectStore) => Promise<T>
) {
  const transaction = (await open()).transaction([CVS, LOCKS], mode)
  // "complete", not "success": a full disk can still undo a write that succeeded.
  const complete = new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve()
    transaction.onabort = () => reject(transaction.error)
  })
  complete.catch(() => {})
  try {
    const result = await action(
      transaction.objectStore(CVS),
      transaction.objectStore(LOCKS)
    )
    await complete
    return result
  } catch (error) {
    try {
      transaction.abort()
    } catch {
      // It has already ended.
    }
    throw error
  }
}

type Stored = Cv | Sealed
const isSealed = (stored: Stored): stored is Sealed => "data" in stored

const getLock = (locks: IDBObjectStore) =>
  answer<Lock | undefined>(locks.get("passcode"))

/** Gives a CV saved by an older version what it lacks. */
const upgrade = (cv: Cv): Cv => ({
  ...cv,
  dismissed: (cv as Partial<Cv>).dismissed ?? [],
  advert: (cv as Partial<Cv>).advert ?? "",
  design: { ...designFor("ledger"), ...cv.design },
})

/** What is stored, as stored: every CV, or the one with this id. */
const readStored = (id?: string) =>
  run("readonly", async (cvs, locks) => {
    const [lock, stored] = await Promise.all([
      getLock(locks),
      answer<Stored[]>(cvs.getAll(id)),
    ])
    return { lock, stored }
  })

const openAll = (stored: Stored[], secret: Key | undefined) =>
  Promise.all(
    stored.map(async (item) => {
      if (!isSealed(item)) return upgrade(item)
      if (!secret) throw new LockedError()
      return upgrade(await unseal(secret, item))
    })
  )

async function read(id?: string) {
  if (memory) return [...memory.values()].filter((cv) => !id || cv.id === id)
  const { lock, stored } = await readStored(id)
  if (lock?.id !== key?.id) throw new LockedError()
  return openAll(stored, key)
}

export const loadCv = async (id: string) => (await read(id)).at(0)

export const listCvs = async () =>
  (await read()).sort((a, b) => b.updatedAt - a.updatedAt)

/** Saves them all, or none if there isn't room. */
export function saveCvs(cvs: Cv[]) {
  if (memory) {
    for (const cv of cvs) memory.set(cv.id, cv)
    return Promise.resolve()
  }
  const held = key
  const write = async () => {
    const stored: Stored[] = held
      ? await Promise.all(cvs.map((cv) => seal(held, cv)))
      : cvs
    await run("readwrite", async (store, locks) => {
      // Asked for all at once, in case the page is closing. A lock that isn't
      // the one these were written for undoes them.
      for (const item of stored) store.put(item)
      if ((await getLock(locks))?.id !== held?.id) throw new LockedError()
    })
  }
  const writing = write()
  lastWrite = writing
  return writing
}

export const saveCv = (cv: Cv) => saveCvs([cv])

export async function deleteCv(id: string) {
  if (memory) memory.delete(id)
  else await run("readwrite", (cvs) => answer(cvs.delete(id)))
}

export const hasPasscode = async () =>
  !memory && (await readStored("")).lock !== undefined

/** Whether the CVs here need a passcode this tab hasn't been given. */
export const isLocked = async () =>
  !memory && (await readStored("")).lock?.id !== key?.id

/** False if the passcode is wrong. */
export async function unlock(passcode: string) {
  const { lock } = await readStored("")
  const opened = lock && (await openLock(lock, passcode))
  if (lock && !opened) return false
  key = opened
  return true
}

/** Tells apart what was stored, to notice if another tab has since changed it. */
const fingerprint = (lock: Lock | undefined, stored: Stored[]) =>
  JSON.stringify([
    lock?.id,
    stored.map((item) => (isSealed(item) ? [...item.iv] : item)),
  ])

/**
 * Sets, changes or (with no `next`) removes the passcode, writing every CV
 * again to match. False if `current` is wrong.
 */
export async function changePasscode(
  next: string | undefined,
  current: string
) {
  const before = await readStored()
  const held = before.lock && (await openLock(before.lock, current))
  if (before.lock && !held) return false

  const cvs = await openAll(before.stored, held)
  const made = next ? await makeLock(next) : undefined
  const after: Stored[] = made
    ? await Promise.all(cvs.map((cv) => seal(made.key, cv)))
    : cvs

  await run("readwrite", async (store, locks) => {
    const [lock, stored] = await Promise.all([
      getLock(locks),
      answer<Stored[]>(store.getAll()),
    ])
    if (fingerprint(lock, stored) !== fingerprint(before.lock, before.stored))
      throw new Error("The CVs changed while their passcode was being changed")
    for (const item of after) store.put(item)
    if (made) locks.put(made.lock)
    else locks.delete("passcode")
  })
  key = made?.key
  tabs?.postMessage("lock")
  return true
}

/** For a forgotten passcode: nothing else can be done with what it locks. */
export async function eraseEverything() {
  await run("readwrite", async (cvs, locks) => {
    cvs.clear()
    await answer(locks.clear())
  })
  key = undefined
  tabs?.postMessage("lock")
}

/** Saves a new CV, and clears out any that were opened but never typed in. */
export async function createCv(template: TemplateId, person?: Partial<Person>) {
  for (const cv of await listCvs())
    if (!cvHasContent(cv) && !cv.advert) await deleteCv(cv.id)
  const cv = newCv(template)
  cv.person = { ...cv.person, ...person }
  await saveCv(cv)
  return cv
}

export async function duplicateCv(cv: Cv) {
  const copy = { ...cv, id: crypto.randomUUID(), updatedAt: Date.now() }
  await saveCv(copy)
  return copy
}
