// Tests for the main-process API proxy (§F2.3, ADR 0003).
//
// The load-bearing claims: the token is attached here and cannot be spoofed
// from the renderer, the device header rides along, and an unreachable brain
// produces a legible 502 rather than an exception the renderer must catch.

import assert from 'node:assert/strict'
import { test } from 'node:test'

import { forwardApiRequest } from './api_proxy.mjs'

const BRAIN = 'http://brain.local'

function makeFetch(handler) {
  const calls = []
  const impl = async (url, options) => {
    calls.push({ url, options })
    return (
      handler?.(url, options) ?? {
        status: 200,
        headers: new Map([['content-type', 'application/json']]),
        text: async () => '{"ok":true}',
      }
    )
  }
  impl.calls = calls
  return impl
}

const deps = (overrides = {}) => ({
  fetchImpl: makeFetch(),
  getServerUrl: () => BRAIN,
  getToken: async () => 'jwt-123',
  getDeviceId: async () => 'device-abc',
  ...overrides,
})

test('attaches the keychain token and the device header', async () => {
  const d = deps()
  await forwardApiRequest({ ...d, method: 'GET', path: '/api/documents' })
  const { url, options } = d.fetchImpl.calls[0]
  assert.equal(url, 'http://brain.local/api/documents')
  assert.equal(options.headers.Authorization, 'Bearer jwt-123')
  assert.equal(options.headers['X-Cynora-Device'], 'device-abc')
})

test('a renderer-supplied Authorization header cannot override the keychain token', async () => {
  const d = deps()
  await forwardApiRequest({
    ...d,
    method: 'GET',
    path: '/api/documents',
    headers: { Authorization: 'Bearer stolen', authorization: 'Bearer also-stolen' },
  })
  const sent = d.fetchImpl.calls[0].options.headers
  assert.equal(sent.Authorization, 'Bearer jwt-123')
  assert.equal(sent.authorization, undefined)
})

test('drops host/origin/referer so the brain sees a clean forwarded request', async () => {
  const d = deps()
  await forwardApiRequest({
    ...d,
    path: '/api/x',
    headers: { host: 'evil', Origin: 'file://', referer: 'file://x', 'X-Channel': 'desktop' },
  })
  const sent = d.fetchImpl.calls[0].options.headers
  assert.equal(sent.host, undefined)
  assert.equal(sent.Origin, undefined)
  assert.equal(sent.referer, undefined)
  assert.equal(sent['X-Channel'], 'desktop', 'ordinary headers still pass through')
})

test('serialises a JSON body and defaults its content type', async () => {
  const d = deps()
  await forwardApiRequest({ ...d, method: 'POST', path: '/api/x', body: { a: 1 } })
  const { options } = d.fetchImpl.calls[0]
  assert.equal(options.body, '{"a":1}')
  assert.equal(options.headers['Content-Type'], 'application/json')
})

test('never sends a body on GET', async () => {
  const d = deps()
  await forwardApiRequest({ ...d, method: 'GET', path: '/api/x', body: { a: 1 } })
  assert.equal(d.fetchImpl.calls[0].options.body, undefined)
})

test('never follows redirects — OAuth lands on the scheme handler instead', async () => {
  const d = deps()
  await forwardApiRequest({ ...d, path: '/api/x' })
  assert.equal(d.fetchImpl.calls[0].options.redirect, 'manual')
})

test('502s legibly when no server is configured', async () => {
  const result = await forwardApiRequest({ ...deps({ getServerUrl: () => '' }), path: '/api/x' })
  assert.equal(result.status, 502)
  assert.match(JSON.parse(result.body).detail, /No Cynora server configured/)
})

test('502s legibly when the brain is unreachable', async () => {
  const fetchImpl = async () => {
    throw new Error('ECONNREFUSED')
  }
  const result = await forwardApiRequest({ ...deps({ fetchImpl }), path: '/api/x' })
  assert.equal(result.status, 502)
  assert.match(JSON.parse(result.body).detail, /unreachable.*ECONNREFUSED/)
})

test('forwards the upstream status and body verbatim', async () => {
  const fetchImpl = makeFetch(() => ({
    status: 422,
    headers: new Map([['content-type', 'application/json']]),
    text: async () => '{"detail":"bad"}',
  }))
  const result = await forwardApiRequest({ ...deps({ fetchImpl }), path: '/api/x' })
  assert.equal(result.ok, false)
  assert.equal(result.status, 422)
  assert.equal(result.body, '{"detail":"bad"}')
  assert.equal(result.headers['content-type'], 'application/json')
})

test('omits the auth header entirely when signed out', async () => {
  const d = deps({ getToken: async () => null, getDeviceId: async () => null })
  await forwardApiRequest({ ...d, path: '/api/x' })
  const sent = d.fetchImpl.calls[0].options.headers
  assert.equal(sent.Authorization, undefined)
  assert.equal(sent['X-Cynora-Device'], undefined)
})
