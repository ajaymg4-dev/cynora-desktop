// Repointing the eigent-cloud client surface (plan §F2.4, §0.5).
//
// Eigent's renderer calls `proxyFetch*('/api/v1/...')` against `eigent.ai`.
// §0.5 says those surfaces are **repointed, not deleted** — the screens stay,
// and what they read becomes the Cynora org's own entitlements. This module is
// where that repointing happens, so `http.ts` needs one edit rather than
// thirty and no call can quietly escape to the cloud: anything not handled
// here returns a typed `unavailable` instead of leaving the machine.
//
// Three destinations:
//   * the brain, via the main-process proxy (identity, entitlements, models);
//   * this machine, via the encrypted local config store (connector keys —
//     they are credentials for *local* toolkits, so they stay local);
//   * a typed refusal, for eigent-cloud concepts that have no Cynora meaning
//     (credits, invite codes, trial upgrades).

import { apiFetch } from '../auth/cynoraClient';

export type CompatResponse = {
  handled: boolean;
  status: number;
  data: any;
};

type Bootstrap = {
  allowed_models?: Array<{ id: string; owned_by?: string }>;
  flags?: Record<string, boolean>;
  policies?: unknown;
  org_id?: string;
};

let bootstrapCache: { at: number; value: Bootstrap } | null = null;
const BOOTSTRAP_TTL_MS = 60_000;

async function bootstrap(): Promise<Bootstrap> {
  const now = Date.now();
  if (bootstrapCache && now - bootstrapCache.at < BOOTSTRAP_TTL_MS) {
    return bootstrapCache.value;
  }
  const result = await apiFetch({ path: '/api/desktop/bootstrap' });
  const value = (result.ok ? (result.data as Bootstrap) : {}) || {};
  bootstrapCache = { at: now, value };
  return value;
}

/** Drop the cached entitlements (sign-out, server switch). */
export function resetCompatCache(): void {
  bootstrapCache = null;
}

function configsBridge() {
  const cynora = (window as any).cynora;
  return cynora?.configs ?? null;
}

const ok = (data: any): CompatResponse => ({ handled: true, status: 200, data });

const unavailable = (reason: string): CompatResponse => ({
  handled: true,
  status: 200,
  // Typed rather than thrown: these are decorative reads on screens that stay
  // (§0.5). A screen that asks "how many credits?" gets "not metered here",
  // not an exception that blanks the page.
  data: { unavailable: true, reason },
});

/**
 * Handle one eigent-cloud call. Returns `{handled: false}` for paths this
 * module does not own — `http.ts` then sends them to the brain, which answers
 * or 404s. Either way nothing reaches eigent.ai.
 */
export async function handleCloudRequest(
  method: string,
  url: string,
  body?: Record<string, any>
): Promise<CompatResponse> {
  const [path] = url.split('?');
  const query = url.includes('?') ? new URLSearchParams(url.split('?')[1]) : new URLSearchParams();

  // ---- connector credentials, kept on this machine ------------------------
  if (path === '/api/v1/configs') {
    const configs = configsBridge();
    if (!configs) return ok(method === 'GET' ? [] : {});
    if (method === 'GET') return ok(await configs.list());
    if (method === 'POST' || method === 'PUT') return ok(await configs.put(body || {}));
    if (method === 'DELETE') {
      return ok(
        await configs.remove({
          config_name: body?.config_name ?? query.get('config_name'),
          config_group: body?.config_group ?? query.get('config_group'),
        })
      );
    }
  }

  if (path === '/api/v1/config/info') {
    const configs = configsBridge();
    const list = configs ? await configs.list() : [];
    const name = query.get('config_name');
    const found = list.find((c: any) => c.config_name === name);
    return ok(found ?? {});
  }

  // ---- identity -----------------------------------------------------------
  if (path === '/api/v1/user/info' || path === '/api/v1/user') {
    const result = await apiFetch({ path: '/api/auth/me' });
    return { handled: true, status: result.status, data: result.data };
  }

  // ---- entitlements: the org, not a subscription --------------------------
  if (path === '/api/v1/subscription') {
    const boot = await bootstrap();
    return ok({
      // Shape kept close enough to eigent's that the screens render; the
      // meaning is ours. A Cynora org is not on a per-seat cloud plan, so
      // there is no trial, no expiry and no usage ceiling to report.
      plan: 'organisation',
      plan_name: 'Cynora organisation',
      status: 'active',
      is_trial: false,
      self_hosted: true,
      allowed_models: boot.allowed_models ?? [],
      flags: boot.flags ?? {},
    });
  }

  if (path === '/api/v1/user/current_credits') {
    return unavailable('Usage is metered against your organisation, not per user.');
  }

  if (path === '/api/v1/upgrade-trial-to-paid' || path === '/api/v1/user/invite_code') {
    return unavailable('This is a Cynora organisation account; there is no cloud plan to change.');
  }

  // ---- models the org allows (§0.5: the brain's list is authoritative) ----
  if (path === '/api/v1/providers' || path === '/api/v1/provider') {
    const boot = await bootstrap();
    return ok(
      (boot.allowed_models ?? []).map((model) => ({
        id: model.id,
        name: model.id,
        provider: 'cynora',
        owned_by: model.owned_by ?? 'cynora',
      }))
    );
  }

  if (path === '/api/v1/remote-sub-agent-providers') {
    return ok([]);
  }

  return { handled: false, status: 0, data: null };
}
