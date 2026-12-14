/*
 * Keeps a copy of the app itself, so it opens without internet. It holds this
 * site's own files and never anything a person wrote: those requests don't
 * exist. scripts/offline.ts fills in the two lists below at build time.
 */
const VERSION = "__VERSION__"
/** Their names change whenever their contents do. */
const ASSETS = __ASSETS__
const OTHER_FILES = __OTHER_FILES__
/** No CV is ever in a page as it is served, so one works for every address. */
const PAGES = ["/", "/app"]

const PREFIX = "tedcraftcv-app-"
const CACHE = PREFIX + VERSION
/** On a very weak signal, the saved copy is better than a long wait. */
const LONGEST_WAIT = 4000

async function get(url, cache) {
  const response = await fetch(url, { cache, priority: "low" })
  if (!response.ok) throw new Error(`${url} answered ${response.status}`)
  return response
}

/** All of it or none of it: a copy with a file missing would fail later, offline. */
async function saveCopy() {
  const cache = await caches.open(CACHE)
  await Promise.all([
    ...ASSETS.map(async (url) =>
      // Unchanged since the last version, so not worth anyone's data.
      cache.put(url, (await caches.match(url)) ?? (await get(url, "default")))
    ),
    ...OTHER_FILES.map(async (url) =>
      cache.put(url, await get(url, "no-cache"))
    ),
    ...PAGES.map(async (url) => {
      const page = await get(url, "no-cache")
      const needs = (await page.clone().text()).match(/\/assets\/[\w.~-]+/g)
      if (needs?.some((asset) => !ASSETS.includes(asset)))
        throw new Error("This page belongs to another version")
      await cache.put(url, page)
    }),
  ])
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    saveCopy().catch(async (error) => {
      await caches.delete(CACHE)
      throw error
    })
  )
})

// This runs once no tab uses the version before, so none loses its files.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith(PREFIX) && name !== CACHE) await caches.delete(name)
      await self.clients.claim()
    })()
  )
})

/** The newest page if it can be had, so a fix reaches everyone who is online. */
async function openPage(request) {
  const cache = await caches.open(CACHE)
  const saved = await cache.match(
    new URL(request.url).pathname === "/" ? "/" : "/app"
  )
  if (!saved) return fetch(request)
  const giveUp = new AbortController()
  const timer = setTimeout(() => giveUp.abort(), LONGEST_WAIT)
  try {
    const response = await fetch(request, { signal: giveUp.signal })
    return response.status < 500 ? response : saved
  } catch {
    return saved
  } finally {
    clearTimeout(timer)
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event
  const { origin, pathname } = new URL(request.url)
  if (origin !== self.location.origin || request.method !== "GET") return
  if (request.mode === "navigate") event.respondWith(openPage(request))
  else if (ASSETS.includes(pathname) || OTHER_FILES.includes(pathname))
    event.respondWith(
      caches
        .open(CACHE)
        .then((cache) => cache.match(pathname))
        .then((saved) => saved ?? fetch(request))
    )
})
