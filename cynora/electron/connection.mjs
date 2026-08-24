// Connection manager — resolves and persists the configured brain-server URL.
// Ported from brain:desktop/electron/connection.mjs (plan §F2.3).
//
// On first run there is no server; the sign-in screen asks for the URL. The URL
// is persisted under userData so it survives restarts. Owner mode (several
// branch servers, read-only aggregation) lives here too, because a branch list
// is the same kind of state and shares the same "one token per host, never
// crossed" rule.

import { app } from 'electron'
import fs from 'node:fs/promises'
import path from 'node:path'

const CONFIG_FILE = () => path.join(app.getPath('userData'), 'cynora-connection.json')

/** In-memory current server URL (read by the API proxy + preload). */
let _serverUrl = null
const listeners = new Set()

export function getServerUrl() {
  return _serverUrl
}

/** Set + persist the server URL; notifies listeners (e.g. to reload the window). */
export async function setServerUrl(url) {
  const cleaned = (url || '').trim().replace(/\/$/, '')
  _serverUrl = cleaned || null
  await fs.mkdir(path.dirname(CONFIG_FILE()), { recursive: true })
  await fs.writeFile(CONFIG_FILE(), JSON.stringify({ serverUrl: _serverUrl }, null, 2))
  for (const l of listeners) l(_serverUrl)
  return _serverUrl
}

export function onServerUrlChanged(cb) {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

/** Load the persisted server URL on startup, falling back to a build default. */
export async function loadConnection(fallbackUrl = '') {
  try {
    const raw = await fs.readFile(CONFIG_FILE(), 'utf8')
    const cfg = JSON.parse(raw)
    _serverUrl = cfg.serverUrl || null
  } catch {
    _serverUrl = null
  }
  if (!_serverUrl && fallbackUrl) {
    _serverUrl = fallbackUrl.trim().replace(/\/$/, '') || null
  }
  return _serverUrl
}

/** True once a server URL has been configured. Drives the first-run dialog. */
export function isConfigured() {
  return !!_serverUrl
}

// ---------------------------------------------------------------------------
// Owner mode — multiple branch servers, read-only aggregation.
//
// A firm with several branches runs one server per branch (single org per
// branch, matching the data-residency ADR). The owner's desk keeps a list of
// them and fans queries out; there is no central database and no server ever
// talks to another. Tokens stay namespaced per host in the keychain, so branch
// A's JWT can never be sent to branch B.
// ---------------------------------------------------------------------------

const BRANCHES_FILE = () => path.join(app.getPath('userData'), 'cynora-branches.json')

/** @type {Array<{host: string, label: string}>} */
let _branches = []

export function getBranches() {
  return [..._branches]
}

export async function loadBranches() {
  try {
    const raw = await fs.readFile(BRANCHES_FILE(), 'utf8')
    const parsed = JSON.parse(raw)
    _branches = Array.isArray(parsed) ? parsed : []
  } catch {
    _branches = []
  }
  return getBranches()
}

async function persistBranches() {
  await fs.mkdir(path.dirname(BRANCHES_FILE()), { recursive: true })
  await fs.writeFile(BRANCHES_FILE(), JSON.stringify(_branches, null, 2))
}

export async function addBranch({ host, label }) {
  const cleaned = (host || '').trim().replace(/\/$/, '')
  if (!cleaned) throw new Error('host is required')
  if (_branches.some((b) => b.host === cleaned)) {
    _branches = _branches.map((b) =>
      b.host === cleaned ? { ...b, label: label || b.label } : b
    )
  } else {
    _branches.push({ host: cleaned, label: label || new URL(cleaned).host })
  }
  await persistBranches()
  return getBranches()
}

export async function removeBranch(host) {
  _branches = _branches.filter((b) => b.host !== host)
  await persistBranches()
  return getBranches()
}
