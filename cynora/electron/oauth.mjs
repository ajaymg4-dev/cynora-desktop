// Connector OAuth callbacks. Ported from brain:desktop/electron/oauth.mjs (§F2.3).
//
// In a browser, connector OAuth redirects land on the brain's own redirect base
// (`connector_oauth_redirect_base` in the brain's config). A desk has no such
// origin, so the redirect is pointed at the `cynora://` scheme instead
// (registered by the app as a deep link). This module is the exchange half:
// the scheme handler in the main process hands the provider and query string
// here, and this forwards them to the brain — with the token attached in the
// main process, never in the page that started the flow.

import { hostOf } from './config.mjs'

export const OAUTH_CALLBACK_PATH = '/api/sources/oauth/desktop-callback'

/**
 * Exchange an OAuth redirect (provider + query params) against the brain.
 * Returns the brain's JSON response (e.g. the connected source row).
 */
export async function exchangeOAuthRedirect({
  fetchImpl,
  getServerUrl,
  getToken,
  provider,
  searchParams,
}) {
  const serverUrl = String(getServerUrl?.() || '').replace(/\/$/, '')
  if (!serverUrl) throw new Error('No Cynora server configured for OAuth exchange')

  const host = hostOf(serverUrl)
  const token = host ? await getToken(host) : null
  const qs = new URLSearchParams(searchParams).toString()
  const target = `${serverUrl}${OAUTH_CALLBACK_PATH}?provider=${encodeURIComponent(provider)}${
    qs ? `&${qs}` : ''
  }`

  const headers = {}
  if (token) headers.authorization = `Bearer ${token}`

  const resp = await fetchImpl(target, { headers })
  let body = {}
  try {
    body = await resp.json()
  } catch {
    body = {}
  }
  return { status: resp.status, ok: resp.ok, body }
}

/**
 * Parse a `cynora://oauth/callback?provider=…&code=…` deep link into the parts
 * `exchangeOAuthRedirect` needs. Returns null for links that are not ours.
 */
export function parseOAuthDeepLink(rawUrl) {
  let url
  try {
    url = new URL(rawUrl)
  } catch {
    return null
  }
  if (url.protocol !== 'cynora:') return null
  if (!`${url.hostname}${url.pathname}`.includes('oauth')) return null

  const searchParams = {}
  for (const [key, value] of url.searchParams.entries()) {
    if (key === 'provider') continue
    searchParams[key] = value
  }
  const provider = url.searchParams.get('provider')
  if (!provider) return null
  return { provider, searchParams }
}
