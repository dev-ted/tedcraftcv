import { cvHasContent, newCv } from "./model"
import type { Cv } from "./model"

const DB = "tedcraftcv"
const STORE = "cvs"

let db: Promise<IDBDatabase> | undefined

function open() {
  db ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB, 1)
    request.onupgradeneeded = () =>
      request.result.createObjectStore(STORE, { keyPath: "id" })
    request.onsuccess = () => {
      // Browsers can close the connection on their own, such as when site data is cleared.
      request.result.onclose = () => (db = undefined)
      resolve(request.result)
    }
    request.onerror = () => reject(request.error)
  }).catch((error: unknown) => {
    db = undefined
    throw error
  })
  return db
}

async function run<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>
) {
  const transaction = (await open()).transaction(STORE, mode)
  const request = action(transaction.objectStore(STORE))
  return new Promise<T>((resolve, reject) => {
    // "complete", not "success": a full disk can still undo a write that succeeded.
    transaction.oncomplete = () => resolve(request.result)
    transaction.onabort = () => reject(transaction.error)
    transaction.onerror = () => reject(transaction.error)
  })
}

export const loadCv = (id: string) =>
  run<Cv | undefined>("readonly", (store) => store.get(id))

export const saveCv = (cv: Cv) => run("readwrite", (store) => store.put(cv))

export const deleteCv = (id: string) =>
  run("readwrite", (store) => store.delete(id))

export const listCvs = async () =>
  (await run<Cv[]>("readonly", (store) => store.getAll())).sort(
    (a, b) => b.updatedAt - a.updatedAt
  )

/** Reuses a CV nobody has typed in yet, so "New CV" doesn't pile up empty ones. */
export async function createCv() {
  const untouched = (await listCvs()).find((cv) => !cvHasContent(cv))
  if (untouched) return untouched
  const cv = newCv()
  await saveCv(cv)
  return cv
}

export async function duplicateCv(cv: Cv) {
  const copy = { ...cv, id: crypto.randomUUID(), updatedAt: Date.now() }
  await saveCv(copy)
  return copy
}
