const SHARED = {
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
  "cross-origin-opener-policy": "same-origin",
  "cross-origin-resource-policy": "same-origin",
}

/**
 * The promise that a CV never leaves the device, enforced by the browser:
 * nothing may connect anywhere but this site, which has nowhere to send one.
 * wasm-unsafe-eval is for the PDF layout engine and allows WebAssembly only.
 * data: lets that engine read its own code, and goes nowhere.
 */
const policy = (script: string) =>
  [
    "default-src 'none'",
    `script-src ${script}`,
    "worker-src 'self'",
    "connect-src 'self' data:",
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'",
    "img-src 'self' blob: data:",
    "manifest-src 'self'",
    "form-action 'none'",
    "base-uri 'none'",
    "frame-ancestors 'none'",
  ].join("; ")

export const pageHeaders = (nonce: string) => ({
  ...SHARED,
  "content-security-policy": policy(`'self' 'nonce-${nonce}'`),
  "permissions-policy":
    "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
})

export const ASSET_HEADERS = {
  ...SHARED,
  "content-security-policy": policy("'self' 'wasm-unsafe-eval'"),
}
