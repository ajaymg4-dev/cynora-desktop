// Desk identity tests (plan §F2b). Run without Electron:
//   node --test cynora/electron/device.test.mjs

import assert from 'node:assert/strict'
import { test } from 'node:test'

import { deviceKey, hostOf, tokenKey } from './config.mjs'
import {
  describeMachine,
  ensureDeviceId,
  registerDevice,
  sendHeartbeat,
  startHeartbeat,
} from './device.mjs'

function memoryStore(seed = {}) {
  const data = { ...seed }
  return {
    data,
    async get(key) {
      return data[key] ?? null
    },
    async set(key, value) {
      data[key] = value
    },
  }
}

function jsonResponse(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async json() {
      return body
    },
  }
}

test('keys are namespaced per host so org-A cannot reach org-B', () => {
  assert.equal(tokenKey('a.example'), 'cynora_token:a.example')
  assert.equal(deviceKey('a.example'), 'cynora_device:a.example')
  assert.notEqual(deviceKey('a.example'), deviceKey('b.example'))
})

test('hostOf tolerates a missing or malformed url', () => {
  assert.equal(hostOf('https://brain.example:8000/x'), 'brain.example:8000')
  assert.equal(hostOf(''), '')
  assert.equal(hostOf('not a url'), '')
})

test('a device id is minted once and then reused', async () => {
  const store = memoryStore()
  const first = await ensureDeviceId(store, 'https://brain.example')
  const second = await ensureDeviceId(store, 'https://brain.example')
  assert.equal(first, second)
  assert.match(first, /^[0-9a-f-]{36}$/)
})

test('a different brain host gets a different device id', async () => {
  const store = memoryStore()
  const a = await ensureDeviceId(store, 'https://a.example')
  const b = await ensureDeviceId(store, 'https://b.example')
  assert.notEqual(a, b)
})

test('an unresolvable brain url is refused rather than silently defaulted', async () => {
  await assert.rejects(() => ensureDeviceId(memoryStore(), ''), /brain host/)
})

test('the machine profile carries only what F2b.4 permits', () => {
  const profile = describeMachine({
    hostname: 'ward-laptop',
    platform: 'linux',
    osVersion: '6.17.9',
    arch: 'x64',
    appVersion: '1.0.2',
    cpuCount: 8,
    totalMemory: 8 * 1024 * 1024 * 1024,
    locale: 'en-GB',
    timezone: 'Europe/London',
  })
  assert.deepEqual(Object.keys(profile).sort(), [
    'app_version', 'arch', 'cpu_count', 'device_name', 'locale',
    'os_version', 'platform', 'runtime_version', 'timezone', 'total_memory_mb',
  ])
  assert.equal(profile.total_memory_mb, 8192)
  // The never-collected column has no representation at all.
  for (const forbidden of ['granted_roots', 'files', 'clipboard', 'windows', 'history']) {
    assert.equal(profile[forbidden], undefined)
  }
})

test('registration returns the device-bound token', async () => {
  let seen = null
  const fetchImpl = async (url, init) => {
    seen = { url, init, body: JSON.parse(init.body) }
    return jsonResponse(200, {
      device: { device_id: 'dev-1', online: true },
      access_token: 'bound-token',
    })
  }
  const out = await registerDevice({
    fetchImpl,
    brainUrl: 'https://brain.example/',
    token: 'plain-token',
    deviceId: 'dev-1',
    machine: describeMachine({ platform: 'linux', cpuCount: 4, totalMemory: 0 }),
  })
  assert.equal(out.token, 'bound-token')
  assert.equal(seen.url, 'https://brain.example/api/desktop/devices/register')
  assert.equal(seen.init.headers.authorization, 'Bearer plain-token')
  assert.equal(seen.body.device_id, 'dev-1')
})

test('a failed registration is reported, not swallowed', async () => {
  const fetchImpl = async () => jsonResponse(400, { detail: 'device_id is required' })
  await assert.rejects(
    () => registerDevice({ fetchImpl, brainUrl: 'https://b', token: 't', deviceId: '' }),
    /registration failed \(400\)/
  )
})

test('a heartbeat sends counts and the device header, never paths', async () => {
  let body = null
  let headers = null
  const fetchImpl = async (_url, init) => {
    body = JSON.parse(init.body)
    headers = init.headers
    return jsonResponse(200, { ok: true })
  }
  await sendHeartbeat({
    fetchImpl,
    brainUrl: 'https://brain.example',
    token: 'bound-token',
    deviceId: 'dev-1',
    grantedRootCount: 3,
    activeSessions: 2,
  })
  assert.equal(headers['x-cynora-device'], 'dev-1')
  assert.equal(body.granted_root_count, 3)
  assert.equal(body.active_sessions, 2)
  assert.deepEqual(Object.keys(body).sort(), [
    'active_sessions', 'app_version', 'brain_reachable', 'device_id', 'granted_root_count',
  ])
})

test('a non-numeric root count cannot smuggle a path through', async () => {
  let body = null
  const fetchImpl = async (_url, init) => {
    body = JSON.parse(init.body)
    return jsonResponse(200, { ok: true })
  }
  await sendHeartbeat({
    fetchImpl,
    brainUrl: 'https://b',
    token: 't',
    deviceId: 'd',
    grantedRootCount: '/home/clinician/Documents',
  })
  assert.equal(body.granted_root_count, 0)
})

test('revocation is distinguishable from a transport failure', async () => {
  const fetchImpl = async () => jsonResponse(403, { detail: 'This device has been revoked.' })
  await assert.rejects(
    () => sendHeartbeat({ fetchImpl, brainUrl: 'https://b', token: 't', deviceId: 'd' }),
    (err) => err.revoked === true && /revoked/.test(err.message)
  )
})

test('the presence loop signs the desk out when the device is revoked', async () => {
  let revoked = null
  let tick = null
  const stop = startHeartbeat({
    fetchImpl: async () => jsonResponse(403, { detail: 'This device has been revoked.' }),
    brainUrl: 'https://b',
    token: 't',
    deviceId: 'd',
    onRevoked: (err) => {
      revoked = err
    },
    setIntervalImpl: (fn) => {
      tick = fn
      return { unref() {} }
    },
    clearIntervalImpl: () => {},
  })
  await tick()
  stop()
  assert.ok(revoked?.revoked)
})
