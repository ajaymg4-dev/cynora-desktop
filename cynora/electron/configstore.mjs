// Local store for connector credentials and per-tool settings (plan §F2.4).
//
// Eigent keeps these in its cloud account (`/api/v1/configs` against
// eigent.ai). A Cynora desk has no such account, and the values are keys for
// *local* toolkits — a Google Search key, a Slack token — so the machine that
// uses them is also the right place to keep them. They are encrypted with the
// same `safeStorage` mechanism as the session token, and namespaced per brain
// host so switching orgs does not leak one org's credentials into another's
// session.

import { app, safeStorage } from 'electron'
import fs from 'node:fs/promises'
import path from 'node:path'

const STORE_FILE = () => path.join(app.getPath('userData'), 'cynora-configs.json')

async function readAll() {
  try {
    return JSON.parse(await fs.readFile(STORE_FILE(), 'utf8'))
  } catch {
    return {}
  }
}

async function writeAll(store) {
  await fs.mkdir(path.dirname(STORE_FILE()), { recursive: true })
  await fs.writeFile(STORE_FILE(), JSON.stringify(store, null, 2))
}

function decrypt(value) {
  if (typeof value !== 'string') return value
  if (!safeStorage.isEncryptionAvailable()) return null
  try {
    return safeStorage.decryptString(Buffer.from(value, 'base64'))
  } catch {
    return null
  }
}

/** Every stored config for a host, as eigent's `/api/v1/configs` list shape. */
export async function listConfigs(host) {
  const store = await readAll()
  const scoped = store[host] || {}
  return Object.entries(scoped).map(([key, entry]) => ({
    id: key,
    config_name: entry.config_name ?? key,
    config_group: entry.config_group ?? '',
    config_value: decrypt(entry.value) ?? '',
  }))
}

/** Upsert one config value. */
export async function putConfig(host, { config_name, config_group, config_value }) {
  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error('OS secure storage is unavailable; cannot persist credentials')
  }
  const store = await readAll()
  const scoped = store[host] || (store[host] = {})
  const key = `${config_group || ''}:${config_name}`
  scoped[key] = {
    config_name,
    config_group: config_group || '',
    value: safeStorage.encryptString(String(config_value ?? '')).toString('base64'),
  }
  await writeAll(store)
  return { id: key, config_name, config_group: config_group || '' }
}

/** Remove one config value. */
export async function deleteConfig(host, { config_name, config_group }) {
  const store = await readAll()
  const scoped = store[host]
  if (!scoped) return { deleted: false }
  const key = `${config_group || ''}:${config_name}`
  const existed = key in scoped
  delete scoped[key]
  await writeAll(store)
  return { deleted: existed }
}
