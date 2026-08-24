// Tests for OS delegation (§F4.4).
//
// The rule being held: enumeration is best-effort, opening is not. Whatever
// happens while listing apps, the user still gets a way to open their file.

import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'

import {
  SYSTEM_DEFAULT,
  getApplicationsForFile,
  getFileIcon,
  iconKind,
  linuxApps,
  openWithApp,
  parseDesktopEntry,
  revealInFolder,
} from './os_delegation.mjs'

function fakeShell({ openError = '' } = {}) {
  const calls = []
  return {
    calls,
    openPath: async (p) => {
      calls.push(['openPath', p])
      return openError
    },
    showItemInFolder: (p) => calls.push(['showItemInFolder', p]),
  }
}

test('parses the .desktop keys that matter', () => {
  const entry = parseDesktopEntry(`
[Desktop Entry]
Type=Application
Name=LibreOffice Writer
Exec=libreoffice --writer %U
MimeType=application/vnd.openxmlformats-officedocument.wordprocessingml.document;

[Desktop Action NewDocument]
Name=New Document
`)
  assert.equal(entry.name, 'LibreOffice Writer')
  assert.equal(entry.exec, 'libreoffice --writer %U')
  assert.equal(entry.noDisplay, false)
  assert.ok(entry.mimeTypes.length === 1)
})

test('ignores keys from other .desktop sections', () => {
  const entry = parseDesktopEntry(`
[Desktop Entry]
Type=Application
Name=Real Name

[Desktop Action Other]
Name=Action Name
`)
  assert.equal(entry.name, 'Real Name')
})

test('a NoDisplay entry is parsed but flagged', () => {
  assert.equal(parseDesktopEntry('[Desktop Entry]\nType=Application\nName=X\nNoDisplay=true').noDisplay, true)
})

test('a non-Application desktop file is not an app', () => {
  assert.equal(parseDesktopEntry('[Desktop Entry]\nType=Link\nName=Bookmark'), null)
})

test('linux enumeration lists real .desktop files and marks the default', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'cynora-apps-'))
  await fs.writeFile(
    path.join(dir, 'writer.desktop'),
    '[Desktop Entry]\nType=Application\nName=Writer\nExec=lowriter %U\n'
  )
  await fs.writeFile(
    path.join(dir, 'hidden.desktop'),
    '[Desktop Entry]\nType=Application\nName=Hidden\nNoDisplay=true\n'
  )

  const execImpl = async (cmd) => ({
    stdout: cmd.includes('filetype') ? 'application/msword\n' : 'writer.desktop\n',
  })
  const apps = await linuxApps('/tmp/report.docx', execImpl, [dir])

  assert.equal(apps[0], SYSTEM_DEFAULT)
  const writer = apps.find((a) => a.name === 'Writer')
  assert.equal(writer.isDefault, true, 'the xdg default must be marked')
  assert.ok(!apps.some((a) => a.name === 'Hidden'), 'NoDisplay apps stay out of the menu')
})

test('a missing xdg-mime still yields a usable menu', async () => {
  // The default cannot be identified, but the installed apps and the system
  // default are still offered — enumeration degrades, it does not fail.
  const apps = await getApplicationsForFile('/tmp/x.docx', {
    platform: 'linux',
    execImpl: async () => {
      throw new Error('xdg-mime missing')
    },
  })
  assert.equal(apps[0], SYSTEM_DEFAULT)
  assert.ok(apps.every((a) => !a.isDefault || a === SYSTEM_DEFAULT))
})

test('unreadable application directories degrade to the system default alone', async () => {
  const apps = await linuxApps(
    '/tmp/x.docx',
    async () => {
      throw new Error('xdg-mime missing')
    },
    ['/nonexistent/applications']
  )
  assert.deepEqual(apps, [SYSTEM_DEFAULT])
})

test('an unknown platform still returns the system default', async () => {
  assert.deepEqual(await getApplicationsForFile('/tmp/x.docx', { platform: 'plan9' }), [SYSTEM_DEFAULT])
})

test('opening with no app id uses the OS default', async () => {
  const shell = fakeShell()
  const result = await openWithApp('/tmp/x.docx', null, { shell, platform: 'linux' })
  assert.deepEqual(result, { ok: true, opened: 'system-default' })
  assert.deepEqual(shell.calls, [['openPath', '/tmp/x.docx']])
})

test('opening with a chosen app launches it', async () => {
  const commands = []
  const result = await openWithApp('/tmp/x.docx', 'writer.desktop', {
    shell: fakeShell(),
    platform: 'linux',
    execImpl: async (cmd) => {
      commands.push(cmd)
      return { stdout: '' }
    },
  })
  assert.deepEqual(result, { ok: true, opened: 'writer.desktop' })
  assert.match(commands[0], /^gio launch 'writer.desktop' '\/tmp\/x.docx'$/)
})

test('a failed launch falls back to the system default', async () => {
  const shell = fakeShell()
  const result = await openWithApp('/tmp/x.docx', 'broken.desktop', {
    shell,
    platform: 'linux',
    execImpl: async () => {
      throw new Error('no such app')
    },
  })
  assert.equal(result.ok, true)
  assert.equal(result.opened, 'system-default')
  assert.equal(result.fallbackFrom, 'broken.desktop')
})

test('when both the app and the default fail, the user is told', async () => {
  const result = await openWithApp('/tmp/x.docx', 'broken.desktop', {
    shell: fakeShell({ openError: 'no handler' }),
    platform: 'linux',
    execImpl: async () => {
      throw new Error('no such app')
    },
  })
  assert.equal(result.ok, false)
  assert.match(result.error, /no such app.*no handler/)
})

test('a path with a quote cannot break out of the command', async () => {
  const commands = []
  await openWithApp("/tmp/it's here.docx", 'writer.desktop', {
    shell: fakeShell(),
    platform: 'linux',
    execImpl: async (cmd) => {
      commands.push(cmd)
      return { stdout: '' }
    },
  })
  assert.ok(!/;|&&|\|\|/.test(commands[0]), 'no shell metacharacter may escape quoting')
  assert.match(commands[0], /'\/tmp\/it'\\''s here.docx'/)
})

test('reveal hands the file to the OS file manager', () => {
  const shell = fakeShell()
  assert.deepEqual(revealInFolder('/tmp/x.docx', { shell }), { ok: true })
  assert.deepEqual(shell.calls, [['showItemInFolder', '/tmp/x.docx']])
})

// -- getFileIcon (§F4.4) ------------------------------------------------------
// Fallback-first again: a missing icon is a `kind` the renderer can draw, never
// a rejection. A file list that throws because one icon failed is worse than a
// file list of generic glyphs.

test('a real icon comes back as a data URL with its kind', async () => {
  const app = {
    getFileIcon: async () => ({ isEmpty: () => false, toDataURL: () => 'data:image/png;base64,AA' }),
  }
  const result = await getFileIcon('/tmp/report.docx', { app })
  assert.deepEqual(result, { ok: true, kind: 'document', dataUrl: 'data:image/png;base64,AA' })
})

test('a throwing icon lookup degrades to the kind instead of rejecting', async () => {
  const app = {
    getFileIcon: async () => {
      throw new Error('no icon service')
    },
  }
  assert.deepEqual(await getFileIcon('/tmp/sheet.csv', { app }), {
    ok: false,
    kind: 'spreadsheet',
  })
})

test('an empty native image is treated as no icon', async () => {
  const app = { getFileIcon: async () => ({ isEmpty: () => true, toDataURL: () => '' }) }
  assert.deepEqual(await getFileIcon('/tmp/notes.md', { app }), { ok: false, kind: 'markdown' })
})

test('icon kinds cover the families the preview panel switches on', () => {
  assert.equal(iconKind('/a/b.DOCX'), 'document')
  assert.equal(iconKind('/a/b.pdf'), 'pdf')
  assert.equal(iconKind('/a/b.csv'), 'spreadsheet')
  assert.equal(iconKind('/a/b.png'), 'image')
  assert.equal(iconKind('/a/b.md'), 'markdown')
  assert.equal(iconKind('/a/b.unknownext'), 'file')
  assert.equal(iconKind(''), 'file')
  assert.equal(iconKind(null), 'file')
})
