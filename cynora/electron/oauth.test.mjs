// Tests for the connector OAuth exchange port (§F2.3).

import assert from 'node:assert/strict'
import { test } from 'node:test'

import { exchangeOAuthRedirect, parseOAuthDeepLink } from './oauth.mjs'

test('parses a cynora:// oauth deep link into provider and params', () => {
  const parsed = parseOAuthDeepLink(
    'cynora://oauth/callback?provider=gmail&code=abc&state=xyz'
  )
  assert.equal(parsed.provider, 'gmail')
  assert.deepEqual(parsed.searchParams, { code: 'abc', state: 'xyz' })
})

test('ignores links that are not ours', () => {
  assert.equal(parseOAuthDeepLink('https://example.com/oauth?provider=gmail'), null)
  assert.equal(parseOAuthDeepLink('cynora://something-else?provider=gmail'), null)
  assert.equal(parseOAuthDeepLink('not a url'), null)
})

test('a callback with no provider is rejected rather than guessed', () => {
  assert.equal(parseOAuthDeepLink('cynora://oauth/callback?code=abc'), null)
})

test('the exchange attaches the token in the main process', async () => {
  const calls = []
  const fetchImpl = async (url, options) => {
    calls.push({ url, options })
    return { ok: true, status: 200, json: async () => ({ source_id: 's1' }) }
  }
  const result = await exchangeOAuthRedirect({
    fetchImpl,
    getServerUrl: () => 'http://brain.local',
    getToken: async () => 'jwt-123',
    provider: 'gmail',
    searchParams: { code: 'abc' },
  })
  assert.equal(result.body.source_id, 's1')
  assert.match(calls[0].url, /\/api\/sources\/oauth\/desktop-callback\?provider=gmail&code=abc/)
  assert.equal(calls[0].options.headers.authorization, 'Bearer jwt-123')
})

test('the exchange refuses when no server is configured', async () => {
  await assert.rejects(
    exchangeOAuthRedirect({
      fetchImpl: async () => ({}),
      getServerUrl: () => '',
      getToken: async () => null,
      provider: 'gmail',
      searchParams: {},
    }),
    /No Cynora server configured/
  )
})
