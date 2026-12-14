import { cvHasContent, newCv } from "./model"
import type { Cv, Person } from "./model"
import { designFor } from "./design"
import type { TemplateId } from "./design"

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

/** Gives a CV saved by an older version what it lacks. */
const upgrade = (cv: Cv): Cv => ({
  ...cv,
  dismissed: (cv as Partial<Cv>).dismissed ?? [],
  advert: (cv as Partial<Cv>).advert ?? "",
  design: { ...designFor("ledger"), ...cv.design },
})

export async function loadCv(id: string) {
  const cv = await run<Cv | undefined>("readonly", (store) => store.get(id))
  return cv && upgrade(cv)
}

export const saveCv = (cv: Cv) => run("readwrite", (store) => store.put(cv))

/** Saves them all, or none if there isn't room. */
export const saveCvs = async (cvs: Cv[]) => {
  if (cvs.length)
    await run("readwrite", (store) => cvs.map((cv) => store.put(cv))[0])
}

export const deleteCv = (id: string) =>
  run("readwrite", (store) => store.delete(id))

export const listCvs = async () =>
  (await run<Cv[]>("readonly", (store) => store.getAll()))
    .map(upgrade)
    .sort((a, b) => b.updatedAt - a.updatedAt)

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
