// The `window.cynora` bridge (plan §F2.2). Ported in spirit from
// brain:desktop/electron/preload.mjs: a narrow, enumerated surface, exposed
// with contextIsolation on and nodeIntegration off.
//
// What is deliberately absent: any way to read the stored JWT for an arbitrary
// host. `signIn` returns an identity, `apiFetch` performs a call with the token
// attached in the main process, and `localToken` returns the credential for one
// specific purpose (see its comment). Everything else the renderer might want
// to do with a token, it must ask the main process to do for it.

/**
 * Build the bridge object. Takes `ipcRenderer` so it can be exercised in a
 * plain Node test without an Electron runtime.
 */
export function createCynoraBridge(ipcRenderer) {
  return {
    /** The configured brain server origin, or null on first run. */
    getServerUrl: () => ipcRenderer.invoke('cynora:get-server-url'),
    setServerUrl: (url) => ipcRenderer.invoke('cynora:set-server-url', url),
    secureStorageAvailable: () => ipcRenderer.invoke('cynora:secure-storage-available'),

    /**
     * Sign in. `mode` is 'password' | 'register' | 'google'; `payload` is the
     * matching brain request body. Resolves to `{ok, identity, deviceBound}` —
     * never to a token.
     */
    signIn: (mode, payload) => ipcRenderer.invoke('cynora:sign-in', { mode, payload }),
    /** Restore a keychain session at launch. */
    session: () => ipcRenderer.invoke('cynora:session'),
    signOut: () => ipcRenderer.invoke('cynora:sign-out'),
    deviceId: () => ipcRenderer.invoke('cynora:device-id'),

    /** One brain API call, with the credential attached in the main process. */
    apiFetch: (request) => ipcRenderer.invoke('cynora:api-fetch', request),

    /**
     * The session token, for one purpose only: authenticating to the **local**
     * agent runtime bundled with this app (`CynoraAuth` on 127.0.0.1), which
     * the renderer must call directly because those calls stream.
     *
     * It is held in renderer memory for the life of the window and is never
     * written to `localStorage` — the durable copy lives in the OS keychain.
     * Brain calls do not use it: they go through `apiFetch`, where the header
     * is attached in the main process.
     */
    localToken: () => ipcRenderer.invoke('cynora:local-token'),

    /**
     * Presence inputs. Only a *count* of granted roots crosses this boundary
     * (§F2b.4) — the signature cannot carry a path.
     */
    reportPresence: (presence) => ipcRenderer.invoke('cynora:presence', presence),

    /**
     * Connector credentials and tool settings. Local to this machine (§F2.4) —
     * these are keys for local toolkits, so they never leave it.
     */
    configs: {
      list: () => ipcRenderer.invoke('cynora:configs-list'),
      put: (entry) => ipcRenderer.invoke('cynora:configs-put', entry),
      remove: (entry) => ipcRenderer.invoke('cynora:configs-delete', entry),
    },

    /**
     * §4.4 consent surface. The renderer never *initiates* a client hand — the
     * server does, over the channel. What it gets here is the decision.
     */
    hands: {
      onConfirmRequest: (cb) => {
        const listener = (_event, request) => cb(request)
        ipcRenderer.on('cynora:hand-confirm', listener)
        return () => ipcRenderer.removeListener('cynora:hand-confirm', listener)
      },
      respond: (requestId, allowed) =>
        ipcRenderer.invoke('cynora:hand-confirm-response', {
          request_id: requestId,
          allowed,
        }),
      onChannelStatus: (cb) => {
        const listener = (_event, status) => cb(status)
        ipcRenderer.on('cynora:hands-channel', listener)
        return () => ipcRenderer.removeListener('cynora:hands-channel', listener)
      },
      ops: () => ipcRenderer.invoke('cynora:hand-ops'),
    },

    /**
     * §F4.4 — hand a file to the operating system. `apps` always contains at
     * least "System default", so the menu is never empty.
     */
    os: {
      appsForFile: (filePath) => ipcRenderer.invoke('cynora:os-apps-for-file', filePath),
      openWith: (filePath, appId) =>
        ipcRenderer.invoke('cynora:os-open-with', { path: filePath, appId }),
      reveal: (filePath) => ipcRenderer.invoke('cynora:os-reveal', filePath),
      fileIcon: (filePath) => ipcRenderer.invoke('cynora:os-file-icon', filePath),
    },

    /** Owner mode: several brain servers, read-only aggregation. */
    owner: {
      branches: () => ipcRenderer.invoke('cynora:branches'),
      addBranch: (host, label) => ipcRenderer.invoke('cynora:branch-add', { host, label }),
      removeBranch: (host) => ipcRenderer.invoke('cynora:branch-remove', host),
      overview: () => ipcRenderer.invoke('cynora:owner-overview'),
      fanOut: (apiPath) => ipcRenderer.invoke('cynora:owner-fanout', apiPath),
    },

    /** Revocation and OAuth completion are pushed, not polled. */
    on: (channel, cb) => {
      const allowed = ['cynora:session-revoked', 'cynora:oauth-captured']
      if (!allowed.includes(channel)) return () => {}
      const listener = (_event, payload) => cb(payload)
      ipcRenderer.on(channel, listener)
      return () => ipcRenderer.removeListener(channel, listener)
    },
  }
}
