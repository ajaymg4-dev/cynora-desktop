// Owner mode fan-out. Ported from brain:desktop/electron/owner_mode.mjs (§F2.3).
//
// The owner sees several branches at once. Each branch is an independent server
// and the source of truth for its own data; this module only queries them in
// parallel and merges the answers. There is no central store, nothing is
// written, and each request carries only that host's own token (keychain
// entries are namespaced per host), so a branch can never receive another
// branch's credential.
//
// One slow or offline branch must not hide the others: every branch result is
// reported individually, including its failure.

import { hostOf } from './config.mjs'

const BRANCH_TIMEOUT_MS = 12_000

async function fetchBranch({ fetchImpl, getToken, branch, apiPath, timeoutMs }) {
  const host = hostOf(branch.host)
  const token = host ? await getToken(host) : null
  if (!token) {
    return {
      branch: branch.label,
      host: branch.host,
      ok: false,
      error: 'Not signed in to this branch',
    }
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const resp = await fetchImpl(`${branch.host}/api${apiPath}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    })
    if (!resp.ok) {
      return { branch: branch.label, host: branch.host, ok: false, error: `HTTP ${resp.status}` }
    }
    return { branch: branch.label, host: branch.host, ok: true, data: await resp.json() }
  } catch (err) {
    return {
      branch: branch.label,
      host: branch.host,
      ok: false,
      error: err?.name === 'AbortError' ? 'Timed out' : String(err?.message || err),
    }
  } finally {
    clearTimeout(timer)
  }
}

/** Query one API path across every configured branch, in parallel. */
export async function fanOut({
  fetchImpl,
  getToken,
  getBranches,
  apiPath,
  timeoutMs = BRANCH_TIMEOUT_MS,
}) {
  const branches = getBranches()
  if (branches.length === 0) return { branches: [], results: [], reachable: 0, unreachable: [] }
  const results = await Promise.all(
    branches.map((b) => fetchBranch({ fetchImpl, getToken, branch: b, apiPath, timeoutMs }))
  )
  return {
    branches: branches.map((b) => ({ host: b.host, label: b.label })),
    results,
    reachable: results.filter((r) => r.ok).length,
    unreachable: results.filter((r) => !r.ok).map((r) => ({ branch: r.branch, error: r.error })),
  }
}

/** The owner rollup: signals, obligations and pending approvals per branch. */
export async function ownerOverview(deps) {
  const [signals, obligations, approvals, documents] = await Promise.all([
    fanOut({ ...deps, apiPath: '/business/signals' }),
    fanOut({ ...deps, apiPath: '/business/obligations?window_days=30&limit=5' }),
    fanOut({ ...deps, apiPath: '/actions/approvals?status=pending' }),
    fanOut({ ...deps, apiPath: '/documents?limit=1' }),
  ])
  return { signals, obligations, approvals, documents, generated_at: new Date().toISOString() }
}
