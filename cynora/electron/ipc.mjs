// The single seam between the Cynora main-process modules and eigent's
// `electron/main/index.ts` (plan §F2.2/§F2.3).
//
// Everything Cynora adds to the main process is registered from one call —
// `registerCynoraIpc(...)` — so the upstream edit is one import and one line,
// which is what keeps rebasing on eigent tractable.
//
// The handlers here are the enforcement point for the rule that gives the desk
// its security story: **credentials live in the main process only.** The
// renderer can ask to sign in, ask who it is, and ask for an API call to be
// made on its behalf. It cannot ask for the token.

import { app, ipcMain, net, safeStorage, shell } from 'electron'

import { forwardApiRequest } from './api_proxy.mjs'
import {
  connect as connectClientChannel,
  disconnect as disconnectClientChannel,
  initClientChannel,
  registeredOps,
  resolveConfirmation,
} from './client_channel.mjs'
import { hostOf } from './config.mjs'
import { deleteConfig, listConfigs, putConfig } from './configstore.mjs'
import {
  addBranch,
  getBranches,
  getServerUrl,
  loadBranches,
  loadConnection,
  removeBranch,
  setServerUrl,
} from './connection.mjs'
import { describeMachine, ensureDeviceId, startHeartbeat } from './device.mjs'
import { keychainStore } from './keystore.mjs'
import { exchangeOAuthRedirect, parseOAuthDeepLink } from './oauth.mjs'
import {
  getApplicationsForFile,
  getFileIcon,
  openWithApp,
  revealInFolder,
} from './os_delegation.mjs'
import { fanOut, ownerOverview } from './owner_mode.mjs'
import { restoreSession, signIn, signOut } from './session.mjs'

const fetchImpl = (...args) => net.fetch(...args)

/** Live desk state. Deliberately not exported — nothing else may read the token. */
const state = {
  deviceId: null,
  token: null,
  stopHeartbeat: null,
  activeSessions: 0,
  grantedRootCount: 0,
  brainReachable: true,
}

async function currentToken() {
  const host = hostOf(getServerUrl())
  const token = host ? await keychainStore.getToken(host) : null
  // Cached so the (synchronous) backend-spawn environment can carry it. The
  // local runtime authenticates with `CYNORA_TOKEN` when the renderer sends no
  // header of its own — see cynora/auth/cynora_auth.py.
  state.token = token
  return token
}

/**
 * Environment for the bundled Python runtime. `CynoraAuth` uses `CYNORA_TOKEN`
 * as its fallback credential and `CYNORA_BRAIN_URL` as the identity endpoint,
 * so the local agent process is authenticated without the renderer forwarding
 * anything.
 */
export function cynoraBackendEnv() {
  return {
    CYNORA_BRAIN_URL: getServerUrl() || '',
    CYNORA_TOKEN: state.token || '',
  }
}

function stopPresence() {
  if (state.stopHeartbeat) {
    state.stopHeartbeat()
    state.stopHeartbeat = null
  }
}

/**
 * Begin the 60 s presence loop for the signed-in desk. Revocation is not a
 * transport error: when the brain says the desk is revoked, the credential is
 * dropped and the renderer is told to return to sign-in.
 */
async function startPresence(sendToRenderer) {
  stopPresence()
  const brainUrl = getServerUrl()
  if (!brainUrl || !state.deviceId) return

  state.stopHeartbeat = startHeartbeat({
    fetchImpl,
    brainUrl,
    deviceId: state.deviceId,
    appVersion: app.getVersion(),
    token: await currentToken(),
    state: () => ({
      activeSessions: state.activeSessions,
      grantedRootCount: state.grantedRootCount,
      brainReachable: state.brainReachable,
    }),
    onRevoked: async (err) => {
      stopPresence()
      const host = hostOf(getServerUrl())
      if (host) await keychainStore.clearToken(host)
      sendToRenderer?.('cynora:session-revoked', { reason: String(err?.message || err) })
    },
  })
}

/**
 * @param {object} options
 * @param {(channel: string, payload: unknown) => void} options.sendToRenderer
 * @param {string} [options.defaultServerUrl] build-time fallback brain URL
 */
export async function registerCynoraIpc({
  sendToRenderer,
  defaultServerUrl = '',
  getWindow = () => null,
} = {}) {
  await loadConnection(defaultServerUrl)
  await loadBranches()

  // §4.4 — the server-initiated hand channel. It executes only ops a toolkit
  // has registered, so until F4 lands it can be asked for nothing.
  initClientChannel({
    serverUrlGetter: getServerUrl,
    tokenGetter: keychainStore.getToken,
    windowGetter: getWindow,
  })

  // ---- connection -------------------------------------------------------
  ipcMain.handle('cynora:get-server-url', () => getServerUrl())
  ipcMain.handle('cynora:set-server-url', async (_e, url) => {
    stopPresence()
    return await setServerUrl(url)
  })
  ipcMain.handle('cynora:secure-storage-available', () => safeStorage.isEncryptionAvailable())

  // ---- session ----------------------------------------------------------
  // `mode` selects the brain auth route. The renderer sends credentials and
  // receives an identity; the token it produced never crosses back.
  ipcMain.handle('cynora:sign-in', async (_e, { mode, payload } = {}) => {
    const path =
      mode === 'register' ? '/register' : mode === 'google' ? '/google' : '/login'
    try {
      const result = await signIn({
        fetchImpl,
        store: keychainStore,
        brainUrl: getServerUrl(),
        path,
        payload: payload || {},
        machine: {
          ...describeMachine(),
          app_version: app.getVersion(),
          runtime_version: process.versions.node,
        },
      })
      state.deviceId = result.deviceId
      await currentToken()
      await startPresence(sendToRenderer)
      void connectClientChannel()
      return { ok: true, ...result }
    } catch (err) {
      return { ok: false, error: String(err?.message || err), status: err?.status ?? 0 }
    }
  })

  ipcMain.handle('cynora:session', async () => {
    try {
      const session = await restoreSession({
        fetchImpl,
        store: keychainStore,
        brainUrl: getServerUrl(),
      })
      if (!session) return { ok: false, signedIn: false }
      state.deviceId = session.deviceId
      await currentToken()
      await startPresence(sendToRenderer)
      void connectClientChannel()
      return { ok: true, signedIn: true, ...session }
    } catch (err) {
      return { ok: false, signedIn: false, error: String(err?.message || err) }
    }
  })

  ipcMain.handle('cynora:sign-out', async () => {
    stopPresence()
    disconnectClientChannel()
    const result = await signOut({ store: keychainStore, brainUrl: getServerUrl() })
    state.token = null
    return result
  })

  // ---- API proxy (ADR 0003) --------------------------------------------
  ipcMain.handle('cynora:api-fetch', async (_e, { method, path, headers, body } = {}) => {
    const result = await forwardApiRequest({
      fetchImpl,
      getServerUrl,
      getToken: keychainStore.getToken,
      getDeviceId: async () => state.deviceId,
      method,
      path,
      headers,
      body,
    })
    state.brainReachable = result.status !== 502
    return result
  })

  // The token for the *local* runtime only (see the preload comment). The
  // brain never receives a renderer-supplied credential: `cynora:api-fetch`
  // reads the keychain itself and strips any Authorization the page sets.
  ipcMain.handle('cynora:local-token', () => currentToken())

  // ---- presence inputs --------------------------------------------------
  // Only a *count* of granted roots ever reaches this process boundary
  // (§F2b.4). The signature cannot carry a path.
  ipcMain.handle('cynora:presence', (_e, { activeSessions, grantedRootCount } = {}) => {
    if (Number.isFinite(activeSessions)) state.activeSessions = Number(activeSessions)
    if (Number.isFinite(grantedRootCount)) state.grantedRootCount = Number(grantedRootCount)
    return { activeSessions: state.activeSessions, grantedRootCount: state.grantedRootCount }
  })

  // ---- local config store (§F2.4) ---------------------------------------
  // Connector credentials used to live in the eigent cloud account. They are
  // keys for local toolkits, so they stay on the machine, encrypted, scoped to
  // the brain host they were entered against.
  ipcMain.handle('cynora:configs-list', () => listConfigs(hostOf(getServerUrl())))
  ipcMain.handle('cynora:configs-put', (_e, entry) =>
    putConfig(hostOf(getServerUrl()), entry || {})
  )
  ipcMain.handle('cynora:configs-delete', (_e, entry) =>
    deleteConfig(hostOf(getServerUrl()), entry || {})
  )

  // ---- server-initiated hands (§4.4) -------------------------------------
  // The renderer's only role here is consent: it answers confirmation toasts.
  // It cannot initiate a client op, so a compromised page cannot drive the
  // user's machine.
  ipcMain.handle('cynora:hand-confirm-response', (_e, { request_id, allowed } = {}) => {
    resolveConfirmation(request_id, allowed)
    return { request_id, allowed: Boolean(allowed) }
  })
  ipcMain.handle('cynora:hand-ops', () => registeredOps())

  // ---- OS delegation (§F4.4) --------------------------------------------
  // Cynora does not reimplement Word. These hand the file to the OS.
  ipcMain.handle('cynora:os-apps-for-file', (_e, filePath) =>
    getApplicationsForFile(filePath)
  )
  ipcMain.handle('cynora:os-open-with', (_e, { path: filePath, appId } = {}) =>
    openWithApp(filePath, appId, { shell })
  )
  ipcMain.handle('cynora:os-reveal', (_e, filePath) => revealInFolder(filePath, { shell }))
  ipcMain.handle('cynora:os-file-icon', (_e, filePath) => getFileIcon(filePath, { app }))

  // ---- owner mode -------------------------------------------------------
  const ownerDeps = { fetchImpl, getToken: keychainStore.getToken, getBranches }
  ipcMain.handle('cynora:branches', () => getBranches())
  ipcMain.handle('cynora:branch-add', (_e, { host, label } = {}) => addBranch({ host, label }))
  ipcMain.handle('cynora:branch-remove', (_e, host) => removeBranch(host))
  ipcMain.handle('cynora:owner-overview', () => ownerOverview(ownerDeps))
  ipcMain.handle('cynora:owner-fanout', (_e, apiPath) => fanOut({ ...ownerDeps, apiPath }))

  // ---- device id --------------------------------------------------------
  const brainUrl = getServerUrl()
  if (brainUrl) {
    try {
      state.deviceId = await ensureDeviceId(keychainStore, brainUrl)
    } catch {
      state.deviceId = null
    }
  }
  ipcMain.handle('cynora:device-id', () => state.deviceId)
}

/** Handle a `cynora://oauth/...` deep link. Returns null for other links. */
export async function handleCynoraDeepLink(rawUrl, sendToRenderer) {
  const parsed = parseOAuthDeepLink(rawUrl)
  if (!parsed) return null
  const result = await exchangeOAuthRedirect({
    fetchImpl,
    getServerUrl,
    getToken: keychainStore.getToken,
    provider: parsed.provider,
    searchParams: parsed.searchParams,
  })
  sendToRenderer?.('cynora:oauth-captured', { provider: parsed.provider, ...result })
  return result
}

/** Stop the presence loop (called on quit). */
export function shutdownCynora() {
  stopPresence()
  disconnectClientChannel()
}
