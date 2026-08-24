// Sign-in, sign-out and identity for a Cynora desk (plan §F2.2).
//
// The rule this module exists to enforce: **the token never reaches the
// renderer.** The renderer posts credentials to the main process, the main
// process exchanges them with the brain, and the resulting JWT goes straight
// into the OS keychain (`keystore.mjs`, namespaced `cynora_token:<host>`).
// What comes back to the renderer is the identity — email, name, org — and
// never the credential. `localStorage` is not involved at any point, so a
// compromised page has nothing to read and an XSS cannot exfiltrate a session.
//
// Sign-in is two steps, not one: authenticate, then enrol the device (§F2b.1).
// Enrollment swaps the plain sign-in token for a *device-bound* one, so what
// ends up in the keychain is a token that is useless on another machine. If
// enrollment fails the plain token is still stored — the desk works, it is just
// not yet bound — and the failure is reported so the UI can say so.

import { hostOf } from './config.mjs'
import { describeMachine, ensureDeviceId, registerDevice } from './device.mjs'

function trimSlash(url) {
  return String(url || '').replace(/\/$/, '')
}

async function readJson(response) {
  try {
    return await response.json()
  } catch {
    return {}
  }
}

function authError(status, payload, fallback) {
  const detail = payload?.detail
  const message =
    typeof detail === 'string'
      ? detail
      : Array.isArray(detail) && detail[0]?.msg
        ? detail[0].msg
        : fallback
  const error = new Error(message)
  error.status = status
  return error
}

/**
 * Exchange credentials with the brain. `path` is one of the brain's auth
 * routes; `payload` is that route's request body.
 *
 * @returns {Promise<string>} the access token
 */
export async function authenticate({ fetchImpl, brainUrl, path, payload }) {
  const base = trimSlash(brainUrl)
  if (!base) throw new Error('No Cynora server configured')
  const response = await fetchImpl(`${base}/api/auth${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const body = await readJson(response)
  if (!response.ok) {
    throw authError(response.status, body, 'Sign-in failed. Check your details and try again.')
  }
  const token = body?.access_token
  if (!token) throw authError(500, body, 'The server did not return a session token.')
  return token
}

/** Who the stored token belongs to. Returns null when there is no valid session. */
export async function fetchIdentity({ fetchImpl, brainUrl, token, deviceId }) {
  const base = trimSlash(brainUrl)
  if (!base || !token) return null
  const headers = { authorization: `Bearer ${token}` }
  if (deviceId) headers['x-cynora-device'] = deviceId
  const response = await fetchImpl(`${base}/api/auth/me`, { headers })
  if (!response.ok) return null
  return await readJson(response)
}

/**
 * The whole sign-in: authenticate → enrol the device → persist to the keychain
 * → return the identity. Nothing here returns the token to its caller's caller;
 * the IPC layer that wraps this passes on `identity` only.
 */
export async function signIn({
  fetchImpl,
  store,
  brainUrl,
  path,
  payload,
  machine,
}) {
  const base = trimSlash(brainUrl)
  const host = hostOf(base)
  if (!host) throw new Error('The Cynora server URL is not a valid address.')

  const signInToken = await authenticate({ fetchImpl, brainUrl: base, path, payload })

  const deviceId = await ensureDeviceId(store, base)
  let token = signInToken
  let device = null
  let bindingError = null
  try {
    const enrolled = await registerDevice({
      fetchImpl,
      brainUrl: base,
      token: signInToken,
      deviceId,
      machine: machine ?? describeMachine(),
    })
    token = enrolled.token || signInToken
    device = enrolled.device ?? null
  } catch (err) {
    // A desk that cannot enrol is still a desk. Store the unbound token, but
    // say so — an unbound session is a weaker session and support needs to
    // know which one a user is on.
    bindingError = String(err?.message || err)
  }

  await store.setToken(host, token)

  const identity = await fetchIdentity({ fetchImpl, brainUrl: base, token, deviceId })
  if (!identity) {
    await store.clearToken(host)
    throw new Error('The session token was rejected immediately after sign-in.')
  }

  return { identity, device, deviceId, deviceBound: !bindingError, bindingError }
}

/** Restore a session from the keychain on launch. Null when signed out. */
export async function restoreSession({ fetchImpl, store, brainUrl }) {
  const base = trimSlash(brainUrl)
  const host = hostOf(base)
  if (!host) return null
  const token = await store.getToken(host)
  if (!token) return null
  const deviceId = await ensureDeviceId(store, base)
  const identity = await fetchIdentity({ fetchImpl, brainUrl: base, token, deviceId })
  if (!identity) return null
  return { identity, deviceId }
}

/**
 * Sign out: drop the credential from this machine.
 *
 * It does **not** call `DELETE /api/desktop/devices/{id}` — that route is the
 * admin *revocation* path (`require_admin`), so a clinician signing out of
 * their own laptop would get a 403 for their trouble. The registry learns the
 * desk is gone the way it learns about any absent desk: the 60 s heartbeat
 * stops and presence goes offline (§F2b.2). The device row survives, which is
 * what makes the next sign-in on this machine an update rather than a
 * duplicate (§F2b.6).
 */
export async function signOut({ store, brainUrl }) {
  const host = hostOf(trimSlash(brainUrl))
  if (!host) return { cleared: false }
  await store.clearToken(host)
  return { cleared: true }
}
