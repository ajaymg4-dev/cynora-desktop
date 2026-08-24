// OS delegation (plan §F4.4) — hand a file to the operating system.
//
// The locked decision this serves: Cynora does not reimplement Word. A `.docx`
// gets a read-only preview and a real "Open with…", and the app the user
// already trusts does the editing.
//
// The plan's sequencing is followed literally: **the degraded fallback ships
// first.** `openPath` and `revealInFolder` work on every platform today
// through Electron's shell. App *enumeration* is per-OS and best-effort, and
// when it finds nothing the caller still gets a usable answer — "System
// default" — rather than an empty menu. Nothing blocks on enumeration.

import { exec } from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'

const run = promisify(exec)

/** The always-available entry: whatever the OS thinks should open this. */
export const SYSTEM_DEFAULT = { id: 'system-default', name: 'System default', isDefault: true }

/**
 * Enumerate applications that can open a file.
 *
 * Returns at least `[SYSTEM_DEFAULT]`. Every platform branch is wrapped: an
 * enumeration failure degrades to the default rather than surfacing an error,
 * because "we could not list your apps" is not a thing a user can act on.
 */
export async function getApplicationsForFile(filePath, { platform = os.platform(), execImpl = run } = {}) {
  try {
    if (platform === 'linux') return await linuxApps(filePath, execImpl)
    if (platform === 'darwin') return await macApps(filePath, execImpl)
    if (platform === 'win32') return await windowsApps(filePath, execImpl)
  } catch {
    // fall through to the default
  }
  return [SYSTEM_DEFAULT]
}

// -- Linux: xdg-mime + .desktop entries --------------------------------------

const DESKTOP_DIRS = [
  '/usr/share/applications',
  '/usr/local/share/applications',
  path.join(os.homedir(), '.local/share/applications'),
]

export async function linuxApps(filePath, execImpl = run, dirs = DESKTOP_DIRS) {
  const apps = [SYSTEM_DEFAULT]

  let defaultDesktop = ''
  try {
    const mime = (await execImpl(`xdg-mime query filetype ${quote(filePath)}`)).stdout.trim()
    if (mime) {
      defaultDesktop = (await execImpl(`xdg-mime query default ${quote(mime)}`)).stdout.trim()
    }
  } catch {
    defaultDesktop = ''
  }

  const seen = new Set()
  for (const dir of dirs) {
    let entries = []
    try {
      entries = await fs.readdir(dir)
    } catch {
      continue
    }
    for (const entry of entries) {
      if (!entry.endsWith('.desktop') || seen.has(entry)) continue
      seen.add(entry)
      let contents = ''
      try {
        contents = await fs.readFile(path.join(dir, entry), 'utf8')
      } catch {
        continue
      }
      const parsed = parseDesktopEntry(contents)
      if (!parsed || parsed.noDisplay) continue
      apps.push({
        id: entry,
        name: parsed.name || entry.replace(/\.desktop$/, ''),
        exec: parsed.exec,
        isDefault: entry === defaultDesktop,
      })
    }
  }
  return apps
}

/** Parse the handful of `.desktop` keys that matter. Pure, so it is testable. */
export function parseDesktopEntry(contents) {
  const lines = String(contents).split('\n')
  let inDesktopEntry = false
  const entry = { name: '', exec: '', noDisplay: false, mimeTypes: [] }

  for (const raw of lines) {
    const line = raw.trim()
    if (line.startsWith('[')) {
      inDesktopEntry = line === '[Desktop Entry]'
      continue
    }
    if (!inDesktopEntry || !line || line.startsWith('#')) continue
    const eq = line.indexOf('=')
    if (eq === -1) continue
    const key = line.slice(0, eq)
    const value = line.slice(eq + 1)
    if (key === 'Name' && !entry.name) entry.name = value
    else if (key === 'Exec') entry.exec = value
    else if (key === 'NoDisplay' || key === 'Hidden') {
      entry.noDisplay = entry.noDisplay || value.toLowerCase() === 'true'
    } else if (key === 'MimeType') {
      entry.mimeTypes = value.split(';').filter(Boolean)
    } else if (key === 'Type' && value !== 'Application') {
      return null
    }
  }
  return entry.name || entry.exec ? entry : null
}

// -- macOS / Windows ---------------------------------------------------------

async function macApps(filePath, execImpl) {
  // LSCopyApplicationURLsForURL has no CLI; `mdfind` over the app bundles that
  // claim the extension is the closest honest approximation without a native
  // module. Failure degrades to the default, per the fallback-first rule.
  const ext = path.extname(filePath).replace('.', '')
  if (!ext) return [SYSTEM_DEFAULT]
  const { stdout } = await execImpl(
    `mdfind "kMDItemContentType == 'com.apple.application-bundle'" | head -60`
  )
  const apps = stdout
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((bundle) => ({
      id: bundle,
      name: path.basename(bundle, '.app'),
      exec: bundle,
      isDefault: false,
    }))
  return [SYSTEM_DEFAULT, ...apps]
}

async function windowsApps(filePath, execImpl) {
  const ext = path.extname(filePath)
  if (!ext) return [SYSTEM_DEFAULT]
  const { stdout } = await execImpl(
    `reg query "HKCR\\${ext}\\OpenWithProgids"`
  )
  const apps = stdout
    .split('\n')
    .map((line) => line.trim().split(/\s+/)[0])
    .filter((name) => name && !name.startsWith('HKEY'))
    .map((progId) => ({ id: progId, name: progId, exec: progId, isDefault: false }))
  return [SYSTEM_DEFAULT, ...apps]
}

// -- opening -----------------------------------------------------------------

/**
 * Open a file with a chosen app, or with the system default.
 *
 * `shell` is injected so this is testable; in the app it is Electron's.
 */
export async function openWithApp(
  filePath,
  appId,
  { shell, platform = os.platform(), execImpl = run } = {}
) {
  if (!appId || appId === SYSTEM_DEFAULT.id) {
    const error = await shell.openPath(filePath)
    return error ? { ok: false, error } : { ok: true, opened: 'system-default' }
  }

  try {
    if (platform === 'linux') {
      await execImpl(`gio launch ${quote(appId)} ${quote(filePath)}`)
    } else if (platform === 'darwin') {
      await execImpl(`open -a ${quote(appId)} ${quote(filePath)}`)
    } else {
      await execImpl(`cmd /c start "" ${quote(filePath)}`)
    }
    return { ok: true, opened: appId }
  } catch (err) {
    // A failed launch falls back to the system default rather than leaving the
    // user with nothing — they asked to open the file, not to use that app.
    const error = await shell.openPath(filePath)
    return error
      ? { ok: false, error: `${err.message}; system default also failed: ${error}` }
      : { ok: true, opened: 'system-default', fallbackFrom: appId }
  }
}

/**
 * The OS's own icon for a file, as a data URL.
 *
 * Electron's `app.getFileIcon` is already cross-platform, so this is thin on
 * purpose. What it adds is the fallback-first rule again: a missing icon
 * returns `{ ok: false }` with a `kind` the renderer can draw a glyph for,
 * never a rejected promise. A file list that throws because one icon is
 * unavailable is worse than a file list of generic icons.
 */
export async function getFileIcon(filePath, { app, size = 'normal' } = {}) {
  const kind = iconKind(filePath)
  try {
    const image = await app.getFileIcon(filePath, { size })
    if (!image || image.isEmpty()) return { ok: false, kind }
    return { ok: true, kind, dataUrl: image.toDataURL() }
  } catch {
    return { ok: false, kind }
  }
}

const ICON_KINDS = new Map([
  ['.doc', 'document'], ['.docx', 'document'], ['.odt', 'document'],
  ['.rtf', 'document'], ['.pdf', 'pdf'],
  ['.xls', 'spreadsheet'], ['.xlsx', 'spreadsheet'], ['.csv', 'spreadsheet'],
  ['.tsv', 'spreadsheet'], ['.ods', 'spreadsheet'],
  ['.ppt', 'presentation'], ['.pptx', 'presentation'], ['.odp', 'presentation'],
  ['.png', 'image'], ['.jpg', 'image'], ['.jpeg', 'image'], ['.gif', 'image'],
  ['.svg', 'image'], ['.webp', 'image'], ['.bmp', 'image'], ['.heic', 'image'],
  ['.mp4', 'video'], ['.mov', 'video'], ['.mkv', 'video'], ['.webm', 'video'],
  ['.mp3', 'audio'], ['.wav', 'audio'], ['.m4a', 'audio'], ['.flac', 'audio'],
  ['.zip', 'archive'], ['.tar', 'archive'], ['.gz', 'archive'],
  ['.7z', 'archive'], ['.rar', 'archive'],
  ['.md', 'markdown'], ['.markdown', 'markdown'],
  ['.txt', 'text'], ['.log', 'text'], ['.rst', 'text'],
  ['.html', 'code'], ['.htm', 'code'], ['.json', 'code'], ['.yaml', 'code'],
  ['.yml', 'code'], ['.xml', 'code'], ['.toml', 'code'], ['.py', 'code'],
  ['.js', 'code'], ['.ts', 'code'], ['.tsx', 'code'], ['.jsx', 'code'],
  ['.sh', 'code'], ['.sql', 'code'], ['.css', 'code'], ['.go', 'code'],
  ['.rs', 'code'], ['.java', 'code'], ['.c', 'code'], ['.cpp', 'code'],
])

/** The coarse family a file belongs to, for the fallback glyph. */
export function iconKind(filePath) {
  const ext = path.extname(String(filePath || '')).toLowerCase()
  return ICON_KINDS.get(ext) || 'file'
}

/** Reveal the file in the OS file manager. */
export function revealInFolder(filePath, { shell }) {
  shell.showItemInFolder(filePath)
  return { ok: true }
}

function quote(value) {
  return `'${String(value).replace(/'/g, `'\\''`)}'`
}
