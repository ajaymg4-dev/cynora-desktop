// Desk identity and presence (plan §F2b).
//
// The desk generates a device_id once, stores it in the OS keychain beside the
// token, and registers it with the brain. Registration returns a *device-bound*
// token: from then on a token copied to another machine is rejected, which is
// the point of doing this at F2 rather than later.
//
// The privacy boundary in §F2b.4 is enforced at the source. This module builds
// the enrollment and heartbeat payloads, and the only path-derived value it can
// ever send is a *count* of granted roots. There is deliberately no code path
// here that reads a file name, a path, screen contents or browsing history.

import { randomUUID } from 'node:crypto'
import os from 'node:os'

import { deviceKey, hostOf } from './config.mjs'

export const HEARTBEAT_INTERVAL_MS = 60_000

/**
 * The machine profile the brain is allowed to know (§F2b.4, left column).
 * Injectable so it can be asserted in tests without an Electron runtime.
 */
export function describeMachine(env = {}) {
  const platform = env.platform ?? os.platform()
  return {
    device_name: env.hostname ?? os.hostname(),
    platform,
    os_version: env.osVersion ?? os.release(),
    arch: env.arch ?? os.arch(),
    app_version: env.appVersion ?? '',
    runtime_version: env.runtimeVersion ?? '',
    cpu_count: env.cpuCount ?? os.cpus().length,
    total_memory_mb: Math.round((env.totalMemory ?? os.totalmem()) / (1024 * 1024)),
    locale: env.locale ?? Intl.DateTimeFormat().resolvedOptions().locale ?? '',
    timezone: env.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? '',
  }
}

/** Read the device id for this brain host, minting and persisting one if absent. */
export async function ensureDeviceId(store, brainUrl) {
  const host = hostOf(brainUrl)
  if (!host) throw new Error('Cannot resolve the brain host; is the server URL set?')
  const key = deviceKey(host)
  const existing = await store.get(key)
  if (existing) return existing
  const generated = randomUUID()
  await store.set(key, generated)
  return generated
}

/**
 * Enrol this desk. Returns { device, token } — the token is device-bound and
 * replaces the plain sign-in token for every later call.
 */
export async function registerDevice({ fetchImpl, brainUrl, token, deviceId, machine }) {
  const response = await fetchImpl(`${trimSlash(brainUrl)}/api/desktop/devices/register`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ device_id: deviceId, ...(machine ?? describeMachine()) }),
  })
  if (!response.ok) {
    throw new Error(`Device registration failed (${response.status})`)
  }
  const payload = await response.json()
  return { device: payload.device, token: payload.access_token }
}

/**
 * One heartbeat. `grantedRootCount` is a number by construction — this
 * signature is the reason a path cannot leak through presence.
 */
export async function sendHeartbeat({
  fetchImpl,
  brainUrl,
  token,
  deviceId,
  appVersion = '',
  activeSessions = 0,
  brainReachable = true,
  grantedRootCount = 0,
}) {
  const response = await fetchImpl(`${trimSlash(brainUrl)}/api/desktop/devices/heartbeat`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${token}`,
      'x-cynora-device': deviceId,
    },
    body: JSON.stringify({
      device_id: deviceId,
      app_version: appVersion,
      active_sessions: Number(activeSessions) || 0,
      brain_reachable: Boolean(brainReachable),
      granted_root_count: Number(grantedRootCount) || 0,
    }),
  })
  // 403 means revoked or rebound: the caller must sign the desk out rather
  // than retry, so it is reported distinctly from a transport failure.
  if (response.status === 403) {
    const detail = await safeDetail(response)
    const error = new Error(detail || 'This device has been revoked.')
    error.revoked = true
    throw error
  }
  return response.ok
}

/** Start the 60 s presence loop. Returns a stop function. */
export function startHeartbeat(options) {
  const { onRevoked, intervalMs = HEARTBEAT_INTERVAL_MS, setIntervalImpl = setInterval,
    clearIntervalImpl = clearInterval } = options
  const timer = setIntervalImpl(async () => {
    try {
      await sendHeartbeat({ ...options, ...(options.state?.() ?? {}) })
    } catch (err) {
      if (err.revoked && typeof onRevoked === 'function') onRevoked(err)
    }
  }, intervalMs)
  if (typeof timer?.unref === 'function') timer.unref()
  return () => clearIntervalImpl(timer)
}

function trimSlash(url) {
  return String(url ?? '').replace(/\/$/, '')
}

async function safeDetail(response) {
  try {
    const body = await response.json()
    return body?.detail ?? ''
  } catch {
    return ''
  }
}
