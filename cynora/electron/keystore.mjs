// OS keychain-backed token store. Uses safeStorage to encrypt the JWT at rest
// so it is never written to plaintext disk. Namespaced per server host so
// org-A's token can never be sent to org-B's server.

import { safeStorage } from 'electron'
import { tokenKey } from './config.mjs'

// A tiny async KV layer over Electron's keychain APIs. The underlying store is
// `safeStorage` (DPAPI on Windows, Keychain on macOS, libsecret on Linux) via
// the `keytar`-equivalent pattern; safeStorage handles the encryption, we hold
// the ciphertext in a JSON file under userData.
import fs from 'node:fs/promises'
import path from 'node:path'
import { app } from 'electron'

const STORE_FILE = () => path.join(app.getPath('userData'), 'keystore.json')

async function readStore() {
  try {
    const raw = await fs.readFile(STORE_FILE(), 'utf8')
    return JSON.parse(raw)
  } catch {
    return {}
  }
}

async function writeStore(store) {
  await fs.mkdir(path.dirname(STORE_FILE()), { recursive: true })
  await fs.writeFile(STORE_FILE(), JSON.stringify(store, null, 2))
}

/** Encrypt and persist the JWT for the given server host. */
export async function setToken(host, token) {
  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error('OS secure storage is unavailable; cannot persist credentials')
  }
  const buf = safeStorage.encryptString(token)
  const store = await readStore()
  store[tokenKey(host)] = buf.toString('base64')
  await writeStore(store)
}

/** Decrypt and return the JWT for the given host, or null if absent. */
export async function getToken(host) {
  if (!safeStorage.isEncryptionAvailable()) return null
  const store = await readStore()
  const b64 = store[tokenKey(host)]
  if (!b64) return null
  try {
    return safeStorage.decryptString(Buffer.from(b64, 'base64'))
  } catch {
    // Ciphertext from a different OS user / after a key rotation — drop it.
    return null
  }
}

/** Remove the token for a host (sign-out / server switch). */
export async function clearToken(host) {
  const store = await readStore()
  delete store[tokenKey(host)]
  await writeStore(store)
}

// The device id lives in the same encrypted store under its own namespaced key
// (`cynora_device:<host>`), so it survives restarts and is no more readable by
// another app than the token is. `device.mjs` takes a `{get, set}` store rather
// than importing these directly, which is what lets it be tested without an
// Electron runtime.

/** Read an arbitrary namespaced secret (used for the device id). */
export async function getSecret(key) {
  if (!safeStorage.isEncryptionAvailable()) return null
  const store = await readStore()
  const b64 = store[key]
  if (!b64) return null
  try {
    return safeStorage.decryptString(Buffer.from(b64, 'base64'))
  } catch {
    return null
  }
}

/** Write an arbitrary namespaced secret. */
export async function setSecret(key, value) {
  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error('OS secure storage is unavailable; cannot persist credentials')
  }
  const store = await readStore()
  store[key] = safeStorage.encryptString(value).toString('base64')
  await writeStore(store)
}

/** The `{get, set, getToken, setToken, clearToken}` store the session layer wants. */
export const keychainStore = {
  get: getSecret,
  set: setSecret,
  getToken,
  setToken,
  clearToken,
}
