// Tests for the F2.2 sign-in path. Run with:
//   node --test cynora/electron/
//
// The properties worth asserting are the security ones: the token that ends up
// in the keychain is the *device-bound* one, sign-out removes it, and a failure
// to enrol degrades to an unbound session rather than to no session at all.

import assert from 'node:assert/strict'
import { test } from 'node:test'

import { authenticate, fetchIdentity, restoreSession, signIn, signOut } from './session.mjs'

const BRAIN = 'http://brain.local'
const IDENTITY = { id: 'u1', email: 'nurse@ward.nhs', organization_id: 'org1' }

function makeStore(initial = {}) {
  const data = { ...initial }
  return {
    data,
    get: async (k) => data[k] ?? null,
    set: async (k, v) => {
      data[k] = v
    },
    getToken: async (host) => data[`token:${host}`] ?? null,
    setToken: async (host, t) => {
      data[`token:${host}`] = t
    },
    clearToken: async (host) => {
      delete data[`token:${host}`]
    },
  }
}

function jsonResponse(status, body) {
  return {
    ok: status < 400,
    status,
    json: async () => body,
  }
}

/** A fetch double that routes on URL suffix and records every call. */
function makeFetch(routes) {
  const calls = []
  const impl = async (url, options = {}) => {
    calls.push({ url, options })
    for (const [suffix, responder] of Object.entries(routes)) {
      if (url.endsWith(suffix) || url.includes(suffix)) {
        return typeof responder === 'function' ? responder(url, options) : responder
      }
    }
    return jsonResponse(404, { detail: 'no route' })
  }
  impl.calls = calls
  return impl
}

test('authenticate returns the access token', async () => {
  const fetchImpl = makeFetch({
    '/api/auth/login': jsonResponse(200, { access_token: 'tok-1' }),
  })
  const token = await authenticate({
    fetchImpl,
    brainUrl: BRAIN,
    path: '/login',
    payload: { email: 'a@b.c', password: 'x' },
  })
  assert.equal(token, 'tok-1')
})

test('authenticate surfaces the brain detail message on a 401', async () => {
  const fetchImpl = makeFetch({
    '/api/auth/login': jsonResponse(401, { detail: 'Invalid email or password' }),
  })
  await assert.rejects(
    authenticate({ fetchImpl, brainUrl: BRAIN, path: '/login', payload: {} }),
    /Invalid email or password/
  )
})

test('authenticate refuses when no server is configured', async () => {
  await assert.rejects(
    authenticate({ fetchImpl: makeFetch({}), brainUrl: '', path: '/login', payload: {} }),
    /No Cynora server configured/
  )
})

test('signIn stores the DEVICE-BOUND token, not the sign-in token', async () => {
  const store = makeStore()
  const fetchImpl = makeFetch({
    '/api/auth/login': jsonResponse(200, { access_token: 'signin-token' }),
    '/api/desktop/devices/register': jsonResponse(200, {
      access_token: 'bound-token',
      device: { device_id: 'd1' },
    }),
    '/api/auth/me': jsonResponse(200, IDENTITY),
  })

  const result = await signIn({
    fetchImpl,
    store,
    brainUrl: BRAIN,
    path: '/login',
    payload: { email: 'a@b.c', password: 'x' },
  })

  assert.equal(result.deviceBound, true)
  assert.deepEqual(result.identity, IDENTITY)
  assert.equal(store.data['token:brain.local'], 'bound-token')
  assert.notEqual(store.data['token:brain.local'], 'signin-token')
})

test('signIn degrades to an unbound session when enrolment fails, and says so', async () => {
  const store = makeStore()
  const fetchImpl = makeFetch({
    '/api/auth/login': jsonResponse(200, { access_token: 'signin-token' }),
    '/api/desktop/devices/register': jsonResponse(500, { detail: 'registry down' }),
    '/api/auth/me': jsonResponse(200, IDENTITY),
  })

  const result = await signIn({ fetchImpl, store, brainUrl: BRAIN, path: '/login', payload: {} })

  assert.equal(result.deviceBound, false)
  assert.match(result.bindingError, /Device registration failed/)
  assert.equal(store.data['token:brain.local'], 'signin-token')
})

test('signIn clears the credential if the fresh token is rejected', async () => {
  const store = makeStore()
  const fetchImpl = makeFetch({
    '/api/auth/login': jsonResponse(200, { access_token: 'signin-token' }),
    '/api/desktop/devices/register': jsonResponse(200, { access_token: 'bound-token' }),
    '/api/auth/me': jsonResponse(401, { detail: 'nope' }),
  })

  await assert.rejects(
    signIn({ fetchImpl, store, brainUrl: BRAIN, path: '/login', payload: {} }),
    /rejected immediately after sign-in/
  )
  assert.equal(store.data['token:brain.local'], undefined)
})

test('signIn reuses one device id across sign-ins on the same machine', async () => {
  const store = makeStore()
  const fetchImpl = makeFetch({
    '/api/auth/login': jsonResponse(200, { access_token: 'signin-token' }),
    '/api/desktop/devices/register': jsonResponse(200, { access_token: 'bound-token' }),
    '/api/auth/me': jsonResponse(200, IDENTITY),
  })

  const first = await signIn({ fetchImpl, store, brainUrl: BRAIN, path: '/login', payload: {} })
  const second = await signIn({ fetchImpl, store, brainUrl: BRAIN, path: '/login', payload: {} })
  assert.equal(first.deviceId, second.deviceId)
})

test('the enrolment request carries no path-shaped field (privacy boundary)', async () => {
  const store = makeStore()
  const fetchImpl = makeFetch({
    '/api/auth/login': jsonResponse(200, { access_token: 't' }),
    '/api/desktop/devices/register': jsonResponse(200, { access_token: 't2' }),
    '/api/auth/me': jsonResponse(200, IDENTITY),
  })
  await signIn({ fetchImpl, store, brainUrl: BRAIN, path: '/login', payload: {} })

  const enrol = fetchImpl.calls.find((c) => c.url.includes('/devices/register'))
  const body = JSON.parse(enrol.options.body)
  for (const key of Object.keys(body)) {
    assert.ok(
      !/path|root|file|dir/i.test(key),
      `enrolment payload must not carry a path-shaped field, found ${key}`
    )
  }
})

test('fetchIdentity returns null rather than throwing on a rejected token', async () => {
  const fetchImpl = makeFetch({ '/api/auth/me': jsonResponse(401, {}) })
  assert.equal(await fetchIdentity({ fetchImpl, brainUrl: BRAIN, token: 'bad' }), null)
})

test('restoreSession returns null when the keychain is empty', async () => {
  const fetchImpl = makeFetch({ '/api/auth/me': jsonResponse(200, IDENTITY) })
  assert.equal(await restoreSession({ fetchImpl, store: makeStore(), brainUrl: BRAIN }), null)
})

test('restoreSession revives a stored session and attaches the device header', async () => {
  const store = makeStore({ 'token:brain.local': 'bound-token' })
  const fetchImpl = makeFetch({ '/api/auth/me': jsonResponse(200, IDENTITY) })
  const session = await restoreSession({ fetchImpl, store, brainUrl: BRAIN })
  assert.deepEqual(session.identity, IDENTITY)
  const me = fetchImpl.calls.at(-1)
  assert.equal(me.options.headers['x-cynora-device'], session.deviceId)
})

test('signOut removes the credential from this machine', async () => {
  const store = makeStore({ 'token:brain.local': 'bound-token' })
  const result = await signOut({ store, brainUrl: BRAIN })
  assert.deepEqual(result, { cleared: true })
  assert.equal(store.data['token:brain.local'], undefined)
})
