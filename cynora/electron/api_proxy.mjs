// The brain API proxy (plan §F2.3, ADR 0003).
//
// Ported from brain:desktop/electron/api-proxy.mjs, with one deliberate
// transport difference. The brain desk serves its renderer from an `app://`
// scheme and can therefore intercept same-origin `/api` fetches with
// `protocol.handle`. Eigent's renderer loads from the Vite dev server in dev
// and `file://` in production, so there is no origin to intercept: the same
// forwarding logic is reached over IPC instead (`cynora:api-fetch`).
//
// What survives the port is the part that matters. The renderer never sees the
// token: the Authorization header is attached here, in the main process, from
// the OS keychain, namespaced per host. That kills the same three problems the
// brain's version does — CORS, mixed content, and a renderer that could leak a
// JWT — and it adds a fourth guarantee: a compromised page cannot read the
// credential it is spending.

import { hostOf } from './config.mjs'

// Headers a renderer must never be able to set on a forwarded request. `host`
// and `origin` belong to the app's own scheme; `authorization` is ours to
// attach and must not be spoofable from the renderer.
const STRIPPED_REQUEST_HEADERS = new Set([
  'host',
  'origin',
  'referer',
  'authorization',
  'content-length',
  'connection',
])

function sanitizeHeaders(headers = {}) {
  const out = {}
  for (const [key, value] of Object.entries(headers)) {
    if (value == null) continue
    if (STRIPPED_REQUEST_HEADERS.has(key.toLowerCase())) continue
    out[key] = String(value)
  }
  return out
}

/**
 * Forward one renderer API call to the configured brain server.
 *
 * Dependencies are injected so this is testable without an Electron runtime:
 * `fetchImpl` is `net.fetch` in the app, `getToken` is the keystore reader,
 * `getServerUrl` the connection manager's getter.
 *
 * @returns {Promise<{status: number, headers: Record<string,string>, body: string, ok: boolean}>}
 */
export async function forwardApiRequest({
  fetchImpl,
  getServerUrl,
  getToken,
  getDeviceId,
  method = 'GET',
  path = '/',
  headers = {},
  body,
}) {
  const serverUrl = (getServerUrl?.() || '').replace(/\/$/, '')
  if (!serverUrl) {
    return jsonResult(502, { detail: 'No Cynora server configured' })
  }

  const target = `${serverUrl}${path.startsWith('/') ? path : `/${path}`}`
  const outHeaders = sanitizeHeaders(headers)

  const host = hostOf(serverUrl)
  const token = host ? await getToken?.(host) : null
  if (token) outHeaders['Authorization'] = `Bearer ${token}`

  // Every call from a desk carries its device id (§F2b.3); the brain validates
  // it against the JWT binding, so a copied token fails.
  const deviceId = host ? await getDeviceId?.(host) : null
  if (deviceId) outHeaders['X-Cynora-Device'] = deviceId

  const hasBody = method !== 'GET' && method !== 'HEAD' && body != null
  if (hasBody && !Object.keys(outHeaders).some((k) => k.toLowerCase() === 'content-type')) {
    outHeaders['Content-Type'] = 'application/json'
  }

  try {
    const upstream = await fetchImpl(target, {
      method,
      headers: outHeaders,
      body: hasBody ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
      redirect: 'manual', // never follow — OAuth redirects are handled by oauth.mjs
    })
    const text = await upstream.text()
    return {
      ok: upstream.status < 400,
      status: upstream.status,
      headers: collectHeaders(upstream.headers),
      body: text,
    }
  } catch (err) {
    return jsonResult(502, {
      detail: `Cynora server unreachable: ${err?.message || String(err)}`,
    })
  }
}

function collectHeaders(headers) {
  const out = {}
  if (!headers) return out
  if (typeof headers.forEach === 'function') {
    headers.forEach((value, key) => {
      out[String(key).toLowerCase()] = value
    })
  }
  return out
}

function jsonResult(status, payload) {
  return {
    ok: false,
    status,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  }
}
