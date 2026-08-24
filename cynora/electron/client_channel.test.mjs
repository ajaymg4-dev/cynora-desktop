// Tests for the server→client hand channel (§4.4).
//
// The claims worth holding: an unconfirmed request is refused rather than run,
// an unknown op is refused rather than improvised, and a silent renderer counts
// as a refusal.

import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  connect,
  disconnect,
  initClientChannel,
  registerClientOp,
  registeredOps,
  resolveConfirmation,
} from './client_channel.mjs'

const HOST = 'http://brain.local'

/** A WebSocket double that records what the desk sends back. */
class FakeSocket {
  constructor(url) {
    this.url = url
    this.sent = []
    FakeSocket.last = this
  }
  send(data) {
    this.sent.push(JSON.parse(data))
  }
  close() {
    this.onclose?.()
  }
  deliver(frame) {
    return this.onmessage?.({ data: JSON.stringify(frame) })
  }
}

function fakeWindow() {
  const messages = []
  return {
    messages,
    isDestroyed: () => false,
    webContents: { send: (channel, payload) => messages.push({ channel, payload }) },
  }
}

async function setup({ window = fakeWindow(), confirmTimeoutMs } = {}) {
  initClientChannel({
    serverUrlGetter: () => HOST,
    tokenGetter: async () => 'jwt-123',
    windowGetter: () => window,
    webSocketImpl: FakeSocket,
    confirmTimeoutMs,
  })
  await connect()
  FakeSocket.last.onopen?.()
  return { socket: FakeSocket.last, window }
}

test('connects to the hands channel with the desk token', async () => {
  const { socket, window } = await setup()
  assert.equal(socket.url, 'ws://brain.local/api/hands/client-channel?token=jwt-123')
  assert.deepEqual(window.messages[0], {
    channel: 'cynora:hands-channel',
    payload: { connected: true },
  })
  disconnect()
})

test('runs a registered op and reports the result', async () => {
  const { socket } = await setup()
  const unregister = registerClientOp('client.test.echo', async (params) => ({ echoed: params.value }))

  await socket.deliver({ type: 'hand_request', request_id: 'r1', op: 'client.test.echo', params: { value: 7 } })

  assert.deepEqual(socket.sent.at(-1), {
    type: 'hand_result',
    request_id: 'r1',
    status: 'executed',
    result: { echoed: 7 },
  })
  unregister()
  disconnect()
})

test('an unknown op is refused, not improvised', async () => {
  const { socket } = await setup()
  await socket.deliver({ type: 'hand_request', request_id: 'r2', op: 'client.files.delete_everything' })
  const result = socket.sent.at(-1)
  assert.equal(result.status, 'failed')
  assert.match(result.error, /Unknown client op/)
  disconnect()
})

test('a declined confirmation is reported as denied_by_user and never executed', async () => {
  const { socket, window } = await setup()
  let ran = false
  const unregister = registerClientOp('client.test.write', async () => {
    ran = true
    return {}
  })

  const inflight = socket.deliver({
    type: 'hand_request',
    request_id: 'r3',
    op: 'client.test.write',
    require_confirmation: true,
    prompt: 'Overwrite the rota?',
  })

  const ask = window.messages.find((m) => m.channel === 'cynora:hand-confirm')
  assert.equal(ask.payload.request_id, 'r3')
  resolveConfirmation('r3', false)
  await inflight

  assert.equal(ran, false, 'a declined step must not run')
  assert.equal(socket.sent.at(-1).status, 'denied_by_user')
  unregister()
  disconnect()
})

test('a confirmed request runs after the user says yes', async () => {
  const { socket } = await setup()
  const unregister = registerClientOp('client.test.write', async () => ({ written: true }))

  const inflight = socket.deliver({
    type: 'hand_request',
    request_id: 'r4',
    op: 'client.test.write',
    require_confirmation: true,
  })
  resolveConfirmation('r4', true)
  await inflight

  assert.equal(socket.sent.at(-1).status, 'executed')
  unregister()
  disconnect()
})

test('a silent renderer counts as a refusal', async () => {
  const { socket } = await setup({ confirmTimeoutMs: 20 })
  let ran = false
  const unregister = registerClientOp('client.test.write', async () => {
    ran = true
    return {}
  })

  await socket.deliver({
    type: 'hand_request',
    request_id: 'r5',
    op: 'client.test.write',
    require_confirmation: true,
  })

  assert.equal(ran, false)
  assert.equal(socket.sent.at(-1).status, 'denied_by_user')
  unregister()
  disconnect()
})

test('registeredOps lists what this desk can actually be asked to do', async () => {
  await setup()
  const off = registerClientOp('client.test.a', async () => ({}))
  assert.ok(registeredOps().includes('client.test.a'))
  off()
  assert.ok(!registeredOps().includes('client.test.a'))
  disconnect()
})

test('a signed-out desk does not open a socket', async () => {
  initClientChannel({
    serverUrlGetter: () => HOST,
    tokenGetter: async () => null,
    windowGetter: () => fakeWindow(),
    webSocketImpl: FakeSocket,
  })
  FakeSocket.last = null
  await connect()
  assert.equal(FakeSocket.last, null)
  disconnect()
})
