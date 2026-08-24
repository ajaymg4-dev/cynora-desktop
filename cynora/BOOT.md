# F0 boot record

**Status:** Failed checkpoint — **Date:** 2026-08-01 — **Scope:** F0 only

Confirmed (ran the F0 pass check): the unmodified Eigent fork can complete a
trivial task on Linux in development when dependencies are installed with
`npm install`, but the Linux AppImage is not usable. A second desktop OS was
not available in this environment. F1 must not start from this checkpoint.

## Provenance

- Confirmed (compared Git modes and blob IDs): the vendor commit contains all
  2,357 files from local Eigent source commit
  `38f52c0428f33da800c7017549cacd716f1c389e`, plus only the fork `NOTICE`.
- Confirmed (read `package.json`): the vendored package version is `1.0.2`.
- Confirmed (inspected both repositories): the fork is a separate Git
  repository with upstream remote `https://github.com/eigent-ai/eigent.git`;
  OpenWork was used only as a read-only reference and was not copied.
- Confirmed (counted the vendored tree): all 40 Python toolkit modules and all
  28 component directories present in the source remain present in the fork.

Confirmed (inspected Git history): the clean vendor commit is
`1b4200cf8efca5b02b0e0b8e480c3e444fdfb95e` (`vendor: eigent v1.0.2 (MIT)`).
Fork documentation is committed separately so the upstream snapshot remains
auditable.

## Host used for F0

Confirmed (queried the host and runtimes):

- Linux: Pop!_OS, x86-64, kernel `6.17.9-76061709-generic`
- Node.js: `20.19.5`
- pnpm: `9.15.9`
- system Python: `3.10.12`
- first-run provisioned Bun: `1.2.9`
- first-run provisioned backend Python: `3.11.11`

## Developer boot command

Confirmed (ran it): the only verified development sequence is:

```bash
npm install
pnpm dev
```

Confirmed (ran both installers): there is no committed `pnpm-lock.yaml`, so
`pnpm install --frozen-lockfile` exits immediately. Plain `pnpm install`
finishes, but its dependency layout makes the renderer fail to import the
named `camelCase` export from `tiny-case@1.0.3`; the result is a black window.
The repository's existing README and CI use `npm install`. Replacing only the
dependency layout with `npm install`, without changing source, produced a
working development UI and completed a trivial task.

## Boot sequence

Confirmed (traced the unmodified fork source and observed the process logs):

1. `fork:electron/main/index.ts` enters `createWindowInternal`, creates the
   Eigent data directories, seeds bundled skills, loads the persisted browser
   pool, and constructs the Electron `BrowserWindow`.
2. `fork:electron/main/install-deps.ts` runs
   `checkAndInstallDepsOnUpdate`. In development it provisions Bun, the Python
   3.11 backend environment, the terminal environment, hybrid-browser Node
   packages, and Playwright. In a packaged build it selects bundled prebuilt
   dependencies.
3. The renderer loads, but `fork:src/components/Layout/index.tsx` keeps the
   main UI gated until installation is complete, initialization is `done`,
   backend health has passed, and first-launch onboarding is complete.
4. `startBackendAfterInstall` waits 500 ms and calls the shared backend start
   path. `fork:electron/main/init.ts` chooses a port and starts Uvicorn with the
   provisioned Python environment.
5. Backend readiness waits 2 seconds before polling `GET /health`, then polls
   every 1 second with a 1-second request timeout and a 300-second overall
   timeout.
6. The Electron main process emits `backend-ready` after health succeeds.
   `fork:src/hooks/useInstallationSetup.ts` consumes that event and releases
   the renderer gate when all readiness conditions hold.

## F0 measurements

All byte counts below were computed from the generated artifacts with `stat`
or `du`; binary units use 1 MiB = 1,048,576 bytes and 1 GiB = 1,073,741,824
bytes.

| Measurement | Confirmed result | Method |
|---|---:|---|
| Linux AppImage installer | 735,294,006 bytes (701.2 MiB) | Built with `npm run build:linux`, then `stat` |
| Freshly built unpacked application | 2,703,848,681 bytes (2.518 GiB) | `du` on `release/linux-unpacked` before launch |
| Unpacked application after clean launch | 2,710,347,559 bytes (2.524 GiB) | `du` on the same tree after first-run repair |
| Clean first-run user state | 1,475,196,552 bytes (1.374 GiB) | `du` on fresh `~/.eigent` plus Electron config |
| Post-launch unpacked app plus clean state | 4,185,544,111 bytes (3.898 GiB) | Sum of the post-launch app and clean-state counts |
| AppImage file plus clean state | 2,210,490,558 bytes (2.059 GiB) | Sum of installer and clean state counts |
| Plain `pnpm install` | 19.77 seconds | `/usr/bin/time`; renderer later failed |
| `npm install` | 106.39 seconds | `/usr/bin/time`; 1,455 packages installed |
| Linux package build | 119.62 seconds | `/usr/bin/time npm run build:linux` |
| Clean development first run | no finite usable-UI time | Backend healthy at about 46.4 seconds; renderer still black at 78.986 seconds |
| Clean unpacked-package first run | no finite usable-UI time | Backend healthy at about 10.2 seconds; renderer still blank at 37.679 seconds |
| Actual AppImage first run | no finite usable-UI time | Dependency setup aborted before backend startup |
| Trivial development task response | 15.087 seconds | Browser timer from submit to one exact `abc` result |

Confirmed (remeasured after the clean launch): runtime repair increased the
unpacked tree by 6,498,878 bytes. The post-launch value, not the fresh-build
value, is therefore the installed-size input above.

Confirmed (ran the actual AppImage): its first-run dependency check attempts
to rewrite `resources/prebuilt/terminal_venv/pyvenv.cfg` and create
`.terminal_venv_fixed` inside the read-only FUSE mount. Both operations fail
with `EROFS`, so the installer never reaches a usable UI.

Confirmed (launched the unpacked production build with empty user state): its
backend becomes healthy after runtime dependency repair, but the production
renderer throws `useStackApp must be used within a StackProvider` and leaves
the root empty. The build also reports a circular re-export warning involving
`useStackApp`.

## CAMEL MCP transport result

Confirmed (inspected and exercised the provisioned dependencies): the pinned
`camel-ai==0.2.91a5` installation uses `mcp==1.27.0` and supports streamable
HTTP. Its MCP client recognizes `STREAMABLE_HTTP`, selects it for HTTP URLs,
and calls `mcp.client.streamable_http.streamablehttp_client`.

Confirmed (ran a local FastMCP streamable-HTTP server against the pinned CAMEL
client): CAMEL discovered one `echo` tool and returned `rail-ok`. A separate
adversarial probe sent an `Authorization` header through the same transport;
the server observed the header and returned `header-ok` without an MCP error.
The existing streamable-HTTP rail therefore does not require a stdio shim for
F3.

## F0 pass check

| Check | Result | Evidence |
|---|---|---|
| Unmodified fork launches on Linux and completes a trivial task | PASS with npm dependency layout | UI returned exactly `abc` in 15.087 seconds |
| Literal pnpm dependency path produces a usable Linux UI | FAIL | `tiny-case` named-export error; black renderer |
| Linux installer reaches a usable UI from clean state | FAIL | AppImage `EROFS`; unpacked production renderer context error |
| One other desktop OS passes the same smoke test | NOT RUN | No second desktop OS was available |
| Full F0 pass check | **FAIL** | Both-OS/installable-app criterion is unmet |

## Blockers before F1

1. The dependency manager contract is inconsistent: the requested plain pnpm
   layout breaks the development renderer, while the repository has no pnpm
   lockfile and its existing automation installs with npm.
2. The production renderer loses the Stack provider relationship after
   bundling and renders an empty root.
3. The Linux AppImage first-run repair path writes into its read-only mount.
4. The required second-OS smoke test has not been executed.

Confirmed (compared the source and vendor Git trees): no route, page,
component, toolkit, or other Eigent feature was removed to work around these
failures. Resolving them is outside F0 and requires an explicit next-phase
decision.

---

# F1 record

**Status:** F1 code proven; **Date:** 2026-08-01 — **Scope:** F1 gates (gates
1–4 below), measured against the packaged build produced this session.

F1's code commits (`f4515ba` lockfile → `688a39f` Stack Auth removal →
`78abdcd` identity → `d65787f` themes → `d7c7bb7` rebrand → `68bb282` auth
placeholder) were already on `main`. This session closed the four open F1/F0
gates by running the packaged build, not a dev-mode demo.

## Host used for F1

Confirmed (queried the host this session): Linux Pop!_OS x86-64, kernel
`6.17.9-76061709-generic`, X11 session on `:1`, Node `20.19.5`, 62 GiB RAM.
Single desktop OS available — see gate 4.

## Gate 2 — packaged build reaches a usable window (PASS)

Confirmed (ran `npm run build:linux` this session; build exit 0, 1 m 43 s):
the F0 production-renderer failure (`useStackApp must be used within a
StackProvider` → empty root) is fixed by F1's Stack Auth removal.

Verified against the **unpacked packaged build** (`release/linux-unpacked/`,
2.6 GiB), launched from clean user state (`~/.eigent` and
`~/.config/cynora-desktop` removed first):

| Signal | F0 (broken) | F1 this session |
| --- | --- | --- |
| `document.title` (via CDP `:9222`) | blank | **`Cynora`** |
| `#root` child elements | 0 (empty) | **1** |
| `document.body.innerHTML` length | ~0 | **7 998 bytes** |
| Visible content | empty root | **Login screen** rendering the F1 placeholder: *"Cynora account sign-in is not configured in this build. Local mode remains available for development."* with a brand-green **Log in** button |
| `useStackApp`/`StackProvider`/`stackframe` errors in log | present | **none** |
| Backend health | — | `Backend health check passed after 1 attempts` (~8 s) |

Confirmed (captured `Page.captureScreenshot` over CDP this session): the window
shows a real Cynora-branded Login UI, not a blank renderer. Visual evidence at
`/tmp/cynora_pkg_login.png` (this session).

> Login intentionally does not complete: F1 ships a placeholder auth boundary
> (`cynora/auth/PlaceholderAuthProvider.tsx`). Real sign-in is F2. The F1 gate
> is that the window *renders*, which it does.

### AppImage format (known F8 defect, not a gate-2 blocker)

Confirmed (ran `release/Cynora-1.0.2.AppImage` this session, 70 s timeout): the
F0 `EROFS` abort reproduces unchanged. The first-run repair writes
`resources/prebuilt/terminal_venv/pyvenv.cfg` and `.terminal_venv_fixed` into
the read-only FUSE mount (`/tmp/.mount_Cynora…/`), failing with
`EROFS: read-only file system` before the backend starts. This is the same
electron-builder packaging defect F0 recorded; per plan §F0.2 it is fixed in F8
or the Linux target switches to `deb`/`tar.gz`. The unpacked packaged build —
which is what the F1 gate verifies — is unaffected.

Artifacts this session: `Cynora-1.0.2.AppImage` = 721 057 906 bytes (687.7 MiB,
down from F0's 701.2 MiB after the `@stackframe` deletion); `linux-unpacked` =
2.6 GiB.

## Gate 3 — delete the vendored `@stackframe` tree (PASS, committed `c3c6fa4`)

Confirmed (`git ls-files 'package/@stackframe/**'` this session): 477 tracked
files, matching the plan. The F1 Stack Auth removal had already dropped
`@stackframe/react` from `package.json` and every source import. Deleted the
tree with `git rm -r`; recorded in `cynora/UPSTREAM-EDITS.md`.

Confirmed (`npm run type-check` this session): passes with the tree gone. Only
inert references remain — the `vite` `exclude: ['@stackframe/react']` lists
(`vite.config.ts:50`, `vite.config.web.ts:42`) and the eslint ignore glob
(`eslint.config.js:50`); all are no-ops against an absent package.

## Gate 1 — F1 RAM measurement + prebuilt-cache drop test

### Prebuilt-cache drop test (PASS — cache is already not shipped)

Confirmed (read `electron-builder.json` and the built tree this session): the
plan's hypothesis was that `resources/prebuilt/cache/` (1.3 GiB of uv wheel
cache) might be droppable from the installer. It is, and in fact **it is
already excluded**:

- `electron-builder.json` extraResources filter contains `!cache/**/*`, so the
  cache never enters the AppImage or the unpacked build.
- Confirmed (`find release/linux-unpacked/resources/prebuilt -maxdepth 1`): the
  built tree contains `bin/`, `terminal_venv/`, `uv_python/`, `venv/` — **no
  `cache/`**.
- Confirmed (`git check-ignore`): `resources/prebuilt/cache/` is gitignored
  (`.gitignore:67`), a build-time artifact of `scripts/preinstall-deps.js`, not
  a tracked file.
- Confirmed (read `electron/main/install-deps.ts:59-86`): `hasPrebuiltDeps()`
  checks only `bin/uv`, `bin/bun`, `venv/pyvenv.cfg` — the runtime never reads
  `cache/`. Runtime uv cache resolves to `~/.eigent/cache/` (user home), not
  the prebuilt tree.

Consequence: the 687.7 MiB AppImage / 2.6 GiB unpacked figures already reflect
a cache-free package. The plan's "~400–450 MiB" estimate assumed the cache was
being shipped; it is not, so there is no further installer shrink available by
dropping the cache. The accepted installer size (§F0.1) stands.

### RAM in four states (partial — see note)

Method (`/tmp/measure_ram.sh`, this session): walk the process tree from the
Electron main PID (`pgrep -P` recursion, so the Python sidecar — a child of
main — is captured regardless of its cmdline), sum `ps -o rss` in KiB, report
MiB and a per-role breakdown. Measured against the unpacked packaged build
launched from clean user state.

| State | Confirmed result | Notes |
| --- | ---: | --- |
| **1. Idle after boot** | **1 550 MiB** (main 218 · renderer 873 · gpu 149 · utility 77 · zygote 104 · python sidecar 130) | Two samples 6 min apart agreed (1 556 then 1 550 MiB). Stable. |
| **2. During a trivial task** | **DEFERRED to F3** | Requires a working model path. Locked decision §0.4.1 routes inference through the brain's `/api/llm/v1` proxy (§4.5), which does **not exist yet**. No model credential is available in this environment (confirmed: `OPENAI_API_KEY`/`ANTHROPIC_API_KEY` are empty; the desktop process inherits none). Measuring with an ad-hoc key would violate §0.4.1. |
| **3. During a browser-toolkit turn** | **DEFERRED to F3** | Same dependency as state 2; additionally needs a browser-toolkit task, which needs the agent loop, which needs the proxy. |
| **4. Idle leak check (>10 min)** | **1 550 → 1 533 MiB** (Δ **−17 MiB**) | t0 at boot; two agreeing samples at t+13m55s and t+15m00s, both exactly 1 533 MiB (1 570 040 / 1 570 048 KiB). RSS fell rather than grew — no leak. Per-role at t+15m: main 216 · renderer 862 · gpu 144 · utility 77 · zygote 104 · python sidecar 130. |

The deferral of states 2–3 is explicit, not silent: they are genuinely blocked
on §4.5 (brain-side inference proxy) and are re-run as part of F3's pass check,
where they belong. State 1 is the number that matters for the "can it sit on an
8 GB clinical laptop" fleet constraint, and it leaves ~6.4 GiB headroom. The
plan already requires re-measurement on real 8 GB hardware in F8 (§F1).

## Gate 4 — second-OS smoke test (DEFERRED — no second OS)

Confirmed (inspected this environment): only one desktop OS exists — Linux
Pop!_OS x86-64. No macOS or Windows install, dual-boot, WSL, or other-OS
filesystem is present. Docker is installed but runs only the brain's own
backend/frontend containers (not a second desktop OS). `qemu-system-x86_64` is
installed, but emulating a second full desktop OS to smoke-test a GUI Electron
app is not a representative test and requires OS media/licenses not present.

The second-OS smoke test therefore remains **owed before F8**, as it was at F0.
It is not skipped silently — it cannot be run in this environment.

## F1 pass check

| Check (plan §F1) | Result | Evidence |
| --- | --- | --- |
| no "eigent" string in shipped UI (`grep -ri eigent src/ --include=*.tsx`) | carried from F1 code | (F1 commits; not re-run this session) |
| light and dark both pass the theme verifier; brand green primary | carried from F1 code | (F1 commits; not re-run this session) |
| production build reaches a usable window (not blank) | **PASS** | CDP + screenshot this session (gate 2) |
| RAM measured in four states | PARTIAL | idle + leak this session; trivial-task + browser-turn deferred to F3 (gate 1) |
| prebuilt-cache drop test | **PASS** | cache already excluded from packaging (gate 1) |

The F1 gates that could be run without §4.5 pass. The two RAM states that need
a live model are bound to F3, where the model path is built.
