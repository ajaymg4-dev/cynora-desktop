// Resolved configuration shared across the Cynora main-process modules.
// Ported from brain:desktop/electron/config.mjs (plan §2) — the token and the
// device id are persisted by the OS keychain (safeStorage) and namespaced per
// host, so a user can never send org-A's JWT to org-B's server.

export const OAUTH_SCHEME = 'cynora' // cynora://oauth/... connector redirects
export const TOKEN_NAMESPACE = 'cynora_token' // cynora_token:<host>
export const DEVICE_NAMESPACE = 'cynora_device' // cynora_device:<host>

/** Namespaced keychain key for a given server host. */
export function tokenKey(host) {
  return `${TOKEN_NAMESPACE}:${host}`
}

/** Namespaced keychain key for this machine's device id on a given server. */
export function deviceKey(host) {
  return `${DEVICE_NAMESPACE}:${host}`
}

/** Host portion of a configured brain URL, used to namespace both keys. */
export function hostOf(brainUrl) {
  if (!brainUrl) return ''
  try {
    return new URL(brainUrl).host
  } catch {
    return ''
  }
}
