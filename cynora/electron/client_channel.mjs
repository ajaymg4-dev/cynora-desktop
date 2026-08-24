// Desk side of the server→client hand channel (§4.4, retained by the plan).
//
// Ported from brain:desktop/electron/client_channel.mjs. The transport, the
// reconnect behaviour and — the part that matters — the trust model are
// unchanged: the server decides WHAT may be asked (policy ALWAYS/ASK/DENY),
// the user decides whether it happens right now, and neither can be skipped.
// A request needing confirmation that the renderer does not answer within the
// window is reported as `denied_by_user`, never as executed.
//
// One structural difference from the brain desk. There, this module imported
// `file_ops`/`computer_use`/`cdp_pool` directly. Here the op table is a
// registry the caller populates, because the fork's own toolkits take those
// ops over in F4–F6 — and because a channel that cannot execute anything until
// something registers an executor fails safe: an unknown op is refused, not
// improvised.

const RECONNECT_BASE_MS = 1_000
const RECONNECT_MAX_MS = 30_000
const CONFIRM_TIMEOUT_MS = 120_000
const PING_INTERVAL_MS = 25_000

let ws = null
let reconnectDelay = RECONNECT_BASE_MS
let reconnectTimer = null
let pingTimer = null
let stopped = false

/** request_id -> resolver for confirmations awaiting the renderer. */
const awaitingConfirmation = new Map()

/** op name -> async (params) => result. Populated by the toolkits. */
const executors = new Map()

let getServerUrl = () => null
let getToken = async () => null
let getWindow = () => null
let WebSocketImpl = globalThis.WebSocket

export function initClientChannel({
  serverUrlGetter,
  tokenGetter,
  windowGetter,
  webSocketImpl,
  confirmTimeoutMs,
}) {
  getServerUrl = serverUrlGetter
  getToken = tokenGetter
  getWindow = windowGetter
  if (webSocketImpl) WebSocketImpl = webSocketImpl
  if (confirmTimeoutMs) confirmWindowMs = confirmTimeoutMs
}

let confirmWindowMs = CONFIRM_TIMEOUT_MS

/**
 * Register an executor for one client op. Registering an op the server may
 * request is the *only* way it becomes executable on this machine.
 */
export function registerClientOp(op, handler) {
  executors.set(op, handler)
  return () => executors.delete(op)
}

export function registeredOps() {
  return [...executors.keys()].sort()
}

function wsUrl(serverUrl, token) {
  const u = new URL(serverUrl)
  u.protocol = u.protocol === 'https:' ? 'wss:' : 'ws:'
  u.pathname = '/api/hands/client-channel'
  u.search = `?token=${encodeURIComponent(token)}`
  return u.toString()
}

export async function connect() {
  stopped = false
  const serverUrl = getServerUrl()
  if (!serverUrl) return
  const token = await getToken(new URL(serverUrl).host)
  if (!token) return // not signed in yet; connect() is retried after login

  try {
    ws = new WebSocketImpl(wsUrl(serverUrl, token))
  } catch {
    scheduleReconnect()
    return
  }

  ws.onopen = () => {
    reconnectDelay = RECONNECT_BASE_MS
    notifyRenderer('cynora:hands-channel', { connected: true })
    pingTimer = setInterval(() => {
      try {
        ws?.send(JSON.stringify({ type: 'ping' }))
      } catch {
        /* the close handler will deal with it */
      }
    }, PING_INTERVAL_MS)
  }

  ws.onmessage = async (event) => {
    let frame
    try {
      frame = JSON.parse(event.data)
    } catch {
      return
    }
    if (frame.type === 'hand_request') await handleRequest(frame)
  }

  ws.onclose = () => {
    clearInterval(pingTimer)
    pingTimer = null
    notifyRenderer('cynora:hands-channel', { connected: false })
    scheduleReconnect()
  }

  ws.onerror = () => {
    try {
      ws?.close()
    } catch {
      /* already closing */
    }
  }
}

export function disconnect() {
  stopped = true
  clearTimeout(reconnectTimer)
  clearInterval(pingTimer)
  reconnectTimer = null
  pingTimer = null
  try {
    ws?.close()
  } catch {
    /* ignore */
  }
  ws = null
}

function scheduleReconnect() {
  if (stopped || reconnectTimer) return
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null
    connect()
  }, reconnectDelay)
  reconnectDelay = Math.min(reconnectDelay * 2, RECONNECT_MAX_MS)
}

function notifyRenderer(channel, payload) {
  const win = getWindow()
  if (win && !win.isDestroyed()) win.webContents.send(channel, payload)
}

function send(frame) {
  try {
    ws?.send(JSON.stringify(frame))
  } catch (err) {
    console.warn('[hands] could not send frame:', err.message)
  }
}

async function handleRequest(frame) {
  const { request_id: requestId, op, params, require_confirmation: needsConfirm, prompt } = frame

  if (needsConfirm) {
    const allowed = await askUser(requestId, op, prompt, params)
    if (!allowed) {
      send({
        type: 'hand_result',
        request_id: requestId,
        status: 'denied_by_user',
        error: 'The user declined this step.',
      })
      return
    }
  }

  try {
    const executor = executors.get(op)
    if (!executor) throw new Error(`Unknown client op: ${op}`)
    const result = await executor(params || {})
    send({ type: 'hand_result', request_id: requestId, status: 'executed', result })
  } catch (err) {
    send({
      type: 'hand_result',
      request_id: requestId,
      status: 'failed',
      error: String(err?.message || err).slice(0, 500),
    })
  }
}

/** Ask the renderer for a decision; no answer within the window = refusal. */
function askUser(requestId, op, prompt, params) {
  return new Promise((resolve) => {
    const win = getWindow()
    if (!win || win.isDestroyed()) {
      resolve(false)
      return
    }
    const timer = setTimeout(() => {
      awaitingConfirmation.delete(requestId)
      resolve(false)
    }, confirmWindowMs)

    awaitingConfirmation.set(requestId, (allowed) => {
      clearTimeout(timer)
      awaitingConfirmation.delete(requestId)
      resolve(Boolean(allowed))
    })

    win.webContents.send('cynora:hand-confirm', { request_id: requestId, op, prompt, params })
    if (win.isMinimized?.()) win.restore()
    win.focus?.()
  })
}

/** Called from IPC when the user answers a confirmation toast. */
export function resolveConfirmation(requestId, allowed) {
  const resolver = awaitingConfirmation.get(requestId)
  if (resolver) resolver(allowed)
}
