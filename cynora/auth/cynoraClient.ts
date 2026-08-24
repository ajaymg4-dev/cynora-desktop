// ========= Copyright 2025-2026 @ Eigent.ai All Rights Reserved. =========
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.
// ========= Copyright 2025-2026 @ Eigent.ai All Rights Reserved. =========

// Renderer-side client for the Cynora session (plan §F2.2/§F2.3).
//
// Two transports, one interface:
//
//   * In the packaged desk, every call goes through `window.cynora` to the main
//     process, which holds the token in the OS keychain. The renderer never
//     sees a credential for the brain.
//   * In `npm run dev:web` there is no main process, so the same calls go
//     straight to the brain over HTTP with an in-memory token. That mode is for
//     development only, which is why the token is memory-only there too — a
//     reload signs you out rather than leaving a JWT on disk.
//
// Callers do not branch on which one is active; `isDesk()` exists only so the
// UI can explain the difference when it matters.

export type CynoraIdentity = {
  id: string;
  email: string;
  full_name: string;
  role: string;
  organization_id: string;
  organization_name?: string | null;
  account_type?: string;
  avatar_url?: string | null;
};

export type SignInMode = 'password' | 'register' | 'google';

export type SignInResult = {
  ok: boolean;
  identity?: CynoraIdentity;
  deviceId?: string | null;
  deviceBound?: boolean;
  bindingError?: string | null;
  error?: string;
  status?: number;
};

type ApiResult = {
  ok: boolean;
  status: number;
  headers: Record<string, string>;
  body: string;
};

type CynoraBridge = {
  getServerUrl(): Promise<string | null>;
  setServerUrl(url: string): Promise<string | null>;
  secureStorageAvailable(): Promise<boolean>;
  signIn(
    mode: SignInMode,
    payload: Record<string, unknown>
  ): Promise<SignInResult>;
  session(): Promise<{
    ok: boolean;
    signedIn: boolean;
    identity?: CynoraIdentity;
    deviceId?: string;
  }>;
  signOut(): Promise<{ cleared: boolean }>;
  deviceId(): Promise<string | null>;
  apiFetch(request: {
    method?: string;
    path: string;
    headers?: Record<string, string>;
    body?: unknown;
  }): Promise<ApiResult>;
  localToken(): Promise<string | null>;
  reportPresence(presence: {
    activeSessions?: number;
    grantedRootCount?: number;
  }): Promise<unknown>;
  on(channel: string, cb: (payload: any) => void): () => void;
  /** §F4.4 — hand a file to the OS. `apps` always has at least "System default". */
  os?: {
    appsForFile(
      filePath: string
    ): Promise<
      { id: string; name: string; exec?: string; isDefault?: boolean }[]
    >;
    openWith(
      filePath: string,
      appId?: string
    ): Promise<{
      ok: boolean;
      opened?: string;
      error?: string;
      fallbackFrom?: string;
    }>;
    reveal(filePath: string): Promise<{ ok: boolean }>;
    fileIcon(
      filePath: string
    ): Promise<{ ok: boolean; kind: string; dataUrl?: string }>;
  };
};

export type CynoraOsBridge = NonNullable<CynoraBridge['os']>;

declare global {
  interface Window {
    cynora?: CynoraBridge;
  }
}

export function bridge(): CynoraBridge | null {
  return typeof window !== 'undefined' && window.cynora ? window.cynora : null;
}

/** True in the packaged desk, false under `dev:web`. */
export function isDesk(): boolean {
  return bridge() !== null;
}

// ---------------------------------------------------------------------------
// Web fallback state. Never persisted — see the module comment.
// ---------------------------------------------------------------------------

let webToken: string | null = null;
let webServerUrl =
  (import.meta.env.VITE_CYNORA_SERVER_URL as string | undefined)?.replace(
    /\/$/,
    ''
  ) || 'http://localhost:8000';

export async function getServerUrl(): Promise<string> {
  const b = bridge();
  if (b) return (await b.getServerUrl()) || '';
  return webServerUrl;
}

export async function setServerUrl(url: string): Promise<string> {
  const cleaned = url.trim().replace(/\/$/, '');
  const b = bridge();
  if (b) return (await b.setServerUrl(cleaned)) || '';
  webServerUrl = cleaned;
  return webServerUrl;
}

/** The token for the local agent runtime only. Null when signed out. */
export async function localToken(): Promise<string | null> {
  const b = bridge();
  if (b) return await b.localToken();
  return webToken;
}

const AUTH_PATHS: Record<SignInMode, string> = {
  password: '/api/auth/login',
  register: '/api/auth/register',
  google: '/api/auth/google',
};

export async function signIn(
  mode: SignInMode,
  payload: Record<string, unknown>
): Promise<SignInResult> {
  const b = bridge();
  if (b) return await b.signIn(mode, payload);

  // Web fallback: no keychain, no device binding.
  const base = await getServerUrl();
  try {
    const response = await fetch(`${base}${AUTH_PATHS[mode]}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        error: readDetail(body) || 'Sign-in failed.',
      };
    }
    webToken = body.access_token;
    const identity = await fetchIdentity();
    if (!identity) {
      webToken = null;
      return {
        ok: false,
        error: 'The session token was rejected immediately after sign-in.',
      };
    }
    return { ok: true, identity, deviceBound: false, deviceId: null };
  } catch (err) {
    return { ok: false, error: `Cynora server unreachable: ${describe(err)}` };
  }
}

export async function restoreSession(): Promise<{
  signedIn: boolean;
  identity?: CynoraIdentity;
  deviceId?: string | null;
}> {
  const b = bridge();
  if (b) {
    const result = await b.session();
    return {
      signedIn: !!result?.signedIn,
      identity: result?.identity,
      deviceId: result?.deviceId,
    };
  }
  if (!webToken) return { signedIn: false };
  const identity = await fetchIdentity();
  return identity ? { signedIn: true, identity } : { signedIn: false };
}

export async function signOut(): Promise<void> {
  const b = bridge();
  if (b) {
    await b.signOut();
    return;
  }
  webToken = null;
}

async function fetchIdentity(): Promise<CynoraIdentity | undefined> {
  const result = await apiFetch({ path: '/api/auth/me' });
  return result.ok ? (result.data as CynoraIdentity) : undefined;
}

/**
 * One brain API call. In the desk this is the ported api-proxy: the token is
 * attached in the main process. `data` is the parsed body, or the raw text
 * when the response is not JSON.
 */
export async function apiFetch(request: {
  method?: string;
  path: string;
  headers?: Record<string, string>;
  body?: unknown;
}): Promise<{ ok: boolean; status: number; data: unknown; error?: string }> {
  const b = bridge();
  if (b) {
    const result = await b.apiFetch(request);
    return {
      ok: result.ok,
      status: result.status,
      data: parse(result.body),
      error: errorOf(result),
    };
  }

  const base = await getServerUrl();
  const headers: Record<string, string> = { ...(request.headers || {}) };
  if (webToken) headers['Authorization'] = `Bearer ${webToken}`;
  const hasBody = request.body != null && (request.method || 'GET') !== 'GET';
  if (hasBody)
    headers['Content-Type'] = headers['Content-Type'] || 'application/json';

  try {
    const response = await fetch(`${base}${request.path}`, {
      method: request.method || 'GET',
      headers,
      body: hasBody ? JSON.stringify(request.body) : undefined,
    });
    const text = await response.text();
    const data = parse(text);
    return {
      ok: response.ok,
      status: response.status,
      data,
      error: response.ok
        ? undefined
        : readDetail(data) || `HTTP ${response.status}`,
    };
  } catch (err) {
    return {
      ok: false,
      status: 502,
      data: null,
      error: `Cynora server unreachable: ${describe(err)}`,
    };
  }
}

/** Subscribe to revocation. Returns an unsubscribe function. */
export function onSessionRevoked(
  cb: (payload: { reason?: string }) => void
): () => void {
  const b = bridge();
  if (!b) return () => {};
  return b.on('cynora:session-revoked', cb);
}

function parse(body: string): unknown {
  try {
    return JSON.parse(body);
  } catch {
    return body;
  }
}

function errorOf(result: ApiResult): string | undefined {
  if (result.ok) return undefined;
  return readDetail(parse(result.body)) || `HTTP ${result.status}`;
}

function readDetail(body: unknown): string {
  if (!body || typeof body !== 'object') return '';
  const detail = (body as { detail?: unknown }).detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail) && detail[0] && typeof detail[0] === 'object') {
    const msg = (detail[0] as { msg?: unknown }).msg;
    if (typeof msg === 'string') return msg;
  }
  return '';
}

function describe(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}
