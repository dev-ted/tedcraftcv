import { createMiddleware, createStart } from "@tanstack/react-start"
import { pageHeaders } from "@/lib/security"

const security = createMiddleware().server(async ({ next }) => {
  const nonce = btoa(
    String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16)))
  )
  const result = await next({ context: { nonce } })
  // Vite's dev server needs connections and scripts the policy forbids.
  if (import.meta.env.PROD)
    for (const [name, value] of Object.entries(pageHeaders(nonce)))
      result.response.headers.set(name, value)
  return result
})

export const startInstance = createStart(() => ({
  requestMiddleware: [security],
}))
