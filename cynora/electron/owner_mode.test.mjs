// Tests for owner-mode fan-out (§F2.3).
//
// The property that matters: one offline branch must not hide the others, and
// a branch must never receive another branch's token.

import assert from 'node:assert/strict'
import { test } from 'node:test'

import { fanOut } from './owner_mode.mjs'

const BRANCHES = [
  { host: 'http://ward-a.local', label: 'Ward A' },
  { host: 'http://ward-b.local', label: 'Ward B' },
]

test('merges results and reports each branch individually', async () => {
  const fetchImpl = async (url) => {
    if (url.includes('ward-b')) throw new Error('ECONNREFUSED')
    return { ok: true, status: 200, json: async () => ({ signals: 3 }) }
  }
  const result = await fanOut({
    fetchImpl,
    getToken: async () => 'tok',
    getBranches: () => BRANCHES,
    apiPath: '/business/signals',
  })

  assert.equal(result.reachable, 1)
  assert.deepEqual(result.unreachable, [{ branch: 'Ward B', error: 'ECONNREFUSED' }])
  assert.deepEqual(result.results[0].data, { signals: 3 })
})

test('each branch is sent only its own host token', async () => {
  const sent = []
  const fetchImpl = async (url, options) => {
    sent.push([url, options.headers.Authorization])
    return { ok: true, status: 200, json: async () => ({}) }
  }
  await fanOut({
    fetchImpl,
    getToken: async (host) => `tok-${host}`,
    getBranches: () => BRANCHES,
    apiPath: '/x',
  })
  assert.deepEqual(sent, [
    ['http://ward-a.local/api/x', 'Bearer tok-ward-a.local'],
    ['http://ward-b.local/api/x', 'Bearer tok-ward-b.local'],
  ])
})

test('a branch with no stored token is reported, not silently skipped', async () => {
  const result = await fanOut({
    fetchImpl: async () => {
      throw new Error('should not be called')
    },
    getToken: async () => null,
    getBranches: () => [BRANCHES[0]],
    apiPath: '/x',
  })
  assert.equal(result.results[0].error, 'Not signed in to this branch')
})

test('a hung branch times out instead of blocking the rollup', async () => {
  const fetchImpl = (_url, options) =>
    new Promise((_resolve, reject) => {
      options.signal.addEventListener('abort', () => {
        const err = new Error('aborted')
        err.name = 'AbortError'
        reject(err)
      })
    })
  const result = await fanOut({
    fetchImpl,
    getToken: async () => 'tok',
    getBranches: () => [BRANCHES[0]],
    apiPath: '/x',
    timeoutMs: 20,
  })
  assert.equal(result.results[0].error, 'Timed out')
})

test('no branches configured is not an error', async () => {
  const result = await fanOut({
    fetchImpl: async () => ({}),
    getToken: async () => null,
    getBranches: () => [],
    apiPath: '/x',
  })
  assert.deepEqual(result, { branches: [], results: [], reachable: 0, unreachable: [] })
})
