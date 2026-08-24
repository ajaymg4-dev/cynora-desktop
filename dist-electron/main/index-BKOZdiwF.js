var Br = Object.defineProperty;
var Vr = (e, n, t) => n in e ? Br(e, n, { enumerable: !0, configurable: !0, writable: !0, value: t }) : e[n] = t;
var ke = (e, n, t) => Vr(e, typeof n != "symbol" ? n + "" : n, t);
import kt from "axios";
import { safeStorage as se, app as S, ipcMain as P, net as zr, BrowserWindow as tn, shell as be, WebContentsView as Mr, protocol as Ao, nativeTheme as Ei, session as Ie, dialog as Xn, Menu as Wr } from "electron";
import c from "electron-log";
import ie from "node:fs/promises";
import f from "node:path";
import Me, { randomUUID as Hr, randomBytes as qr } from "node:crypto";
import Z, { homedir as Re } from "node:os";
import zn, { promisify as Gr } from "util";
import Dt from "stream";
import y from "path";
import * as Jr from "http";
import Kr from "http";
import Xr from "https";
import Yr from "url";
import x from "fs";
import Qr from "crypto";
import V from "fs/promises";
import Zr from "mime";
import { spawn as ga } from "node:child_process";
import v, { existsSync as me } from "node:fs";
import gn from "node:http";
import { URL as Oo, fileURLToPath as ec } from "node:url";
import Xt from "tree-kill";
import nc from "constants";
import Lo from "assert";
import ba from "mammoth";
import tc from "node:https";
import ic from "papaparse";
import * as wa from "unzipper";
import { parseStringPromise as Yt } from "xml2js";
import Io from "archiver";
import { execFileSync as ac, execSync as No, spawn as ce, exec as oc } from "child_process";
import * as Sa from "net";
import ne from "os";
import sc from "koffi";
import { createRequire as Fo } from "node:module";
const rc = "cynora_token", cc = "cynora_device";
function Hi(e) {
  return `${rc}:${e}`;
}
function lc(e) {
  return `${cc}:${e}`;
}
function ge(e) {
  if (!e) return "";
  try {
    return new URL(e).host;
  } catch {
    return "";
  }
}
const pc = /* @__PURE__ */ new Set([
  "host",
  "origin",
  "referer",
  "authorization",
  "content-length",
  "connection"
]);
function uc(e = {}) {
  const n = {};
  for (const [t, i] of Object.entries(e))
    i != null && (pc.has(t.toLowerCase()) || (n[t] = String(i)));
  return n;
}
async function dc({
  fetchImpl: e,
  getServerUrl: n,
  getToken: t,
  getDeviceId: i,
  method: a = "GET",
  path: o = "/",
  headers: s = {},
  body: r
}) {
  const l = ((n == null ? void 0 : n()) || "").replace(/\/$/, "");
  if (!l)
    return ka(502, { detail: "No Cynora server configured" });
  const u = `${l}${o.startsWith("/") ? o : `/${o}`}`, p = uc(s), d = ge(l), m = d ? await (t == null ? void 0 : t(d)) : null;
  m && (p.Authorization = `Bearer ${m}`);
  const h = d ? await (i == null ? void 0 : i(d)) : null;
  h && (p["X-Cynora-Device"] = h);
  const g = a !== "GET" && a !== "HEAD" && r != null;
  g && !Object.keys(p).some((_) => _.toLowerCase() === "content-type") && (p["Content-Type"] = "application/json");
  try {
    const _ = await e(u, {
      method: a,
      headers: p,
      body: g ? typeof r == "string" ? r : JSON.stringify(r) : void 0,
      redirect: "manual"
      // never follow — OAuth redirects are handled by oauth.mjs
    }), w = await _.text();
    return {
      ok: _.status < 400,
      status: _.status,
      headers: mc(_.headers),
      body: w
    };
  } catch (_) {
    return ka(502, {
      detail: `Cynora server unreachable: ${(_ == null ? void 0 : _.message) || String(_)}`
    });
  }
}
function mc(e) {
  const n = {};
  return e && typeof e.forEach == "function" && e.forEach((t, i) => {
    n[String(i).toLowerCase()] = t;
  }), n;
}
function ka(e, n) {
  return {
    ok: !1,
    status: e,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(n)
  };
}
const Pi = () => f.join(S.getPath("userData"), "cynora-configs.json");
async function qi() {
  try {
    return JSON.parse(await ie.readFile(Pi(), "utf8"));
  } catch {
    return {};
  }
}
async function Ro(e) {
  await ie.mkdir(f.dirname(Pi()), { recursive: !0 }), await ie.writeFile(Pi(), JSON.stringify(e, null, 2));
}
function fc(e) {
  if (typeof e != "string") return e;
  if (!se.isEncryptionAvailable()) return null;
  try {
    return se.decryptString(Buffer.from(e, "base64"));
  } catch {
    return null;
  }
}
async function hc(e) {
  const t = (await qi())[e] || {};
  return Object.entries(t).map(([i, a]) => ({
    id: i,
    config_name: a.config_name ?? i,
    config_group: a.config_group ?? "",
    config_value: fc(a.value) ?? ""
  }));
}
async function vc(e, { config_name: n, config_group: t, config_value: i }) {
  if (!se.isEncryptionAvailable())
    throw new Error("OS secure storage is unavailable; cannot persist credentials");
  const a = await qi(), o = a[e] || (a[e] = {}), s = `${t || ""}:${n}`;
  return o[s] = {
    config_name: n,
    config_group: t || "",
    value: se.encryptString(String(i ?? "")).toString("base64")
  }, await Ro(a), { id: s, config_name: n, config_group: t || "" };
}
async function xc(e, { config_name: n, config_group: t }) {
  const i = await qi(), a = i[e];
  if (!a) return { deleted: !1 };
  const o = `${t || ""}:${n}`, s = o in a;
  return delete a[o], await Ro(i), { deleted: s };
}
const ji = () => f.join(S.getPath("userData"), "cynora-connection.json");
let Ee = null;
const yc = /* @__PURE__ */ new Set();
function de() {
  return Ee;
}
async function gc(e) {
  Ee = (e || "").trim().replace(/\/$/, "") || null, await ie.mkdir(f.dirname(ji()), { recursive: !0 }), await ie.writeFile(ji(), JSON.stringify({ serverUrl: Ee }, null, 2));
  for (const t of yc) t(Ee);
  return Ee;
}
async function bc(e = "") {
  try {
    const n = await ie.readFile(ji(), "utf8");
    Ee = JSON.parse(n).serverUrl || null;
  } catch {
    Ee = null;
  }
  return !Ee && e && (Ee = e.trim().replace(/\/$/, "") || null), Ee;
}
const Ci = () => f.join(S.getPath("userData"), "cynora-branches.json");
let Pe = [];
function Ln() {
  return [...Pe];
}
async function wc() {
  try {
    const e = await ie.readFile(Ci(), "utf8"), n = JSON.parse(e);
    Pe = Array.isArray(n) ? n : [];
  } catch {
    Pe = [];
  }
  return Ln();
}
async function Uo() {
  await ie.mkdir(f.dirname(Ci()), { recursive: !0 }), await ie.writeFile(Ci(), JSON.stringify(Pe, null, 2));
}
async function Sc({ host: e, label: n }) {
  const t = (e || "").trim().replace(/\/$/, "");
  if (!t) throw new Error("host is required");
  return Pe.some((i) => i.host === t) ? Pe = Pe.map(
    (i) => i.host === t ? { ...i, label: n || i.label } : i
  ) : Pe.push({ host: t, label: n || new URL(t).host }), await Uo(), Ln();
}
async function kc(e) {
  return Pe = Pe.filter((n) => n.host !== e), await Uo(), Ln();
}
const _c = 6e4;
function Gi(e = {}) {
  const n = e.platform ?? Z.platform();
  return {
    device_name: e.hostname ?? Z.hostname(),
    platform: n,
    os_version: e.osVersion ?? Z.release(),
    arch: e.arch ?? Z.arch(),
    app_version: e.appVersion ?? "",
    runtime_version: e.runtimeVersion ?? "",
    cpu_count: e.cpuCount ?? Z.cpus().length,
    total_memory_mb: Math.round((e.totalMemory ?? Z.totalmem()) / (1024 * 1024)),
    locale: e.locale ?? Intl.DateTimeFormat().resolvedOptions().locale ?? "",
    timezone: e.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? ""
  };
}
async function Ji(e, n) {
  const t = ge(n);
  if (!t) throw new Error("Cannot resolve the brain host; is the server URL set?");
  const i = lc(t), a = await e.get(i);
  if (a) return a;
  const o = Hr();
  return await e.set(i, o), o;
}
async function Ec({ fetchImpl: e, brainUrl: n, token: t, deviceId: i, machine: a }) {
  const o = await e(`${Bo(n)}/api/desktop/devices/register`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${t}`
    },
    body: JSON.stringify({ device_id: i, ...a ?? Gi() })
  });
  if (!o.ok)
    throw new Error(`Device registration failed (${o.status})`);
  const s = await o.json();
  return { device: s.device, token: s.access_token };
}
async function Pc({
  fetchImpl: e,
  brainUrl: n,
  token: t,
  deviceId: i,
  appVersion: a = "",
  activeSessions: o = 0,
  brainReachable: s = !0,
  grantedRootCount: r = 0
}) {
  const l = await e(`${Bo(n)}/api/desktop/devices/heartbeat`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${t}`,
      "x-cynora-device": i
    },
    body: JSON.stringify({
      device_id: i,
      app_version: a,
      active_sessions: Number(o) || 0,
      brain_reachable: !!s,
      granted_root_count: Number(r) || 0
    })
  });
  if (l.status === 403) {
    const u = await Cc(l), p = new Error(u || "This device has been revoked.");
    throw p.revoked = !0, p;
  }
  return l.ok;
}
function jc(e) {
  const {
    onRevoked: n,
    intervalMs: t = _c,
    setIntervalImpl: i = setInterval,
    clearIntervalImpl: a = clearInterval
  } = e, o = i(async () => {
    var s;
    try {
      await Pc({ ...e, ...((s = e.state) == null ? void 0 : s.call(e)) ?? {} });
    } catch (r) {
      r.revoked && typeof n == "function" && n(r);
    }
  }, t);
  return typeof (o == null ? void 0 : o.unref) == "function" && o.unref(), () => a(o);
}
function Bo(e) {
  return String(e ?? "").replace(/\/$/, "");
}
async function Cc(e) {
  try {
    const n = await e.json();
    return (n == null ? void 0 : n.detail) ?? "";
  } catch {
    return "";
  }
}
const Ti = () => f.join(S.getPath("userData"), "keystore.json");
async function Mn() {
  try {
    const e = await ie.readFile(Ti(), "utf8");
    return JSON.parse(e);
  } catch {
    return {};
  }
}
async function Ki(e) {
  await ie.mkdir(f.dirname(Ti()), { recursive: !0 }), await ie.writeFile(Ti(), JSON.stringify(e, null, 2));
}
async function Tc(e, n) {
  if (!se.isEncryptionAvailable())
    throw new Error("OS secure storage is unavailable; cannot persist credentials");
  const t = se.encryptString(n), i = await Mn();
  i[Hi(e)] = t.toString("base64"), await Ki(i);
}
async function Dc(e) {
  if (!se.isEncryptionAvailable()) return null;
  const t = (await Mn())[Hi(e)];
  if (!t) return null;
  try {
    return se.decryptString(Buffer.from(t, "base64"));
  } catch {
    return null;
  }
}
async function $c(e) {
  const n = await Mn();
  delete n[Hi(e)], await Ki(n);
}
async function Ac(e) {
  if (!se.isEncryptionAvailable()) return null;
  const t = (await Mn())[e];
  if (!t) return null;
  try {
    return se.decryptString(Buffer.from(t, "base64"));
  } catch {
    return null;
  }
}
async function Oc(e, n) {
  if (!se.isEncryptionAvailable())
    throw new Error("OS secure storage is unavailable; cannot persist credentials");
  const t = await Mn();
  t[e] = se.encryptString(n).toString("base64"), await Ki(t);
}
const Te = {
  get: Ac,
  set: Oc,
  getToken: Dc,
  setToken: Tc,
  clearToken: $c
}, Lc = "/api/sources/oauth/desktop-callback";
async function Ic({
  fetchImpl: e,
  getServerUrl: n,
  getToken: t,
  provider: i,
  searchParams: a
}) {
  const o = String((n == null ? void 0 : n()) || "").replace(/\/$/, "");
  if (!o) throw new Error("No Cynora server configured for OAuth exchange");
  const s = ge(o), r = s ? await t(s) : null, l = new URLSearchParams(a).toString(), u = `${o}${Lc}?provider=${encodeURIComponent(i)}${l ? `&${l}` : ""}`, p = {};
  r && (p.authorization = `Bearer ${r}`);
  const d = await e(u, { headers: p });
  let m = {};
  try {
    m = await d.json();
  } catch {
    m = {};
  }
  return { status: d.status, ok: d.ok, body: m };
}
function Nc(e) {
  let n;
  try {
    n = new URL(e);
  } catch {
    return null;
  }
  if (n.protocol !== "cynora:" || !`${n.hostname}${n.pathname}`.includes("oauth")) return null;
  const t = {};
  for (const [a, o] of n.searchParams.entries())
    a !== "provider" && (t[a] = o);
  const i = n.searchParams.get("provider");
  return i ? { provider: i, searchParams: t } : null;
}
const Fc = 12e3;
async function Rc({ fetchImpl: e, getToken: n, branch: t, apiPath: i, timeoutMs: a }) {
  const o = ge(t.host), s = o ? await n(o) : null;
  if (!s)
    return {
      branch: t.label,
      host: t.host,
      ok: !1,
      error: "Not signed in to this branch"
    };
  const r = new AbortController(), l = setTimeout(() => r.abort(), a);
  try {
    const u = await e(`${t.host}/api${i}`, {
      headers: { Authorization: `Bearer ${s}` },
      signal: r.signal
    });
    return u.ok ? { branch: t.label, host: t.host, ok: !0, data: await u.json() } : { branch: t.label, host: t.host, ok: !1, error: `HTTP ${u.status}` };
  } catch (u) {
    return {
      branch: t.label,
      host: t.host,
      ok: !1,
      error: (u == null ? void 0 : u.name) === "AbortError" ? "Timed out" : String((u == null ? void 0 : u.message) || u)
    };
  } finally {
    clearTimeout(l);
  }
}
async function jn({
  fetchImpl: e,
  getToken: n,
  getBranches: t,
  apiPath: i,
  timeoutMs: a = Fc
}) {
  const o = t();
  if (o.length === 0) return { branches: [], results: [], reachable: 0, unreachable: [] };
  const s = await Promise.all(
    o.map((r) => Rc({ fetchImpl: e, getToken: n, branch: r, apiPath: i, timeoutMs: a }))
  );
  return {
    branches: o.map((r) => ({ host: r.host, label: r.label })),
    results: s,
    reachable: s.filter((r) => r.ok).length,
    unreachable: s.filter((r) => !r.ok).map((r) => ({ branch: r.branch, error: r.error }))
  };
}
async function Uc(e) {
  const [n, t, i, a] = await Promise.all([
    jn({ ...e, apiPath: "/business/signals" }),
    jn({ ...e, apiPath: "/business/obligations?window_days=30&limit=5" }),
    jn({ ...e, apiPath: "/actions/approvals?status=pending" }),
    jn({ ...e, apiPath: "/documents?limit=1" })
  ]);
  return { signals: n, obligations: t, approvals: i, documents: a, generated_at: (/* @__PURE__ */ new Date()).toISOString() };
}
function Wn(e) {
  return String(e || "").replace(/\/$/, "");
}
async function Vo(e) {
  try {
    return await e.json();
  } catch {
    return {};
  }
}
function _a(e, n, t) {
  var s;
  const i = n == null ? void 0 : n.detail, a = typeof i == "string" ? i : Array.isArray(i) && ((s = i[0]) != null && s.msg) ? i[0].msg : t, o = new Error(a);
  return o.status = e, o;
}
async function Bc({ fetchImpl: e, brainUrl: n, path: t, payload: i }) {
  const a = Wn(n);
  if (!a) throw new Error("No Cynora server configured");
  const o = await e(`${a}/api/auth${t}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(i)
  }), s = await Vo(o);
  if (!o.ok)
    throw _a(o.status, s, "Sign-in failed. Check your details and try again.");
  const r = s == null ? void 0 : s.access_token;
  if (!r) throw _a(500, s, "The server did not return a session token.");
  return r;
}
async function zo({ fetchImpl: e, brainUrl: n, token: t, deviceId: i }) {
  const a = Wn(n);
  if (!a || !t) return null;
  const o = { authorization: `Bearer ${t}` };
  i && (o["x-cynora-device"] = i);
  const s = await e(`${a}/api/auth/me`, { headers: o });
  return s.ok ? await Vo(s) : null;
}
async function Vc({
  fetchImpl: e,
  store: n,
  brainUrl: t,
  path: i,
  payload: a,
  machine: o
}) {
  const s = Wn(t), r = ge(s);
  if (!r) throw new Error("The Cynora server URL is not a valid address.");
  const l = await Bc({ fetchImpl: e, brainUrl: s, path: i, payload: a }), u = await Ji(n, s);
  let p = l, d = null, m = null;
  try {
    const g = await Ec({
      fetchImpl: e,
      brainUrl: s,
      token: l,
      deviceId: u,
      machine: o ?? Gi()
    });
    p = g.token || l, d = g.device ?? null;
  } catch (g) {
    m = String((g == null ? void 0 : g.message) || g);
  }
  await n.setToken(r, p);
  const h = await zo({ fetchImpl: e, brainUrl: s, token: p, deviceId: u });
  if (!h)
    throw await n.clearToken(r), new Error("The session token was rejected immediately after sign-in.");
  return { identity: h, device: d, deviceId: u, deviceBound: !m, bindingError: m };
}
async function zc({ fetchImpl: e, store: n, brainUrl: t }) {
  const i = Wn(t), a = ge(i);
  if (!a) return null;
  const o = await n.getToken(a);
  if (!o) return null;
  const s = await Ji(n, i), r = await zo({ fetchImpl: e, brainUrl: i, token: o, deviceId: s });
  return r ? { identity: r, deviceId: s } : null;
}
async function Mc({ store: e, brainUrl: n }) {
  const t = ge(Wn(n));
  return t ? (await e.clearToken(t), { cleared: !0 }) : { cleared: !1 };
}
const pn = (...e) => zr.fetch(...e), q = {
  deviceId: null,
  token: null,
  stopHeartbeat: null,
  activeSessions: 0,
  grantedRootCount: 0,
  brainReachable: !0
};
async function pt() {
  const e = ge(de()), n = e ? await Te.getToken(e) : null;
  return q.token = n, n;
}
function Wc() {
  return {
    CYNORA_BRAIN_URL: de() || "",
    CYNORA_TOKEN: q.token || ""
  };
}
function In() {
  q.stopHeartbeat && (q.stopHeartbeat(), q.stopHeartbeat = null);
}
async function Ea(e) {
  In();
  const n = de();
  !n || !q.deviceId || (q.stopHeartbeat = jc({
    fetchImpl: pn,
    brainUrl: n,
    deviceId: q.deviceId,
    appVersion: S.getVersion(),
    token: await pt(),
    state: () => ({
      activeSessions: q.activeSessions,
      grantedRootCount: q.grantedRootCount,
      brainReachable: q.brainReachable
    }),
    onRevoked: async (t) => {
      In();
      const i = ge(de());
      i && await Te.clearToken(i), e == null || e("cynora:session-revoked", { reason: String((t == null ? void 0 : t.message) || t) });
    }
  }));
}
async function Hc({ sendToRenderer: e, defaultServerUrl: n = "" } = {}) {
  await bc(n), await wc(), P.handle("cynora:get-server-url", () => de()), P.handle("cynora:set-server-url", async (a, o) => (In(), await gc(o))), P.handle("cynora:secure-storage-available", () => se.isEncryptionAvailable()), P.handle("cynora:sign-in", async (a, { mode: o, payload: s } = {}) => {
    const r = o === "register" ? "/register" : o === "google" ? "/google" : "/login";
    try {
      const l = await Vc({
        fetchImpl: pn,
        store: Te,
        brainUrl: de(),
        path: r,
        payload: s || {},
        machine: {
          ...Gi(),
          app_version: S.getVersion(),
          runtime_version: process.versions.node
        }
      });
      return q.deviceId = l.deviceId, await pt(), await Ea(e), { ok: !0, ...l };
    } catch (l) {
      return { ok: !1, error: String((l == null ? void 0 : l.message) || l), status: (l == null ? void 0 : l.status) ?? 0 };
    }
  }), P.handle("cynora:session", async () => {
    try {
      const a = await zc({
        fetchImpl: pn,
        store: Te,
        brainUrl: de()
      });
      return a ? (q.deviceId = a.deviceId, await pt(), await Ea(e), { ok: !0, signedIn: !0, ...a }) : { ok: !1, signedIn: !1 };
    } catch (a) {
      return { ok: !1, signedIn: !1, error: String((a == null ? void 0 : a.message) || a) };
    }
  }), P.handle("cynora:sign-out", async () => {
    In();
    const a = await Mc({ store: Te, brainUrl: de() });
    return q.token = null, a;
  }), P.handle("cynora:api-fetch", async (a, { method: o, path: s, headers: r, body: l } = {}) => {
    const u = await dc({
      fetchImpl: pn,
      getServerUrl: de,
      getToken: Te.getToken,
      getDeviceId: async () => q.deviceId,
      method: o,
      path: s,
      headers: r,
      body: l
    });
    return q.brainReachable = u.status !== 502, u;
  }), P.handle("cynora:local-token", () => pt()), P.handle("cynora:presence", (a, { activeSessions: o, grantedRootCount: s } = {}) => (Number.isFinite(o) && (q.activeSessions = Number(o)), Number.isFinite(s) && (q.grantedRootCount = Number(s)), { activeSessions: q.activeSessions, grantedRootCount: q.grantedRootCount })), P.handle("cynora:configs-list", () => hc(ge(de()))), P.handle(
    "cynora:configs-put",
    (a, o) => vc(ge(de()), o || {})
  ), P.handle(
    "cynora:configs-delete",
    (a, o) => xc(ge(de()), o || {})
  );
  const t = { fetchImpl: pn, getToken: Te.getToken, getBranches: Ln };
  P.handle("cynora:branches", () => Ln()), P.handle("cynora:branch-add", (a, { host: o, label: s } = {}) => Sc({ host: o, label: s })), P.handle("cynora:branch-remove", (a, o) => kc(o)), P.handle("cynora:owner-overview", () => Uc(t)), P.handle("cynora:owner-fanout", (a, o) => jn({ ...t, apiPath: o }));
  const i = de();
  if (i)
    try {
      q.deviceId = await Ji(Te, i);
    } catch {
      q.deviceId = null;
    }
  P.handle("cynora:device-id", () => q.deviceId);
}
async function qc(e, n) {
  const t = Nc(e);
  if (!t) return null;
  const i = await Ic({
    fetchImpl: pn,
    getServerUrl: de,
    getToken: Te.getToken,
    provider: t.provider,
    searchParams: t.searchParams
  });
  return n == null || n("cynora:oauth-captured", { provider: t.provider, ...i }), i;
}
function Gc() {
  In();
}
var Di = typeof globalThis < "u" ? globalThis : typeof window < "u" ? window : typeof global < "u" ? global : typeof self < "u" ? self : {};
function Mo(e) {
  return e && e.__esModule && Object.prototype.hasOwnProperty.call(e, "default") ? e.default : e;
}
var Wo = Dt.Stream, Jc = zn, Kc = we;
function we() {
  this.source = null, this.dataSize = 0, this.maxDataSize = 1024 * 1024, this.pauseStream = !0, this._maxDataSizeExceeded = !1, this._released = !1, this._bufferedEvents = [];
}
Jc.inherits(we, Wo);
we.create = function(e, n) {
  var t = new this();
  n = n || {};
  for (var i in n)
    t[i] = n[i];
  t.source = e;
  var a = e.emit;
  return e.emit = function() {
    return t._handleEmit(arguments), a.apply(e, arguments);
  }, e.on("error", function() {
  }), t.pauseStream && e.pause(), t;
};
Object.defineProperty(we.prototype, "readable", {
  configurable: !0,
  enumerable: !0,
  get: function() {
    return this.source.readable;
  }
});
we.prototype.setEncoding = function() {
  return this.source.setEncoding.apply(this.source, arguments);
};
we.prototype.resume = function() {
  this._released || this.release(), this.source.resume();
};
we.prototype.pause = function() {
  this.source.pause();
};
we.prototype.release = function() {
  this._released = !0, this._bufferedEvents.forEach((function(e) {
    this.emit.apply(this, e);
  }).bind(this)), this._bufferedEvents = [];
};
we.prototype.pipe = function() {
  var e = Wo.prototype.pipe.apply(this, arguments);
  return this.resume(), e;
};
we.prototype._handleEmit = function(e) {
  if (this._released) {
    this.emit.apply(this, e);
    return;
  }
  e[0] === "data" && (this.dataSize += e[1].length, this._checkIfMaxDataSizeExceeded()), this._bufferedEvents.push(e);
};
we.prototype._checkIfMaxDataSizeExceeded = function() {
  if (!this._maxDataSizeExceeded && !(this.dataSize <= this.maxDataSize)) {
    this._maxDataSizeExceeded = !0;
    var e = "DelayedStream#maxDataSize of " + this.maxDataSize + " bytes exceeded.";
    this.emit("error", new Error(e));
  }
};
var Xc = zn, Ho = Dt.Stream, Pa = Kc, Yc = K;
function K() {
  this.writable = !1, this.readable = !0, this.dataSize = 0, this.maxDataSize = 2 * 1024 * 1024, this.pauseStreams = !0, this._released = !1, this._streams = [], this._currentStream = null, this._insideLoop = !1, this._pendingNext = !1;
}
Xc.inherits(K, Ho);
K.create = function(e) {
  var n = new this();
  e = e || {};
  for (var t in e)
    n[t] = e[t];
  return n;
};
K.isStreamLike = function(e) {
  return typeof e != "function" && typeof e != "string" && typeof e != "boolean" && typeof e != "number" && !Buffer.isBuffer(e);
};
K.prototype.append = function(e) {
  var n = K.isStreamLike(e);
  if (n) {
    if (!(e instanceof Pa)) {
      var t = Pa.create(e, {
        maxDataSize: 1 / 0,
        pauseStream: this.pauseStreams
      });
      e.on("data", this._checkDataSize.bind(this)), e = t;
    }
    this._handleErrors(e), this.pauseStreams && e.pause();
  }
  return this._streams.push(e), this;
};
K.prototype.pipe = function(e, n) {
  return Ho.prototype.pipe.call(this, e, n), this.resume(), e;
};
K.prototype._getNext = function() {
  if (this._currentStream = null, this._insideLoop) {
    this._pendingNext = !0;
    return;
  }
  this._insideLoop = !0;
  try {
    do
      this._pendingNext = !1, this._realGetNext();
    while (this._pendingNext);
  } finally {
    this._insideLoop = !1;
  }
};
K.prototype._realGetNext = function() {
  var e = this._streams.shift();
  if (typeof e > "u") {
    this.end();
    return;
  }
  if (typeof e != "function") {
    this._pipeNext(e);
    return;
  }
  var n = e;
  n((function(t) {
    var i = K.isStreamLike(t);
    i && (t.on("data", this._checkDataSize.bind(this)), this._handleErrors(t)), this._pipeNext(t);
  }).bind(this));
};
K.prototype._pipeNext = function(e) {
  this._currentStream = e;
  var n = K.isStreamLike(e);
  if (n) {
    e.on("end", this._getNext.bind(this)), e.pipe(this, { end: !1 });
    return;
  }
  var t = e;
  this.write(t), this._getNext();
};
K.prototype._handleErrors = function(e) {
  var n = this;
  e.on("error", function(t) {
    n._emitError(t);
  });
};
K.prototype.write = function(e) {
  this.emit("data", e);
};
K.prototype.pause = function() {
  this.pauseStreams && (this.pauseStreams && this._currentStream && typeof this._currentStream.pause == "function" && this._currentStream.pause(), this.emit("pause"));
};
K.prototype.resume = function() {
  this._released || (this._released = !0, this.writable = !0, this._getNext()), this.pauseStreams && this._currentStream && typeof this._currentStream.resume == "function" && this._currentStream.resume(), this.emit("resume");
};
K.prototype.end = function() {
  this._reset(), this.emit("end");
};
K.prototype.destroy = function() {
  this._reset(), this.emit("close");
};
K.prototype._reset = function() {
  this.writable = !1, this._streams = [], this._currentStream = null;
};
K.prototype._checkDataSize = function() {
  if (this._updateDataSize(), !(this.dataSize <= this.maxDataSize)) {
    var e = "DelayedStream#maxDataSize of " + this.maxDataSize + " bytes exceeded.";
    this._emitError(new Error(e));
  }
};
K.prototype._updateDataSize = function() {
  this.dataSize = 0;
  var e = this;
  this._streams.forEach(function(n) {
    n.dataSize && (e.dataSize += n.dataSize);
  }), this._currentStream && this._currentStream.dataSize && (this.dataSize += this._currentStream.dataSize);
};
K.prototype._emitError = function(e) {
  this._reset(), this.emit("error", e);
};
var qo = {};
const Qc = {
  "application/1d-interleaved-parityfec": {
    source: "iana"
  },
  "application/3gpdash-qoe-report+xml": {
    source: "iana",
    charset: "UTF-8",
    compressible: !0
  },
  "application/3gpp-ims+xml": {
    source: "iana",
    compressible: !0
  },
  "application/3gpphal+json": {
    source: "iana",
    compressible: !0
  },
  "application/3gpphalforms+json": {
    source: "iana",
    compressible: !0
  },
  "application/a2l": {
    source: "iana"
  },
  "application/ace+cbor": {
    source: "iana"
  },
  "application/activemessage": {
    source: "iana"
  },
  "application/activity+json": {
    source: "iana",
    compressible: !0
  },
  "application/alto-costmap+json": {
    source: "iana",
    compressible: !0
  },
  "application/alto-costmapfilter+json": {
    source: "iana",
    compressible: !0
  },
  "application/alto-directory+json": {
    source: "iana",
    compressible: !0
  },
  "application/alto-endpointcost+json": {
    source: "iana",
    compressible: !0
  },
  "application/alto-endpointcostparams+json": {
    source: "iana",
    compressible: !0
  },
  "application/alto-endpointprop+json": {
    source: "iana",
    compressible: !0
  },
  "application/alto-endpointpropparams+json": {
    source: "iana",
    compressible: !0
  },
  "application/alto-error+json": {
    source: "iana",
    compressible: !0
  },
  "application/alto-networkmap+json": {
    source: "iana",
    compressible: !0
  },
  "application/alto-networkmapfilter+json": {
    source: "iana",
    compressible: !0
  },
  "application/alto-updatestreamcontrol+json": {
    source: "iana",
    compressible: !0
  },
  "application/alto-updatestreamparams+json": {
    source: "iana",
    compressible: !0
  },
  "application/aml": {
    source: "iana"
  },
  "application/andrew-inset": {
    source: "iana",
    extensions: [
      "ez"
    ]
  },
  "application/applefile": {
    source: "iana"
  },
  "application/applixware": {
    source: "apache",
    extensions: [
      "aw"
    ]
  },
  "application/at+jwt": {
    source: "iana"
  },
  "application/atf": {
    source: "iana"
  },
  "application/atfx": {
    source: "iana"
  },
  "application/atom+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "atom"
    ]
  },
  "application/atomcat+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "atomcat"
    ]
  },
  "application/atomdeleted+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "atomdeleted"
    ]
  },
  "application/atomicmail": {
    source: "iana"
  },
  "application/atomsvc+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "atomsvc"
    ]
  },
  "application/atsc-dwd+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "dwd"
    ]
  },
  "application/atsc-dynamic-event-message": {
    source: "iana"
  },
  "application/atsc-held+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "held"
    ]
  },
  "application/atsc-rdt+json": {
    source: "iana",
    compressible: !0
  },
  "application/atsc-rsat+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "rsat"
    ]
  },
  "application/atxml": {
    source: "iana"
  },
  "application/auth-policy+xml": {
    source: "iana",
    compressible: !0
  },
  "application/bacnet-xdd+zip": {
    source: "iana",
    compressible: !1
  },
  "application/batch-smtp": {
    source: "iana"
  },
  "application/bdoc": {
    compressible: !1,
    extensions: [
      "bdoc"
    ]
  },
  "application/beep+xml": {
    source: "iana",
    charset: "UTF-8",
    compressible: !0
  },
  "application/calendar+json": {
    source: "iana",
    compressible: !0
  },
  "application/calendar+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "xcs"
    ]
  },
  "application/call-completion": {
    source: "iana"
  },
  "application/cals-1840": {
    source: "iana"
  },
  "application/captive+json": {
    source: "iana",
    compressible: !0
  },
  "application/cbor": {
    source: "iana"
  },
  "application/cbor-seq": {
    source: "iana"
  },
  "application/cccex": {
    source: "iana"
  },
  "application/ccmp+xml": {
    source: "iana",
    compressible: !0
  },
  "application/ccxml+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "ccxml"
    ]
  },
  "application/cdfx+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "cdfx"
    ]
  },
  "application/cdmi-capability": {
    source: "iana",
    extensions: [
      "cdmia"
    ]
  },
  "application/cdmi-container": {
    source: "iana",
    extensions: [
      "cdmic"
    ]
  },
  "application/cdmi-domain": {
    source: "iana",
    extensions: [
      "cdmid"
    ]
  },
  "application/cdmi-object": {
    source: "iana",
    extensions: [
      "cdmio"
    ]
  },
  "application/cdmi-queue": {
    source: "iana",
    extensions: [
      "cdmiq"
    ]
  },
  "application/cdni": {
    source: "iana"
  },
  "application/cea": {
    source: "iana"
  },
  "application/cea-2018+xml": {
    source: "iana",
    compressible: !0
  },
  "application/cellml+xml": {
    source: "iana",
    compressible: !0
  },
  "application/cfw": {
    source: "iana"
  },
  "application/city+json": {
    source: "iana",
    compressible: !0
  },
  "application/clr": {
    source: "iana"
  },
  "application/clue+xml": {
    source: "iana",
    compressible: !0
  },
  "application/clue_info+xml": {
    source: "iana",
    compressible: !0
  },
  "application/cms": {
    source: "iana"
  },
  "application/cnrp+xml": {
    source: "iana",
    compressible: !0
  },
  "application/coap-group+json": {
    source: "iana",
    compressible: !0
  },
  "application/coap-payload": {
    source: "iana"
  },
  "application/commonground": {
    source: "iana"
  },
  "application/conference-info+xml": {
    source: "iana",
    compressible: !0
  },
  "application/cose": {
    source: "iana"
  },
  "application/cose-key": {
    source: "iana"
  },
  "application/cose-key-set": {
    source: "iana"
  },
  "application/cpl+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "cpl"
    ]
  },
  "application/csrattrs": {
    source: "iana"
  },
  "application/csta+xml": {
    source: "iana",
    compressible: !0
  },
  "application/cstadata+xml": {
    source: "iana",
    compressible: !0
  },
  "application/csvm+json": {
    source: "iana",
    compressible: !0
  },
  "application/cu-seeme": {
    source: "apache",
    extensions: [
      "cu"
    ]
  },
  "application/cwt": {
    source: "iana"
  },
  "application/cybercash": {
    source: "iana"
  },
  "application/dart": {
    compressible: !0
  },
  "application/dash+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "mpd"
    ]
  },
  "application/dash-patch+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "mpp"
    ]
  },
  "application/dashdelta": {
    source: "iana"
  },
  "application/davmount+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "davmount"
    ]
  },
  "application/dca-rft": {
    source: "iana"
  },
  "application/dcd": {
    source: "iana"
  },
  "application/dec-dx": {
    source: "iana"
  },
  "application/dialog-info+xml": {
    source: "iana",
    compressible: !0
  },
  "application/dicom": {
    source: "iana"
  },
  "application/dicom+json": {
    source: "iana",
    compressible: !0
  },
  "application/dicom+xml": {
    source: "iana",
    compressible: !0
  },
  "application/dii": {
    source: "iana"
  },
  "application/dit": {
    source: "iana"
  },
  "application/dns": {
    source: "iana"
  },
  "application/dns+json": {
    source: "iana",
    compressible: !0
  },
  "application/dns-message": {
    source: "iana"
  },
  "application/docbook+xml": {
    source: "apache",
    compressible: !0,
    extensions: [
      "dbk"
    ]
  },
  "application/dots+cbor": {
    source: "iana"
  },
  "application/dskpp+xml": {
    source: "iana",
    compressible: !0
  },
  "application/dssc+der": {
    source: "iana",
    extensions: [
      "dssc"
    ]
  },
  "application/dssc+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "xdssc"
    ]
  },
  "application/dvcs": {
    source: "iana"
  },
  "application/ecmascript": {
    source: "iana",
    compressible: !0,
    extensions: [
      "es",
      "ecma"
    ]
  },
  "application/edi-consent": {
    source: "iana"
  },
  "application/edi-x12": {
    source: "iana",
    compressible: !1
  },
  "application/edifact": {
    source: "iana",
    compressible: !1
  },
  "application/efi": {
    source: "iana"
  },
  "application/elm+json": {
    source: "iana",
    charset: "UTF-8",
    compressible: !0
  },
  "application/elm+xml": {
    source: "iana",
    compressible: !0
  },
  "application/emergencycalldata.cap+xml": {
    source: "iana",
    charset: "UTF-8",
    compressible: !0
  },
  "application/emergencycalldata.comment+xml": {
    source: "iana",
    compressible: !0
  },
  "application/emergencycalldata.control+xml": {
    source: "iana",
    compressible: !0
  },
  "application/emergencycalldata.deviceinfo+xml": {
    source: "iana",
    compressible: !0
  },
  "application/emergencycalldata.ecall.msd": {
    source: "iana"
  },
  "application/emergencycalldata.providerinfo+xml": {
    source: "iana",
    compressible: !0
  },
  "application/emergencycalldata.serviceinfo+xml": {
    source: "iana",
    compressible: !0
  },
  "application/emergencycalldata.subscriberinfo+xml": {
    source: "iana",
    compressible: !0
  },
  "application/emergencycalldata.veds+xml": {
    source: "iana",
    compressible: !0
  },
  "application/emma+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "emma"
    ]
  },
  "application/emotionml+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "emotionml"
    ]
  },
  "application/encaprtp": {
    source: "iana"
  },
  "application/epp+xml": {
    source: "iana",
    compressible: !0
  },
  "application/epub+zip": {
    source: "iana",
    compressible: !1,
    extensions: [
      "epub"
    ]
  },
  "application/eshop": {
    source: "iana"
  },
  "application/exi": {
    source: "iana",
    extensions: [
      "exi"
    ]
  },
  "application/expect-ct-report+json": {
    source: "iana",
    compressible: !0
  },
  "application/express": {
    source: "iana",
    extensions: [
      "exp"
    ]
  },
  "application/fastinfoset": {
    source: "iana"
  },
  "application/fastsoap": {
    source: "iana"
  },
  "application/fdt+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "fdt"
    ]
  },
  "application/fhir+json": {
    source: "iana",
    charset: "UTF-8",
    compressible: !0
  },
  "application/fhir+xml": {
    source: "iana",
    charset: "UTF-8",
    compressible: !0
  },
  "application/fido.trusted-apps+json": {
    compressible: !0
  },
  "application/fits": {
    source: "iana"
  },
  "application/flexfec": {
    source: "iana"
  },
  "application/font-sfnt": {
    source: "iana"
  },
  "application/font-tdpfr": {
    source: "iana",
    extensions: [
      "pfr"
    ]
  },
  "application/font-woff": {
    source: "iana",
    compressible: !1
  },
  "application/framework-attributes+xml": {
    source: "iana",
    compressible: !0
  },
  "application/geo+json": {
    source: "iana",
    compressible: !0,
    extensions: [
      "geojson"
    ]
  },
  "application/geo+json-seq": {
    source: "iana"
  },
  "application/geopackage+sqlite3": {
    source: "iana"
  },
  "application/geoxacml+xml": {
    source: "iana",
    compressible: !0
  },
  "application/gltf-buffer": {
    source: "iana"
  },
  "application/gml+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "gml"
    ]
  },
  "application/gpx+xml": {
    source: "apache",
    compressible: !0,
    extensions: [
      "gpx"
    ]
  },
  "application/gxf": {
    source: "apache",
    extensions: [
      "gxf"
    ]
  },
  "application/gzip": {
    source: "iana",
    compressible: !1,
    extensions: [
      "gz"
    ]
  },
  "application/h224": {
    source: "iana"
  },
  "application/held+xml": {
    source: "iana",
    compressible: !0
  },
  "application/hjson": {
    extensions: [
      "hjson"
    ]
  },
  "application/http": {
    source: "iana"
  },
  "application/hyperstudio": {
    source: "iana",
    extensions: [
      "stk"
    ]
  },
  "application/ibe-key-request+xml": {
    source: "iana",
    compressible: !0
  },
  "application/ibe-pkg-reply+xml": {
    source: "iana",
    compressible: !0
  },
  "application/ibe-pp-data": {
    source: "iana"
  },
  "application/iges": {
    source: "iana"
  },
  "application/im-iscomposing+xml": {
    source: "iana",
    charset: "UTF-8",
    compressible: !0
  },
  "application/index": {
    source: "iana"
  },
  "application/index.cmd": {
    source: "iana"
  },
  "application/index.obj": {
    source: "iana"
  },
  "application/index.response": {
    source: "iana"
  },
  "application/index.vnd": {
    source: "iana"
  },
  "application/inkml+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "ink",
      "inkml"
    ]
  },
  "application/iotp": {
    source: "iana"
  },
  "application/ipfix": {
    source: "iana",
    extensions: [
      "ipfix"
    ]
  },
  "application/ipp": {
    source: "iana"
  },
  "application/isup": {
    source: "iana"
  },
  "application/its+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "its"
    ]
  },
  "application/java-archive": {
    source: "apache",
    compressible: !1,
    extensions: [
      "jar",
      "war",
      "ear"
    ]
  },
  "application/java-serialized-object": {
    source: "apache",
    compressible: !1,
    extensions: [
      "ser"
    ]
  },
  "application/java-vm": {
    source: "apache",
    compressible: !1,
    extensions: [
      "class"
    ]
  },
  "application/javascript": {
    source: "iana",
    charset: "UTF-8",
    compressible: !0,
    extensions: [
      "js",
      "mjs"
    ]
  },
  "application/jf2feed+json": {
    source: "iana",
    compressible: !0
  },
  "application/jose": {
    source: "iana"
  },
  "application/jose+json": {
    source: "iana",
    compressible: !0
  },
  "application/jrd+json": {
    source: "iana",
    compressible: !0
  },
  "application/jscalendar+json": {
    source: "iana",
    compressible: !0
  },
  "application/json": {
    source: "iana",
    charset: "UTF-8",
    compressible: !0,
    extensions: [
      "json",
      "map"
    ]
  },
  "application/json-patch+json": {
    source: "iana",
    compressible: !0
  },
  "application/json-seq": {
    source: "iana"
  },
  "application/json5": {
    extensions: [
      "json5"
    ]
  },
  "application/jsonml+json": {
    source: "apache",
    compressible: !0,
    extensions: [
      "jsonml"
    ]
  },
  "application/jwk+json": {
    source: "iana",
    compressible: !0
  },
  "application/jwk-set+json": {
    source: "iana",
    compressible: !0
  },
  "application/jwt": {
    source: "iana"
  },
  "application/kpml-request+xml": {
    source: "iana",
    compressible: !0
  },
  "application/kpml-response+xml": {
    source: "iana",
    compressible: !0
  },
  "application/ld+json": {
    source: "iana",
    compressible: !0,
    extensions: [
      "jsonld"
    ]
  },
  "application/lgr+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "lgr"
    ]
  },
  "application/link-format": {
    source: "iana"
  },
  "application/load-control+xml": {
    source: "iana",
    compressible: !0
  },
  "application/lost+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "lostxml"
    ]
  },
  "application/lostsync+xml": {
    source: "iana",
    compressible: !0
  },
  "application/lpf+zip": {
    source: "iana",
    compressible: !1
  },
  "application/lxf": {
    source: "iana"
  },
  "application/mac-binhex40": {
    source: "iana",
    extensions: [
      "hqx"
    ]
  },
  "application/mac-compactpro": {
    source: "apache",
    extensions: [
      "cpt"
    ]
  },
  "application/macwriteii": {
    source: "iana"
  },
  "application/mads+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "mads"
    ]
  },
  "application/manifest+json": {
    source: "iana",
    charset: "UTF-8",
    compressible: !0,
    extensions: [
      "webmanifest"
    ]
  },
  "application/marc": {
    source: "iana",
    extensions: [
      "mrc"
    ]
  },
  "application/marcxml+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "mrcx"
    ]
  },
  "application/mathematica": {
    source: "iana",
    extensions: [
      "ma",
      "nb",
      "mb"
    ]
  },
  "application/mathml+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "mathml"
    ]
  },
  "application/mathml-content+xml": {
    source: "iana",
    compressible: !0
  },
  "application/mathml-presentation+xml": {
    source: "iana",
    compressible: !0
  },
  "application/mbms-associated-procedure-description+xml": {
    source: "iana",
    compressible: !0
  },
  "application/mbms-deregister+xml": {
    source: "iana",
    compressible: !0
  },
  "application/mbms-envelope+xml": {
    source: "iana",
    compressible: !0
  },
  "application/mbms-msk+xml": {
    source: "iana",
    compressible: !0
  },
  "application/mbms-msk-response+xml": {
    source: "iana",
    compressible: !0
  },
  "application/mbms-protection-description+xml": {
    source: "iana",
    compressible: !0
  },
  "application/mbms-reception-report+xml": {
    source: "iana",
    compressible: !0
  },
  "application/mbms-register+xml": {
    source: "iana",
    compressible: !0
  },
  "application/mbms-register-response+xml": {
    source: "iana",
    compressible: !0
  },
  "application/mbms-schedule+xml": {
    source: "iana",
    compressible: !0
  },
  "application/mbms-user-service-description+xml": {
    source: "iana",
    compressible: !0
  },
  "application/mbox": {
    source: "iana",
    extensions: [
      "mbox"
    ]
  },
  "application/media-policy-dataset+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "mpf"
    ]
  },
  "application/media_control+xml": {
    source: "iana",
    compressible: !0
  },
  "application/mediaservercontrol+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "mscml"
    ]
  },
  "application/merge-patch+json": {
    source: "iana",
    compressible: !0
  },
  "application/metalink+xml": {
    source: "apache",
    compressible: !0,
    extensions: [
      "metalink"
    ]
  },
  "application/metalink4+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "meta4"
    ]
  },
  "application/mets+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "mets"
    ]
  },
  "application/mf4": {
    source: "iana"
  },
  "application/mikey": {
    source: "iana"
  },
  "application/mipc": {
    source: "iana"
  },
  "application/missing-blocks+cbor-seq": {
    source: "iana"
  },
  "application/mmt-aei+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "maei"
    ]
  },
  "application/mmt-usd+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "musd"
    ]
  },
  "application/mods+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "mods"
    ]
  },
  "application/moss-keys": {
    source: "iana"
  },
  "application/moss-signature": {
    source: "iana"
  },
  "application/mosskey-data": {
    source: "iana"
  },
  "application/mosskey-request": {
    source: "iana"
  },
  "application/mp21": {
    source: "iana",
    extensions: [
      "m21",
      "mp21"
    ]
  },
  "application/mp4": {
    source: "iana",
    extensions: [
      "mp4s",
      "m4p"
    ]
  },
  "application/mpeg4-generic": {
    source: "iana"
  },
  "application/mpeg4-iod": {
    source: "iana"
  },
  "application/mpeg4-iod-xmt": {
    source: "iana"
  },
  "application/mrb-consumer+xml": {
    source: "iana",
    compressible: !0
  },
  "application/mrb-publish+xml": {
    source: "iana",
    compressible: !0
  },
  "application/msc-ivr+xml": {
    source: "iana",
    charset: "UTF-8",
    compressible: !0
  },
  "application/msc-mixer+xml": {
    source: "iana",
    charset: "UTF-8",
    compressible: !0
  },
  "application/msword": {
    source: "iana",
    compressible: !1,
    extensions: [
      "doc",
      "dot"
    ]
  },
  "application/mud+json": {
    source: "iana",
    compressible: !0
  },
  "application/multipart-core": {
    source: "iana"
  },
  "application/mxf": {
    source: "iana",
    extensions: [
      "mxf"
    ]
  },
  "application/n-quads": {
    source: "iana",
    extensions: [
      "nq"
    ]
  },
  "application/n-triples": {
    source: "iana",
    extensions: [
      "nt"
    ]
  },
  "application/nasdata": {
    source: "iana"
  },
  "application/news-checkgroups": {
    source: "iana",
    charset: "US-ASCII"
  },
  "application/news-groupinfo": {
    source: "iana",
    charset: "US-ASCII"
  },
  "application/news-transmission": {
    source: "iana"
  },
  "application/nlsml+xml": {
    source: "iana",
    compressible: !0
  },
  "application/node": {
    source: "iana",
    extensions: [
      "cjs"
    ]
  },
  "application/nss": {
    source: "iana"
  },
  "application/oauth-authz-req+jwt": {
    source: "iana"
  },
  "application/oblivious-dns-message": {
    source: "iana"
  },
  "application/ocsp-request": {
    source: "iana"
  },
  "application/ocsp-response": {
    source: "iana"
  },
  "application/octet-stream": {
    source: "iana",
    compressible: !1,
    extensions: [
      "bin",
      "dms",
      "lrf",
      "mar",
      "so",
      "dist",
      "distz",
      "pkg",
      "bpk",
      "dump",
      "elc",
      "deploy",
      "exe",
      "dll",
      "deb",
      "dmg",
      "iso",
      "img",
      "msi",
      "msp",
      "msm",
      "buffer"
    ]
  },
  "application/oda": {
    source: "iana",
    extensions: [
      "oda"
    ]
  },
  "application/odm+xml": {
    source: "iana",
    compressible: !0
  },
  "application/odx": {
    source: "iana"
  },
  "application/oebps-package+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "opf"
    ]
  },
  "application/ogg": {
    source: "iana",
    compressible: !1,
    extensions: [
      "ogx"
    ]
  },
  "application/omdoc+xml": {
    source: "apache",
    compressible: !0,
    extensions: [
      "omdoc"
    ]
  },
  "application/onenote": {
    source: "apache",
    extensions: [
      "onetoc",
      "onetoc2",
      "onetmp",
      "onepkg"
    ]
  },
  "application/opc-nodeset+xml": {
    source: "iana",
    compressible: !0
  },
  "application/oscore": {
    source: "iana"
  },
  "application/oxps": {
    source: "iana",
    extensions: [
      "oxps"
    ]
  },
  "application/p21": {
    source: "iana"
  },
  "application/p21+zip": {
    source: "iana",
    compressible: !1
  },
  "application/p2p-overlay+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "relo"
    ]
  },
  "application/parityfec": {
    source: "iana"
  },
  "application/passport": {
    source: "iana"
  },
  "application/patch-ops-error+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "xer"
    ]
  },
  "application/pdf": {
    source: "iana",
    compressible: !1,
    extensions: [
      "pdf"
    ]
  },
  "application/pdx": {
    source: "iana"
  },
  "application/pem-certificate-chain": {
    source: "iana"
  },
  "application/pgp-encrypted": {
    source: "iana",
    compressible: !1,
    extensions: [
      "pgp"
    ]
  },
  "application/pgp-keys": {
    source: "iana",
    extensions: [
      "asc"
    ]
  },
  "application/pgp-signature": {
    source: "iana",
    extensions: [
      "asc",
      "sig"
    ]
  },
  "application/pics-rules": {
    source: "apache",
    extensions: [
      "prf"
    ]
  },
  "application/pidf+xml": {
    source: "iana",
    charset: "UTF-8",
    compressible: !0
  },
  "application/pidf-diff+xml": {
    source: "iana",
    charset: "UTF-8",
    compressible: !0
  },
  "application/pkcs10": {
    source: "iana",
    extensions: [
      "p10"
    ]
  },
  "application/pkcs12": {
    source: "iana"
  },
  "application/pkcs7-mime": {
    source: "iana",
    extensions: [
      "p7m",
      "p7c"
    ]
  },
  "application/pkcs7-signature": {
    source: "iana",
    extensions: [
      "p7s"
    ]
  },
  "application/pkcs8": {
    source: "iana",
    extensions: [
      "p8"
    ]
  },
  "application/pkcs8-encrypted": {
    source: "iana"
  },
  "application/pkix-attr-cert": {
    source: "iana",
    extensions: [
      "ac"
    ]
  },
  "application/pkix-cert": {
    source: "iana",
    extensions: [
      "cer"
    ]
  },
  "application/pkix-crl": {
    source: "iana",
    extensions: [
      "crl"
    ]
  },
  "application/pkix-pkipath": {
    source: "iana",
    extensions: [
      "pkipath"
    ]
  },
  "application/pkixcmp": {
    source: "iana",
    extensions: [
      "pki"
    ]
  },
  "application/pls+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "pls"
    ]
  },
  "application/poc-settings+xml": {
    source: "iana",
    charset: "UTF-8",
    compressible: !0
  },
  "application/postscript": {
    source: "iana",
    compressible: !0,
    extensions: [
      "ai",
      "eps",
      "ps"
    ]
  },
  "application/ppsp-tracker+json": {
    source: "iana",
    compressible: !0
  },
  "application/problem+json": {
    source: "iana",
    compressible: !0
  },
  "application/problem+xml": {
    source: "iana",
    compressible: !0
  },
  "application/provenance+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "provx"
    ]
  },
  "application/prs.alvestrand.titrax-sheet": {
    source: "iana"
  },
  "application/prs.cww": {
    source: "iana",
    extensions: [
      "cww"
    ]
  },
  "application/prs.cyn": {
    source: "iana",
    charset: "7-BIT"
  },
  "application/prs.hpub+zip": {
    source: "iana",
    compressible: !1
  },
  "application/prs.nprend": {
    source: "iana"
  },
  "application/prs.plucker": {
    source: "iana"
  },
  "application/prs.rdf-xml-crypt": {
    source: "iana"
  },
  "application/prs.xsf+xml": {
    source: "iana",
    compressible: !0
  },
  "application/pskc+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "pskcxml"
    ]
  },
  "application/pvd+json": {
    source: "iana",
    compressible: !0
  },
  "application/qsig": {
    source: "iana"
  },
  "application/raml+yaml": {
    compressible: !0,
    extensions: [
      "raml"
    ]
  },
  "application/raptorfec": {
    source: "iana"
  },
  "application/rdap+json": {
    source: "iana",
    compressible: !0
  },
  "application/rdf+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "rdf",
      "owl"
    ]
  },
  "application/reginfo+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "rif"
    ]
  },
  "application/relax-ng-compact-syntax": {
    source: "iana",
    extensions: [
      "rnc"
    ]
  },
  "application/remote-printing": {
    source: "iana"
  },
  "application/reputon+json": {
    source: "iana",
    compressible: !0
  },
  "application/resource-lists+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "rl"
    ]
  },
  "application/resource-lists-diff+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "rld"
    ]
  },
  "application/rfc+xml": {
    source: "iana",
    compressible: !0
  },
  "application/riscos": {
    source: "iana"
  },
  "application/rlmi+xml": {
    source: "iana",
    compressible: !0
  },
  "application/rls-services+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "rs"
    ]
  },
  "application/route-apd+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "rapd"
    ]
  },
  "application/route-s-tsid+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "sls"
    ]
  },
  "application/route-usd+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "rusd"
    ]
  },
  "application/rpki-ghostbusters": {
    source: "iana",
    extensions: [
      "gbr"
    ]
  },
  "application/rpki-manifest": {
    source: "iana",
    extensions: [
      "mft"
    ]
  },
  "application/rpki-publication": {
    source: "iana"
  },
  "application/rpki-roa": {
    source: "iana",
    extensions: [
      "roa"
    ]
  },
  "application/rpki-updown": {
    source: "iana"
  },
  "application/rsd+xml": {
    source: "apache",
    compressible: !0,
    extensions: [
      "rsd"
    ]
  },
  "application/rss+xml": {
    source: "apache",
    compressible: !0,
    extensions: [
      "rss"
    ]
  },
  "application/rtf": {
    source: "iana",
    compressible: !0,
    extensions: [
      "rtf"
    ]
  },
  "application/rtploopback": {
    source: "iana"
  },
  "application/rtx": {
    source: "iana"
  },
  "application/samlassertion+xml": {
    source: "iana",
    compressible: !0
  },
  "application/samlmetadata+xml": {
    source: "iana",
    compressible: !0
  },
  "application/sarif+json": {
    source: "iana",
    compressible: !0
  },
  "application/sarif-external-properties+json": {
    source: "iana",
    compressible: !0
  },
  "application/sbe": {
    source: "iana"
  },
  "application/sbml+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "sbml"
    ]
  },
  "application/scaip+xml": {
    source: "iana",
    compressible: !0
  },
  "application/scim+json": {
    source: "iana",
    compressible: !0
  },
  "application/scvp-cv-request": {
    source: "iana",
    extensions: [
      "scq"
    ]
  },
  "application/scvp-cv-response": {
    source: "iana",
    extensions: [
      "scs"
    ]
  },
  "application/scvp-vp-request": {
    source: "iana",
    extensions: [
      "spq"
    ]
  },
  "application/scvp-vp-response": {
    source: "iana",
    extensions: [
      "spp"
    ]
  },
  "application/sdp": {
    source: "iana",
    extensions: [
      "sdp"
    ]
  },
  "application/secevent+jwt": {
    source: "iana"
  },
  "application/senml+cbor": {
    source: "iana"
  },
  "application/senml+json": {
    source: "iana",
    compressible: !0
  },
  "application/senml+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "senmlx"
    ]
  },
  "application/senml-etch+cbor": {
    source: "iana"
  },
  "application/senml-etch+json": {
    source: "iana",
    compressible: !0
  },
  "application/senml-exi": {
    source: "iana"
  },
  "application/sensml+cbor": {
    source: "iana"
  },
  "application/sensml+json": {
    source: "iana",
    compressible: !0
  },
  "application/sensml+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "sensmlx"
    ]
  },
  "application/sensml-exi": {
    source: "iana"
  },
  "application/sep+xml": {
    source: "iana",
    compressible: !0
  },
  "application/sep-exi": {
    source: "iana"
  },
  "application/session-info": {
    source: "iana"
  },
  "application/set-payment": {
    source: "iana"
  },
  "application/set-payment-initiation": {
    source: "iana",
    extensions: [
      "setpay"
    ]
  },
  "application/set-registration": {
    source: "iana"
  },
  "application/set-registration-initiation": {
    source: "iana",
    extensions: [
      "setreg"
    ]
  },
  "application/sgml": {
    source: "iana"
  },
  "application/sgml-open-catalog": {
    source: "iana"
  },
  "application/shf+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "shf"
    ]
  },
  "application/sieve": {
    source: "iana",
    extensions: [
      "siv",
      "sieve"
    ]
  },
  "application/simple-filter+xml": {
    source: "iana",
    compressible: !0
  },
  "application/simple-message-summary": {
    source: "iana"
  },
  "application/simplesymbolcontainer": {
    source: "iana"
  },
  "application/sipc": {
    source: "iana"
  },
  "application/slate": {
    source: "iana"
  },
  "application/smil": {
    source: "iana"
  },
  "application/smil+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "smi",
      "smil"
    ]
  },
  "application/smpte336m": {
    source: "iana"
  },
  "application/soap+fastinfoset": {
    source: "iana"
  },
  "application/soap+xml": {
    source: "iana",
    compressible: !0
  },
  "application/sparql-query": {
    source: "iana",
    extensions: [
      "rq"
    ]
  },
  "application/sparql-results+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "srx"
    ]
  },
  "application/spdx+json": {
    source: "iana",
    compressible: !0
  },
  "application/spirits-event+xml": {
    source: "iana",
    compressible: !0
  },
  "application/sql": {
    source: "iana"
  },
  "application/srgs": {
    source: "iana",
    extensions: [
      "gram"
    ]
  },
  "application/srgs+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "grxml"
    ]
  },
  "application/sru+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "sru"
    ]
  },
  "application/ssdl+xml": {
    source: "apache",
    compressible: !0,
    extensions: [
      "ssdl"
    ]
  },
  "application/ssml+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "ssml"
    ]
  },
  "application/stix+json": {
    source: "iana",
    compressible: !0
  },
  "application/swid+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "swidtag"
    ]
  },
  "application/tamp-apex-update": {
    source: "iana"
  },
  "application/tamp-apex-update-confirm": {
    source: "iana"
  },
  "application/tamp-community-update": {
    source: "iana"
  },
  "application/tamp-community-update-confirm": {
    source: "iana"
  },
  "application/tamp-error": {
    source: "iana"
  },
  "application/tamp-sequence-adjust": {
    source: "iana"
  },
  "application/tamp-sequence-adjust-confirm": {
    source: "iana"
  },
  "application/tamp-status-query": {
    source: "iana"
  },
  "application/tamp-status-response": {
    source: "iana"
  },
  "application/tamp-update": {
    source: "iana"
  },
  "application/tamp-update-confirm": {
    source: "iana"
  },
  "application/tar": {
    compressible: !0
  },
  "application/taxii+json": {
    source: "iana",
    compressible: !0
  },
  "application/td+json": {
    source: "iana",
    compressible: !0
  },
  "application/tei+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "tei",
      "teicorpus"
    ]
  },
  "application/tetra_isi": {
    source: "iana"
  },
  "application/thraud+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "tfi"
    ]
  },
  "application/timestamp-query": {
    source: "iana"
  },
  "application/timestamp-reply": {
    source: "iana"
  },
  "application/timestamped-data": {
    source: "iana",
    extensions: [
      "tsd"
    ]
  },
  "application/tlsrpt+gzip": {
    source: "iana"
  },
  "application/tlsrpt+json": {
    source: "iana",
    compressible: !0
  },
  "application/tnauthlist": {
    source: "iana"
  },
  "application/token-introspection+jwt": {
    source: "iana"
  },
  "application/toml": {
    compressible: !0,
    extensions: [
      "toml"
    ]
  },
  "application/trickle-ice-sdpfrag": {
    source: "iana"
  },
  "application/trig": {
    source: "iana",
    extensions: [
      "trig"
    ]
  },
  "application/ttml+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "ttml"
    ]
  },
  "application/tve-trigger": {
    source: "iana"
  },
  "application/tzif": {
    source: "iana"
  },
  "application/tzif-leap": {
    source: "iana"
  },
  "application/ubjson": {
    compressible: !1,
    extensions: [
      "ubj"
    ]
  },
  "application/ulpfec": {
    source: "iana"
  },
  "application/urc-grpsheet+xml": {
    source: "iana",
    compressible: !0
  },
  "application/urc-ressheet+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "rsheet"
    ]
  },
  "application/urc-targetdesc+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "td"
    ]
  },
  "application/urc-uisocketdesc+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vcard+json": {
    source: "iana",
    compressible: !0
  },
  "application/vcard+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vemmi": {
    source: "iana"
  },
  "application/vividence.scriptfile": {
    source: "apache"
  },
  "application/vnd.1000minds.decision-model+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "1km"
    ]
  },
  "application/vnd.3gpp-prose+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.3gpp-prose-pc3ch+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.3gpp-v2x-local-service-information": {
    source: "iana"
  },
  "application/vnd.3gpp.5gnas": {
    source: "iana"
  },
  "application/vnd.3gpp.access-transfer-events+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.3gpp.bsf+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.3gpp.gmop+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.3gpp.gtpc": {
    source: "iana"
  },
  "application/vnd.3gpp.interworking-data": {
    source: "iana"
  },
  "application/vnd.3gpp.lpp": {
    source: "iana"
  },
  "application/vnd.3gpp.mc-signalling-ear": {
    source: "iana"
  },
  "application/vnd.3gpp.mcdata-affiliation-command+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.3gpp.mcdata-info+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.3gpp.mcdata-payload": {
    source: "iana"
  },
  "application/vnd.3gpp.mcdata-service-config+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.3gpp.mcdata-signalling": {
    source: "iana"
  },
  "application/vnd.3gpp.mcdata-ue-config+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.3gpp.mcdata-user-profile+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.3gpp.mcptt-affiliation-command+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.3gpp.mcptt-floor-request+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.3gpp.mcptt-info+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.3gpp.mcptt-location-info+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.3gpp.mcptt-mbms-usage-info+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.3gpp.mcptt-service-config+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.3gpp.mcptt-signed+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.3gpp.mcptt-ue-config+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.3gpp.mcptt-ue-init-config+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.3gpp.mcptt-user-profile+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.3gpp.mcvideo-affiliation-command+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.3gpp.mcvideo-affiliation-info+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.3gpp.mcvideo-info+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.3gpp.mcvideo-location-info+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.3gpp.mcvideo-mbms-usage-info+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.3gpp.mcvideo-service-config+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.3gpp.mcvideo-transmission-request+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.3gpp.mcvideo-ue-config+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.3gpp.mcvideo-user-profile+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.3gpp.mid-call+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.3gpp.ngap": {
    source: "iana"
  },
  "application/vnd.3gpp.pfcp": {
    source: "iana"
  },
  "application/vnd.3gpp.pic-bw-large": {
    source: "iana",
    extensions: [
      "plb"
    ]
  },
  "application/vnd.3gpp.pic-bw-small": {
    source: "iana",
    extensions: [
      "psb"
    ]
  },
  "application/vnd.3gpp.pic-bw-var": {
    source: "iana",
    extensions: [
      "pvb"
    ]
  },
  "application/vnd.3gpp.s1ap": {
    source: "iana"
  },
  "application/vnd.3gpp.sms": {
    source: "iana"
  },
  "application/vnd.3gpp.sms+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.3gpp.srvcc-ext+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.3gpp.srvcc-info+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.3gpp.state-and-event-info+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.3gpp.ussd+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.3gpp2.bcmcsinfo+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.3gpp2.sms": {
    source: "iana"
  },
  "application/vnd.3gpp2.tcap": {
    source: "iana",
    extensions: [
      "tcap"
    ]
  },
  "application/vnd.3lightssoftware.imagescal": {
    source: "iana"
  },
  "application/vnd.3m.post-it-notes": {
    source: "iana",
    extensions: [
      "pwn"
    ]
  },
  "application/vnd.accpac.simply.aso": {
    source: "iana",
    extensions: [
      "aso"
    ]
  },
  "application/vnd.accpac.simply.imp": {
    source: "iana",
    extensions: [
      "imp"
    ]
  },
  "application/vnd.acucobol": {
    source: "iana",
    extensions: [
      "acu"
    ]
  },
  "application/vnd.acucorp": {
    source: "iana",
    extensions: [
      "atc",
      "acutc"
    ]
  },
  "application/vnd.adobe.air-application-installer-package+zip": {
    source: "apache",
    compressible: !1,
    extensions: [
      "air"
    ]
  },
  "application/vnd.adobe.flash.movie": {
    source: "iana"
  },
  "application/vnd.adobe.formscentral.fcdt": {
    source: "iana",
    extensions: [
      "fcdt"
    ]
  },
  "application/vnd.adobe.fxp": {
    source: "iana",
    extensions: [
      "fxp",
      "fxpl"
    ]
  },
  "application/vnd.adobe.partial-upload": {
    source: "iana"
  },
  "application/vnd.adobe.xdp+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "xdp"
    ]
  },
  "application/vnd.adobe.xfdf": {
    source: "iana",
    extensions: [
      "xfdf"
    ]
  },
  "application/vnd.aether.imp": {
    source: "iana"
  },
  "application/vnd.afpc.afplinedata": {
    source: "iana"
  },
  "application/vnd.afpc.afplinedata-pagedef": {
    source: "iana"
  },
  "application/vnd.afpc.cmoca-cmresource": {
    source: "iana"
  },
  "application/vnd.afpc.foca-charset": {
    source: "iana"
  },
  "application/vnd.afpc.foca-codedfont": {
    source: "iana"
  },
  "application/vnd.afpc.foca-codepage": {
    source: "iana"
  },
  "application/vnd.afpc.modca": {
    source: "iana"
  },
  "application/vnd.afpc.modca-cmtable": {
    source: "iana"
  },
  "application/vnd.afpc.modca-formdef": {
    source: "iana"
  },
  "application/vnd.afpc.modca-mediummap": {
    source: "iana"
  },
  "application/vnd.afpc.modca-objectcontainer": {
    source: "iana"
  },
  "application/vnd.afpc.modca-overlay": {
    source: "iana"
  },
  "application/vnd.afpc.modca-pagesegment": {
    source: "iana"
  },
  "application/vnd.age": {
    source: "iana",
    extensions: [
      "age"
    ]
  },
  "application/vnd.ah-barcode": {
    source: "iana"
  },
  "application/vnd.ahead.space": {
    source: "iana",
    extensions: [
      "ahead"
    ]
  },
  "application/vnd.airzip.filesecure.azf": {
    source: "iana",
    extensions: [
      "azf"
    ]
  },
  "application/vnd.airzip.filesecure.azs": {
    source: "iana",
    extensions: [
      "azs"
    ]
  },
  "application/vnd.amadeus+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.amazon.ebook": {
    source: "apache",
    extensions: [
      "azw"
    ]
  },
  "application/vnd.amazon.mobi8-ebook": {
    source: "iana"
  },
  "application/vnd.americandynamics.acc": {
    source: "iana",
    extensions: [
      "acc"
    ]
  },
  "application/vnd.amiga.ami": {
    source: "iana",
    extensions: [
      "ami"
    ]
  },
  "application/vnd.amundsen.maze+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.android.ota": {
    source: "iana"
  },
  "application/vnd.android.package-archive": {
    source: "apache",
    compressible: !1,
    extensions: [
      "apk"
    ]
  },
  "application/vnd.anki": {
    source: "iana"
  },
  "application/vnd.anser-web-certificate-issue-initiation": {
    source: "iana",
    extensions: [
      "cii"
    ]
  },
  "application/vnd.anser-web-funds-transfer-initiation": {
    source: "apache",
    extensions: [
      "fti"
    ]
  },
  "application/vnd.antix.game-component": {
    source: "iana",
    extensions: [
      "atx"
    ]
  },
  "application/vnd.apache.arrow.file": {
    source: "iana"
  },
  "application/vnd.apache.arrow.stream": {
    source: "iana"
  },
  "application/vnd.apache.thrift.binary": {
    source: "iana"
  },
  "application/vnd.apache.thrift.compact": {
    source: "iana"
  },
  "application/vnd.apache.thrift.json": {
    source: "iana"
  },
  "application/vnd.api+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.aplextor.warrp+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.apothekende.reservation+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.apple.installer+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "mpkg"
    ]
  },
  "application/vnd.apple.keynote": {
    source: "iana",
    extensions: [
      "key"
    ]
  },
  "application/vnd.apple.mpegurl": {
    source: "iana",
    extensions: [
      "m3u8"
    ]
  },
  "application/vnd.apple.numbers": {
    source: "iana",
    extensions: [
      "numbers"
    ]
  },
  "application/vnd.apple.pages": {
    source: "iana",
    extensions: [
      "pages"
    ]
  },
  "application/vnd.apple.pkpass": {
    compressible: !1,
    extensions: [
      "pkpass"
    ]
  },
  "application/vnd.arastra.swi": {
    source: "iana"
  },
  "application/vnd.aristanetworks.swi": {
    source: "iana",
    extensions: [
      "swi"
    ]
  },
  "application/vnd.artisan+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.artsquare": {
    source: "iana"
  },
  "application/vnd.astraea-software.iota": {
    source: "iana",
    extensions: [
      "iota"
    ]
  },
  "application/vnd.audiograph": {
    source: "iana",
    extensions: [
      "aep"
    ]
  },
  "application/vnd.autopackage": {
    source: "iana"
  },
  "application/vnd.avalon+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.avistar+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.balsamiq.bmml+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "bmml"
    ]
  },
  "application/vnd.balsamiq.bmpr": {
    source: "iana"
  },
  "application/vnd.banana-accounting": {
    source: "iana"
  },
  "application/vnd.bbf.usp.error": {
    source: "iana"
  },
  "application/vnd.bbf.usp.msg": {
    source: "iana"
  },
  "application/vnd.bbf.usp.msg+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.bekitzur-stech+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.bint.med-content": {
    source: "iana"
  },
  "application/vnd.biopax.rdf+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.blink-idb-value-wrapper": {
    source: "iana"
  },
  "application/vnd.blueice.multipass": {
    source: "iana",
    extensions: [
      "mpm"
    ]
  },
  "application/vnd.bluetooth.ep.oob": {
    source: "iana"
  },
  "application/vnd.bluetooth.le.oob": {
    source: "iana"
  },
  "application/vnd.bmi": {
    source: "iana",
    extensions: [
      "bmi"
    ]
  },
  "application/vnd.bpf": {
    source: "iana"
  },
  "application/vnd.bpf3": {
    source: "iana"
  },
  "application/vnd.businessobjects": {
    source: "iana",
    extensions: [
      "rep"
    ]
  },
  "application/vnd.byu.uapi+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.cab-jscript": {
    source: "iana"
  },
  "application/vnd.canon-cpdl": {
    source: "iana"
  },
  "application/vnd.canon-lips": {
    source: "iana"
  },
  "application/vnd.capasystems-pg+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.cendio.thinlinc.clientconf": {
    source: "iana"
  },
  "application/vnd.century-systems.tcp_stream": {
    source: "iana"
  },
  "application/vnd.chemdraw+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "cdxml"
    ]
  },
  "application/vnd.chess-pgn": {
    source: "iana"
  },
  "application/vnd.chipnuts.karaoke-mmd": {
    source: "iana",
    extensions: [
      "mmd"
    ]
  },
  "application/vnd.ciedi": {
    source: "iana"
  },
  "application/vnd.cinderella": {
    source: "iana",
    extensions: [
      "cdy"
    ]
  },
  "application/vnd.cirpack.isdn-ext": {
    source: "iana"
  },
  "application/vnd.citationstyles.style+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "csl"
    ]
  },
  "application/vnd.claymore": {
    source: "iana",
    extensions: [
      "cla"
    ]
  },
  "application/vnd.cloanto.rp9": {
    source: "iana",
    extensions: [
      "rp9"
    ]
  },
  "application/vnd.clonk.c4group": {
    source: "iana",
    extensions: [
      "c4g",
      "c4d",
      "c4f",
      "c4p",
      "c4u"
    ]
  },
  "application/vnd.cluetrust.cartomobile-config": {
    source: "iana",
    extensions: [
      "c11amc"
    ]
  },
  "application/vnd.cluetrust.cartomobile-config-pkg": {
    source: "iana",
    extensions: [
      "c11amz"
    ]
  },
  "application/vnd.coffeescript": {
    source: "iana"
  },
  "application/vnd.collabio.xodocuments.document": {
    source: "iana"
  },
  "application/vnd.collabio.xodocuments.document-template": {
    source: "iana"
  },
  "application/vnd.collabio.xodocuments.presentation": {
    source: "iana"
  },
  "application/vnd.collabio.xodocuments.presentation-template": {
    source: "iana"
  },
  "application/vnd.collabio.xodocuments.spreadsheet": {
    source: "iana"
  },
  "application/vnd.collabio.xodocuments.spreadsheet-template": {
    source: "iana"
  },
  "application/vnd.collection+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.collection.doc+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.collection.next+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.comicbook+zip": {
    source: "iana",
    compressible: !1
  },
  "application/vnd.comicbook-rar": {
    source: "iana"
  },
  "application/vnd.commerce-battelle": {
    source: "iana"
  },
  "application/vnd.commonspace": {
    source: "iana",
    extensions: [
      "csp"
    ]
  },
  "application/vnd.contact.cmsg": {
    source: "iana",
    extensions: [
      "cdbcmsg"
    ]
  },
  "application/vnd.coreos.ignition+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.cosmocaller": {
    source: "iana",
    extensions: [
      "cmc"
    ]
  },
  "application/vnd.crick.clicker": {
    source: "iana",
    extensions: [
      "clkx"
    ]
  },
  "application/vnd.crick.clicker.keyboard": {
    source: "iana",
    extensions: [
      "clkk"
    ]
  },
  "application/vnd.crick.clicker.palette": {
    source: "iana",
    extensions: [
      "clkp"
    ]
  },
  "application/vnd.crick.clicker.template": {
    source: "iana",
    extensions: [
      "clkt"
    ]
  },
  "application/vnd.crick.clicker.wordbank": {
    source: "iana",
    extensions: [
      "clkw"
    ]
  },
  "application/vnd.criticaltools.wbs+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "wbs"
    ]
  },
  "application/vnd.cryptii.pipe+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.crypto-shade-file": {
    source: "iana"
  },
  "application/vnd.cryptomator.encrypted": {
    source: "iana"
  },
  "application/vnd.cryptomator.vault": {
    source: "iana"
  },
  "application/vnd.ctc-posml": {
    source: "iana",
    extensions: [
      "pml"
    ]
  },
  "application/vnd.ctct.ws+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.cups-pdf": {
    source: "iana"
  },
  "application/vnd.cups-postscript": {
    source: "iana"
  },
  "application/vnd.cups-ppd": {
    source: "iana",
    extensions: [
      "ppd"
    ]
  },
  "application/vnd.cups-raster": {
    source: "iana"
  },
  "application/vnd.cups-raw": {
    source: "iana"
  },
  "application/vnd.curl": {
    source: "iana"
  },
  "application/vnd.curl.car": {
    source: "apache",
    extensions: [
      "car"
    ]
  },
  "application/vnd.curl.pcurl": {
    source: "apache",
    extensions: [
      "pcurl"
    ]
  },
  "application/vnd.cyan.dean.root+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.cybank": {
    source: "iana"
  },
  "application/vnd.cyclonedx+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.cyclonedx+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.d2l.coursepackage1p0+zip": {
    source: "iana",
    compressible: !1
  },
  "application/vnd.d3m-dataset": {
    source: "iana"
  },
  "application/vnd.d3m-problem": {
    source: "iana"
  },
  "application/vnd.dart": {
    source: "iana",
    compressible: !0,
    extensions: [
      "dart"
    ]
  },
  "application/vnd.data-vision.rdz": {
    source: "iana",
    extensions: [
      "rdz"
    ]
  },
  "application/vnd.datapackage+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.dataresource+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.dbf": {
    source: "iana",
    extensions: [
      "dbf"
    ]
  },
  "application/vnd.debian.binary-package": {
    source: "iana"
  },
  "application/vnd.dece.data": {
    source: "iana",
    extensions: [
      "uvf",
      "uvvf",
      "uvd",
      "uvvd"
    ]
  },
  "application/vnd.dece.ttml+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "uvt",
      "uvvt"
    ]
  },
  "application/vnd.dece.unspecified": {
    source: "iana",
    extensions: [
      "uvx",
      "uvvx"
    ]
  },
  "application/vnd.dece.zip": {
    source: "iana",
    extensions: [
      "uvz",
      "uvvz"
    ]
  },
  "application/vnd.denovo.fcselayout-link": {
    source: "iana",
    extensions: [
      "fe_launch"
    ]
  },
  "application/vnd.desmume.movie": {
    source: "iana"
  },
  "application/vnd.dir-bi.plate-dl-nosuffix": {
    source: "iana"
  },
  "application/vnd.dm.delegation+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.dna": {
    source: "iana",
    extensions: [
      "dna"
    ]
  },
  "application/vnd.document+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.dolby.mlp": {
    source: "apache",
    extensions: [
      "mlp"
    ]
  },
  "application/vnd.dolby.mobile.1": {
    source: "iana"
  },
  "application/vnd.dolby.mobile.2": {
    source: "iana"
  },
  "application/vnd.doremir.scorecloud-binary-document": {
    source: "iana"
  },
  "application/vnd.dpgraph": {
    source: "iana",
    extensions: [
      "dpg"
    ]
  },
  "application/vnd.dreamfactory": {
    source: "iana",
    extensions: [
      "dfac"
    ]
  },
  "application/vnd.drive+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.ds-keypoint": {
    source: "apache",
    extensions: [
      "kpxx"
    ]
  },
  "application/vnd.dtg.local": {
    source: "iana"
  },
  "application/vnd.dtg.local.flash": {
    source: "iana"
  },
  "application/vnd.dtg.local.html": {
    source: "iana"
  },
  "application/vnd.dvb.ait": {
    source: "iana",
    extensions: [
      "ait"
    ]
  },
  "application/vnd.dvb.dvbisl+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.dvb.dvbj": {
    source: "iana"
  },
  "application/vnd.dvb.esgcontainer": {
    source: "iana"
  },
  "application/vnd.dvb.ipdcdftnotifaccess": {
    source: "iana"
  },
  "application/vnd.dvb.ipdcesgaccess": {
    source: "iana"
  },
  "application/vnd.dvb.ipdcesgaccess2": {
    source: "iana"
  },
  "application/vnd.dvb.ipdcesgpdd": {
    source: "iana"
  },
  "application/vnd.dvb.ipdcroaming": {
    source: "iana"
  },
  "application/vnd.dvb.iptv.alfec-base": {
    source: "iana"
  },
  "application/vnd.dvb.iptv.alfec-enhancement": {
    source: "iana"
  },
  "application/vnd.dvb.notif-aggregate-root+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.dvb.notif-container+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.dvb.notif-generic+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.dvb.notif-ia-msglist+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.dvb.notif-ia-registration-request+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.dvb.notif-ia-registration-response+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.dvb.notif-init+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.dvb.pfr": {
    source: "iana"
  },
  "application/vnd.dvb.service": {
    source: "iana",
    extensions: [
      "svc"
    ]
  },
  "application/vnd.dxr": {
    source: "iana"
  },
  "application/vnd.dynageo": {
    source: "iana",
    extensions: [
      "geo"
    ]
  },
  "application/vnd.dzr": {
    source: "iana"
  },
  "application/vnd.easykaraoke.cdgdownload": {
    source: "iana"
  },
  "application/vnd.ecdis-update": {
    source: "iana"
  },
  "application/vnd.ecip.rlp": {
    source: "iana"
  },
  "application/vnd.eclipse.ditto+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.ecowin.chart": {
    source: "iana",
    extensions: [
      "mag"
    ]
  },
  "application/vnd.ecowin.filerequest": {
    source: "iana"
  },
  "application/vnd.ecowin.fileupdate": {
    source: "iana"
  },
  "application/vnd.ecowin.series": {
    source: "iana"
  },
  "application/vnd.ecowin.seriesrequest": {
    source: "iana"
  },
  "application/vnd.ecowin.seriesupdate": {
    source: "iana"
  },
  "application/vnd.efi.img": {
    source: "iana"
  },
  "application/vnd.efi.iso": {
    source: "iana"
  },
  "application/vnd.emclient.accessrequest+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.enliven": {
    source: "iana",
    extensions: [
      "nml"
    ]
  },
  "application/vnd.enphase.envoy": {
    source: "iana"
  },
  "application/vnd.eprints.data+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.epson.esf": {
    source: "iana",
    extensions: [
      "esf"
    ]
  },
  "application/vnd.epson.msf": {
    source: "iana",
    extensions: [
      "msf"
    ]
  },
  "application/vnd.epson.quickanime": {
    source: "iana",
    extensions: [
      "qam"
    ]
  },
  "application/vnd.epson.salt": {
    source: "iana",
    extensions: [
      "slt"
    ]
  },
  "application/vnd.epson.ssf": {
    source: "iana",
    extensions: [
      "ssf"
    ]
  },
  "application/vnd.ericsson.quickcall": {
    source: "iana"
  },
  "application/vnd.espass-espass+zip": {
    source: "iana",
    compressible: !1
  },
  "application/vnd.eszigno3+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "es3",
      "et3"
    ]
  },
  "application/vnd.etsi.aoc+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.etsi.asic-e+zip": {
    source: "iana",
    compressible: !1
  },
  "application/vnd.etsi.asic-s+zip": {
    source: "iana",
    compressible: !1
  },
  "application/vnd.etsi.cug+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.etsi.iptvcommand+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.etsi.iptvdiscovery+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.etsi.iptvprofile+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.etsi.iptvsad-bc+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.etsi.iptvsad-cod+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.etsi.iptvsad-npvr+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.etsi.iptvservice+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.etsi.iptvsync+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.etsi.iptvueprofile+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.etsi.mcid+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.etsi.mheg5": {
    source: "iana"
  },
  "application/vnd.etsi.overload-control-policy-dataset+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.etsi.pstn+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.etsi.sci+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.etsi.simservs+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.etsi.timestamp-token": {
    source: "iana"
  },
  "application/vnd.etsi.tsl+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.etsi.tsl.der": {
    source: "iana"
  },
  "application/vnd.eu.kasparian.car+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.eudora.data": {
    source: "iana"
  },
  "application/vnd.evolv.ecig.profile": {
    source: "iana"
  },
  "application/vnd.evolv.ecig.settings": {
    source: "iana"
  },
  "application/vnd.evolv.ecig.theme": {
    source: "iana"
  },
  "application/vnd.exstream-empower+zip": {
    source: "iana",
    compressible: !1
  },
  "application/vnd.exstream-package": {
    source: "iana"
  },
  "application/vnd.ezpix-album": {
    source: "iana",
    extensions: [
      "ez2"
    ]
  },
  "application/vnd.ezpix-package": {
    source: "iana",
    extensions: [
      "ez3"
    ]
  },
  "application/vnd.f-secure.mobile": {
    source: "iana"
  },
  "application/vnd.familysearch.gedcom+zip": {
    source: "iana",
    compressible: !1
  },
  "application/vnd.fastcopy-disk-image": {
    source: "iana"
  },
  "application/vnd.fdf": {
    source: "iana",
    extensions: [
      "fdf"
    ]
  },
  "application/vnd.fdsn.mseed": {
    source: "iana",
    extensions: [
      "mseed"
    ]
  },
  "application/vnd.fdsn.seed": {
    source: "iana",
    extensions: [
      "seed",
      "dataless"
    ]
  },
  "application/vnd.ffsns": {
    source: "iana"
  },
  "application/vnd.ficlab.flb+zip": {
    source: "iana",
    compressible: !1
  },
  "application/vnd.filmit.zfc": {
    source: "iana"
  },
  "application/vnd.fints": {
    source: "iana"
  },
  "application/vnd.firemonkeys.cloudcell": {
    source: "iana"
  },
  "application/vnd.flographit": {
    source: "iana",
    extensions: [
      "gph"
    ]
  },
  "application/vnd.fluxtime.clip": {
    source: "iana",
    extensions: [
      "ftc"
    ]
  },
  "application/vnd.font-fontforge-sfd": {
    source: "iana"
  },
  "application/vnd.framemaker": {
    source: "iana",
    extensions: [
      "fm",
      "frame",
      "maker",
      "book"
    ]
  },
  "application/vnd.frogans.fnc": {
    source: "iana",
    extensions: [
      "fnc"
    ]
  },
  "application/vnd.frogans.ltf": {
    source: "iana",
    extensions: [
      "ltf"
    ]
  },
  "application/vnd.fsc.weblaunch": {
    source: "iana",
    extensions: [
      "fsc"
    ]
  },
  "application/vnd.fujifilm.fb.docuworks": {
    source: "iana"
  },
  "application/vnd.fujifilm.fb.docuworks.binder": {
    source: "iana"
  },
  "application/vnd.fujifilm.fb.docuworks.container": {
    source: "iana"
  },
  "application/vnd.fujifilm.fb.jfi+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.fujitsu.oasys": {
    source: "iana",
    extensions: [
      "oas"
    ]
  },
  "application/vnd.fujitsu.oasys2": {
    source: "iana",
    extensions: [
      "oa2"
    ]
  },
  "application/vnd.fujitsu.oasys3": {
    source: "iana",
    extensions: [
      "oa3"
    ]
  },
  "application/vnd.fujitsu.oasysgp": {
    source: "iana",
    extensions: [
      "fg5"
    ]
  },
  "application/vnd.fujitsu.oasysprs": {
    source: "iana",
    extensions: [
      "bh2"
    ]
  },
  "application/vnd.fujixerox.art-ex": {
    source: "iana"
  },
  "application/vnd.fujixerox.art4": {
    source: "iana"
  },
  "application/vnd.fujixerox.ddd": {
    source: "iana",
    extensions: [
      "ddd"
    ]
  },
  "application/vnd.fujixerox.docuworks": {
    source: "iana",
    extensions: [
      "xdw"
    ]
  },
  "application/vnd.fujixerox.docuworks.binder": {
    source: "iana",
    extensions: [
      "xbd"
    ]
  },
  "application/vnd.fujixerox.docuworks.container": {
    source: "iana"
  },
  "application/vnd.fujixerox.hbpl": {
    source: "iana"
  },
  "application/vnd.fut-misnet": {
    source: "iana"
  },
  "application/vnd.futoin+cbor": {
    source: "iana"
  },
  "application/vnd.futoin+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.fuzzysheet": {
    source: "iana",
    extensions: [
      "fzs"
    ]
  },
  "application/vnd.genomatix.tuxedo": {
    source: "iana",
    extensions: [
      "txd"
    ]
  },
  "application/vnd.gentics.grd+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.geo+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.geocube+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.geogebra.file": {
    source: "iana",
    extensions: [
      "ggb"
    ]
  },
  "application/vnd.geogebra.slides": {
    source: "iana"
  },
  "application/vnd.geogebra.tool": {
    source: "iana",
    extensions: [
      "ggt"
    ]
  },
  "application/vnd.geometry-explorer": {
    source: "iana",
    extensions: [
      "gex",
      "gre"
    ]
  },
  "application/vnd.geonext": {
    source: "iana",
    extensions: [
      "gxt"
    ]
  },
  "application/vnd.geoplan": {
    source: "iana",
    extensions: [
      "g2w"
    ]
  },
  "application/vnd.geospace": {
    source: "iana",
    extensions: [
      "g3w"
    ]
  },
  "application/vnd.gerber": {
    source: "iana"
  },
  "application/vnd.globalplatform.card-content-mgt": {
    source: "iana"
  },
  "application/vnd.globalplatform.card-content-mgt-response": {
    source: "iana"
  },
  "application/vnd.gmx": {
    source: "iana",
    extensions: [
      "gmx"
    ]
  },
  "application/vnd.google-apps.document": {
    compressible: !1,
    extensions: [
      "gdoc"
    ]
  },
  "application/vnd.google-apps.presentation": {
    compressible: !1,
    extensions: [
      "gslides"
    ]
  },
  "application/vnd.google-apps.spreadsheet": {
    compressible: !1,
    extensions: [
      "gsheet"
    ]
  },
  "application/vnd.google-earth.kml+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "kml"
    ]
  },
  "application/vnd.google-earth.kmz": {
    source: "iana",
    compressible: !1,
    extensions: [
      "kmz"
    ]
  },
  "application/vnd.gov.sk.e-form+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.gov.sk.e-form+zip": {
    source: "iana",
    compressible: !1
  },
  "application/vnd.gov.sk.xmldatacontainer+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.grafeq": {
    source: "iana",
    extensions: [
      "gqf",
      "gqs"
    ]
  },
  "application/vnd.gridmp": {
    source: "iana"
  },
  "application/vnd.groove-account": {
    source: "iana",
    extensions: [
      "gac"
    ]
  },
  "application/vnd.groove-help": {
    source: "iana",
    extensions: [
      "ghf"
    ]
  },
  "application/vnd.groove-identity-message": {
    source: "iana",
    extensions: [
      "gim"
    ]
  },
  "application/vnd.groove-injector": {
    source: "iana",
    extensions: [
      "grv"
    ]
  },
  "application/vnd.groove-tool-message": {
    source: "iana",
    extensions: [
      "gtm"
    ]
  },
  "application/vnd.groove-tool-template": {
    source: "iana",
    extensions: [
      "tpl"
    ]
  },
  "application/vnd.groove-vcard": {
    source: "iana",
    extensions: [
      "vcg"
    ]
  },
  "application/vnd.hal+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.hal+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "hal"
    ]
  },
  "application/vnd.handheld-entertainment+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "zmm"
    ]
  },
  "application/vnd.hbci": {
    source: "iana",
    extensions: [
      "hbci"
    ]
  },
  "application/vnd.hc+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.hcl-bireports": {
    source: "iana"
  },
  "application/vnd.hdt": {
    source: "iana"
  },
  "application/vnd.heroku+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.hhe.lesson-player": {
    source: "iana",
    extensions: [
      "les"
    ]
  },
  "application/vnd.hl7cda+xml": {
    source: "iana",
    charset: "UTF-8",
    compressible: !0
  },
  "application/vnd.hl7v2+xml": {
    source: "iana",
    charset: "UTF-8",
    compressible: !0
  },
  "application/vnd.hp-hpgl": {
    source: "iana",
    extensions: [
      "hpgl"
    ]
  },
  "application/vnd.hp-hpid": {
    source: "iana",
    extensions: [
      "hpid"
    ]
  },
  "application/vnd.hp-hps": {
    source: "iana",
    extensions: [
      "hps"
    ]
  },
  "application/vnd.hp-jlyt": {
    source: "iana",
    extensions: [
      "jlt"
    ]
  },
  "application/vnd.hp-pcl": {
    source: "iana",
    extensions: [
      "pcl"
    ]
  },
  "application/vnd.hp-pclxl": {
    source: "iana",
    extensions: [
      "pclxl"
    ]
  },
  "application/vnd.httphone": {
    source: "iana"
  },
  "application/vnd.hydrostatix.sof-data": {
    source: "iana",
    extensions: [
      "sfd-hdstx"
    ]
  },
  "application/vnd.hyper+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.hyper-item+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.hyperdrive+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.hzn-3d-crossword": {
    source: "iana"
  },
  "application/vnd.ibm.afplinedata": {
    source: "iana"
  },
  "application/vnd.ibm.electronic-media": {
    source: "iana"
  },
  "application/vnd.ibm.minipay": {
    source: "iana",
    extensions: [
      "mpy"
    ]
  },
  "application/vnd.ibm.modcap": {
    source: "iana",
    extensions: [
      "afp",
      "listafp",
      "list3820"
    ]
  },
  "application/vnd.ibm.rights-management": {
    source: "iana",
    extensions: [
      "irm"
    ]
  },
  "application/vnd.ibm.secure-container": {
    source: "iana",
    extensions: [
      "sc"
    ]
  },
  "application/vnd.iccprofile": {
    source: "iana",
    extensions: [
      "icc",
      "icm"
    ]
  },
  "application/vnd.ieee.1905": {
    source: "iana"
  },
  "application/vnd.igloader": {
    source: "iana",
    extensions: [
      "igl"
    ]
  },
  "application/vnd.imagemeter.folder+zip": {
    source: "iana",
    compressible: !1
  },
  "application/vnd.imagemeter.image+zip": {
    source: "iana",
    compressible: !1
  },
  "application/vnd.immervision-ivp": {
    source: "iana",
    extensions: [
      "ivp"
    ]
  },
  "application/vnd.immervision-ivu": {
    source: "iana",
    extensions: [
      "ivu"
    ]
  },
  "application/vnd.ims.imsccv1p1": {
    source: "iana"
  },
  "application/vnd.ims.imsccv1p2": {
    source: "iana"
  },
  "application/vnd.ims.imsccv1p3": {
    source: "iana"
  },
  "application/vnd.ims.lis.v2.result+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.ims.lti.v2.toolconsumerprofile+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.ims.lti.v2.toolproxy+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.ims.lti.v2.toolproxy.id+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.ims.lti.v2.toolsettings+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.ims.lti.v2.toolsettings.simple+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.informedcontrol.rms+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.informix-visionary": {
    source: "iana"
  },
  "application/vnd.infotech.project": {
    source: "iana"
  },
  "application/vnd.infotech.project+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.innopath.wamp.notification": {
    source: "iana"
  },
  "application/vnd.insors.igm": {
    source: "iana",
    extensions: [
      "igm"
    ]
  },
  "application/vnd.intercon.formnet": {
    source: "iana",
    extensions: [
      "xpw",
      "xpx"
    ]
  },
  "application/vnd.intergeo": {
    source: "iana",
    extensions: [
      "i2g"
    ]
  },
  "application/vnd.intertrust.digibox": {
    source: "iana"
  },
  "application/vnd.intertrust.nncp": {
    source: "iana"
  },
  "application/vnd.intu.qbo": {
    source: "iana",
    extensions: [
      "qbo"
    ]
  },
  "application/vnd.intu.qfx": {
    source: "iana",
    extensions: [
      "qfx"
    ]
  },
  "application/vnd.iptc.g2.catalogitem+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.iptc.g2.conceptitem+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.iptc.g2.knowledgeitem+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.iptc.g2.newsitem+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.iptc.g2.newsmessage+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.iptc.g2.packageitem+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.iptc.g2.planningitem+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.ipunplugged.rcprofile": {
    source: "iana",
    extensions: [
      "rcprofile"
    ]
  },
  "application/vnd.irepository.package+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "irp"
    ]
  },
  "application/vnd.is-xpr": {
    source: "iana",
    extensions: [
      "xpr"
    ]
  },
  "application/vnd.isac.fcs": {
    source: "iana",
    extensions: [
      "fcs"
    ]
  },
  "application/vnd.iso11783-10+zip": {
    source: "iana",
    compressible: !1
  },
  "application/vnd.jam": {
    source: "iana",
    extensions: [
      "jam"
    ]
  },
  "application/vnd.japannet-directory-service": {
    source: "iana"
  },
  "application/vnd.japannet-jpnstore-wakeup": {
    source: "iana"
  },
  "application/vnd.japannet-payment-wakeup": {
    source: "iana"
  },
  "application/vnd.japannet-registration": {
    source: "iana"
  },
  "application/vnd.japannet-registration-wakeup": {
    source: "iana"
  },
  "application/vnd.japannet-setstore-wakeup": {
    source: "iana"
  },
  "application/vnd.japannet-verification": {
    source: "iana"
  },
  "application/vnd.japannet-verification-wakeup": {
    source: "iana"
  },
  "application/vnd.jcp.javame.midlet-rms": {
    source: "iana",
    extensions: [
      "rms"
    ]
  },
  "application/vnd.jisp": {
    source: "iana",
    extensions: [
      "jisp"
    ]
  },
  "application/vnd.joost.joda-archive": {
    source: "iana",
    extensions: [
      "joda"
    ]
  },
  "application/vnd.jsk.isdn-ngn": {
    source: "iana"
  },
  "application/vnd.kahootz": {
    source: "iana",
    extensions: [
      "ktz",
      "ktr"
    ]
  },
  "application/vnd.kde.karbon": {
    source: "iana",
    extensions: [
      "karbon"
    ]
  },
  "application/vnd.kde.kchart": {
    source: "iana",
    extensions: [
      "chrt"
    ]
  },
  "application/vnd.kde.kformula": {
    source: "iana",
    extensions: [
      "kfo"
    ]
  },
  "application/vnd.kde.kivio": {
    source: "iana",
    extensions: [
      "flw"
    ]
  },
  "application/vnd.kde.kontour": {
    source: "iana",
    extensions: [
      "kon"
    ]
  },
  "application/vnd.kde.kpresenter": {
    source: "iana",
    extensions: [
      "kpr",
      "kpt"
    ]
  },
  "application/vnd.kde.kspread": {
    source: "iana",
    extensions: [
      "ksp"
    ]
  },
  "application/vnd.kde.kword": {
    source: "iana",
    extensions: [
      "kwd",
      "kwt"
    ]
  },
  "application/vnd.kenameaapp": {
    source: "iana",
    extensions: [
      "htke"
    ]
  },
  "application/vnd.kidspiration": {
    source: "iana",
    extensions: [
      "kia"
    ]
  },
  "application/vnd.kinar": {
    source: "iana",
    extensions: [
      "kne",
      "knp"
    ]
  },
  "application/vnd.koan": {
    source: "iana",
    extensions: [
      "skp",
      "skd",
      "skt",
      "skm"
    ]
  },
  "application/vnd.kodak-descriptor": {
    source: "iana",
    extensions: [
      "sse"
    ]
  },
  "application/vnd.las": {
    source: "iana"
  },
  "application/vnd.las.las+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.las.las+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "lasxml"
    ]
  },
  "application/vnd.laszip": {
    source: "iana"
  },
  "application/vnd.leap+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.liberty-request+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.llamagraphics.life-balance.desktop": {
    source: "iana",
    extensions: [
      "lbd"
    ]
  },
  "application/vnd.llamagraphics.life-balance.exchange+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "lbe"
    ]
  },
  "application/vnd.logipipe.circuit+zip": {
    source: "iana",
    compressible: !1
  },
  "application/vnd.loom": {
    source: "iana"
  },
  "application/vnd.lotus-1-2-3": {
    source: "iana",
    extensions: [
      "123"
    ]
  },
  "application/vnd.lotus-approach": {
    source: "iana",
    extensions: [
      "apr"
    ]
  },
  "application/vnd.lotus-freelance": {
    source: "iana",
    extensions: [
      "pre"
    ]
  },
  "application/vnd.lotus-notes": {
    source: "iana",
    extensions: [
      "nsf"
    ]
  },
  "application/vnd.lotus-organizer": {
    source: "iana",
    extensions: [
      "org"
    ]
  },
  "application/vnd.lotus-screencam": {
    source: "iana",
    extensions: [
      "scm"
    ]
  },
  "application/vnd.lotus-wordpro": {
    source: "iana",
    extensions: [
      "lwp"
    ]
  },
  "application/vnd.macports.portpkg": {
    source: "iana",
    extensions: [
      "portpkg"
    ]
  },
  "application/vnd.mapbox-vector-tile": {
    source: "iana",
    extensions: [
      "mvt"
    ]
  },
  "application/vnd.marlin.drm.actiontoken+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.marlin.drm.conftoken+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.marlin.drm.license+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.marlin.drm.mdcf": {
    source: "iana"
  },
  "application/vnd.mason+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.maxar.archive.3tz+zip": {
    source: "iana",
    compressible: !1
  },
  "application/vnd.maxmind.maxmind-db": {
    source: "iana"
  },
  "application/vnd.mcd": {
    source: "iana",
    extensions: [
      "mcd"
    ]
  },
  "application/vnd.medcalcdata": {
    source: "iana",
    extensions: [
      "mc1"
    ]
  },
  "application/vnd.mediastation.cdkey": {
    source: "iana",
    extensions: [
      "cdkey"
    ]
  },
  "application/vnd.meridian-slingshot": {
    source: "iana"
  },
  "application/vnd.mfer": {
    source: "iana",
    extensions: [
      "mwf"
    ]
  },
  "application/vnd.mfmp": {
    source: "iana",
    extensions: [
      "mfm"
    ]
  },
  "application/vnd.micro+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.micrografx.flo": {
    source: "iana",
    extensions: [
      "flo"
    ]
  },
  "application/vnd.micrografx.igx": {
    source: "iana",
    extensions: [
      "igx"
    ]
  },
  "application/vnd.microsoft.portable-executable": {
    source: "iana"
  },
  "application/vnd.microsoft.windows.thumbnail-cache": {
    source: "iana"
  },
  "application/vnd.miele+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.mif": {
    source: "iana",
    extensions: [
      "mif"
    ]
  },
  "application/vnd.minisoft-hp3000-save": {
    source: "iana"
  },
  "application/vnd.mitsubishi.misty-guard.trustweb": {
    source: "iana"
  },
  "application/vnd.mobius.daf": {
    source: "iana",
    extensions: [
      "daf"
    ]
  },
  "application/vnd.mobius.dis": {
    source: "iana",
    extensions: [
      "dis"
    ]
  },
  "application/vnd.mobius.mbk": {
    source: "iana",
    extensions: [
      "mbk"
    ]
  },
  "application/vnd.mobius.mqy": {
    source: "iana",
    extensions: [
      "mqy"
    ]
  },
  "application/vnd.mobius.msl": {
    source: "iana",
    extensions: [
      "msl"
    ]
  },
  "application/vnd.mobius.plc": {
    source: "iana",
    extensions: [
      "plc"
    ]
  },
  "application/vnd.mobius.txf": {
    source: "iana",
    extensions: [
      "txf"
    ]
  },
  "application/vnd.mophun.application": {
    source: "iana",
    extensions: [
      "mpn"
    ]
  },
  "application/vnd.mophun.certificate": {
    source: "iana",
    extensions: [
      "mpc"
    ]
  },
  "application/vnd.motorola.flexsuite": {
    source: "iana"
  },
  "application/vnd.motorola.flexsuite.adsi": {
    source: "iana"
  },
  "application/vnd.motorola.flexsuite.fis": {
    source: "iana"
  },
  "application/vnd.motorola.flexsuite.gotap": {
    source: "iana"
  },
  "application/vnd.motorola.flexsuite.kmr": {
    source: "iana"
  },
  "application/vnd.motorola.flexsuite.ttc": {
    source: "iana"
  },
  "application/vnd.motorola.flexsuite.wem": {
    source: "iana"
  },
  "application/vnd.motorola.iprm": {
    source: "iana"
  },
  "application/vnd.mozilla.xul+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "xul"
    ]
  },
  "application/vnd.ms-3mfdocument": {
    source: "iana"
  },
  "application/vnd.ms-artgalry": {
    source: "iana",
    extensions: [
      "cil"
    ]
  },
  "application/vnd.ms-asf": {
    source: "iana"
  },
  "application/vnd.ms-cab-compressed": {
    source: "iana",
    extensions: [
      "cab"
    ]
  },
  "application/vnd.ms-color.iccprofile": {
    source: "apache"
  },
  "application/vnd.ms-excel": {
    source: "iana",
    compressible: !1,
    extensions: [
      "xls",
      "xlm",
      "xla",
      "xlc",
      "xlt",
      "xlw"
    ]
  },
  "application/vnd.ms-excel.addin.macroenabled.12": {
    source: "iana",
    extensions: [
      "xlam"
    ]
  },
  "application/vnd.ms-excel.sheet.binary.macroenabled.12": {
    source: "iana",
    extensions: [
      "xlsb"
    ]
  },
  "application/vnd.ms-excel.sheet.macroenabled.12": {
    source: "iana",
    extensions: [
      "xlsm"
    ]
  },
  "application/vnd.ms-excel.template.macroenabled.12": {
    source: "iana",
    extensions: [
      "xltm"
    ]
  },
  "application/vnd.ms-fontobject": {
    source: "iana",
    compressible: !0,
    extensions: [
      "eot"
    ]
  },
  "application/vnd.ms-htmlhelp": {
    source: "iana",
    extensions: [
      "chm"
    ]
  },
  "application/vnd.ms-ims": {
    source: "iana",
    extensions: [
      "ims"
    ]
  },
  "application/vnd.ms-lrm": {
    source: "iana",
    extensions: [
      "lrm"
    ]
  },
  "application/vnd.ms-office.activex+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.ms-officetheme": {
    source: "iana",
    extensions: [
      "thmx"
    ]
  },
  "application/vnd.ms-opentype": {
    source: "apache",
    compressible: !0
  },
  "application/vnd.ms-outlook": {
    compressible: !1,
    extensions: [
      "msg"
    ]
  },
  "application/vnd.ms-package.obfuscated-opentype": {
    source: "apache"
  },
  "application/vnd.ms-pki.seccat": {
    source: "apache",
    extensions: [
      "cat"
    ]
  },
  "application/vnd.ms-pki.stl": {
    source: "apache",
    extensions: [
      "stl"
    ]
  },
  "application/vnd.ms-playready.initiator+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.ms-powerpoint": {
    source: "iana",
    compressible: !1,
    extensions: [
      "ppt",
      "pps",
      "pot"
    ]
  },
  "application/vnd.ms-powerpoint.addin.macroenabled.12": {
    source: "iana",
    extensions: [
      "ppam"
    ]
  },
  "application/vnd.ms-powerpoint.presentation.macroenabled.12": {
    source: "iana",
    extensions: [
      "pptm"
    ]
  },
  "application/vnd.ms-powerpoint.slide.macroenabled.12": {
    source: "iana",
    extensions: [
      "sldm"
    ]
  },
  "application/vnd.ms-powerpoint.slideshow.macroenabled.12": {
    source: "iana",
    extensions: [
      "ppsm"
    ]
  },
  "application/vnd.ms-powerpoint.template.macroenabled.12": {
    source: "iana",
    extensions: [
      "potm"
    ]
  },
  "application/vnd.ms-printdevicecapabilities+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.ms-printing.printticket+xml": {
    source: "apache",
    compressible: !0
  },
  "application/vnd.ms-printschematicket+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.ms-project": {
    source: "iana",
    extensions: [
      "mpp",
      "mpt"
    ]
  },
  "application/vnd.ms-tnef": {
    source: "iana"
  },
  "application/vnd.ms-windows.devicepairing": {
    source: "iana"
  },
  "application/vnd.ms-windows.nwprinting.oob": {
    source: "iana"
  },
  "application/vnd.ms-windows.printerpairing": {
    source: "iana"
  },
  "application/vnd.ms-windows.wsd.oob": {
    source: "iana"
  },
  "application/vnd.ms-wmdrm.lic-chlg-req": {
    source: "iana"
  },
  "application/vnd.ms-wmdrm.lic-resp": {
    source: "iana"
  },
  "application/vnd.ms-wmdrm.meter-chlg-req": {
    source: "iana"
  },
  "application/vnd.ms-wmdrm.meter-resp": {
    source: "iana"
  },
  "application/vnd.ms-word.document.macroenabled.12": {
    source: "iana",
    extensions: [
      "docm"
    ]
  },
  "application/vnd.ms-word.template.macroenabled.12": {
    source: "iana",
    extensions: [
      "dotm"
    ]
  },
  "application/vnd.ms-works": {
    source: "iana",
    extensions: [
      "wps",
      "wks",
      "wcm",
      "wdb"
    ]
  },
  "application/vnd.ms-wpl": {
    source: "iana",
    extensions: [
      "wpl"
    ]
  },
  "application/vnd.ms-xpsdocument": {
    source: "iana",
    compressible: !1,
    extensions: [
      "xps"
    ]
  },
  "application/vnd.msa-disk-image": {
    source: "iana"
  },
  "application/vnd.mseq": {
    source: "iana",
    extensions: [
      "mseq"
    ]
  },
  "application/vnd.msign": {
    source: "iana"
  },
  "application/vnd.multiad.creator": {
    source: "iana"
  },
  "application/vnd.multiad.creator.cif": {
    source: "iana"
  },
  "application/vnd.music-niff": {
    source: "iana"
  },
  "application/vnd.musician": {
    source: "iana",
    extensions: [
      "mus"
    ]
  },
  "application/vnd.muvee.style": {
    source: "iana",
    extensions: [
      "msty"
    ]
  },
  "application/vnd.mynfc": {
    source: "iana",
    extensions: [
      "taglet"
    ]
  },
  "application/vnd.nacamar.ybrid+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.ncd.control": {
    source: "iana"
  },
  "application/vnd.ncd.reference": {
    source: "iana"
  },
  "application/vnd.nearst.inv+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.nebumind.line": {
    source: "iana"
  },
  "application/vnd.nervana": {
    source: "iana"
  },
  "application/vnd.netfpx": {
    source: "iana"
  },
  "application/vnd.neurolanguage.nlu": {
    source: "iana",
    extensions: [
      "nlu"
    ]
  },
  "application/vnd.nimn": {
    source: "iana"
  },
  "application/vnd.nintendo.nitro.rom": {
    source: "iana"
  },
  "application/vnd.nintendo.snes.rom": {
    source: "iana"
  },
  "application/vnd.nitf": {
    source: "iana",
    extensions: [
      "ntf",
      "nitf"
    ]
  },
  "application/vnd.noblenet-directory": {
    source: "iana",
    extensions: [
      "nnd"
    ]
  },
  "application/vnd.noblenet-sealer": {
    source: "iana",
    extensions: [
      "nns"
    ]
  },
  "application/vnd.noblenet-web": {
    source: "iana",
    extensions: [
      "nnw"
    ]
  },
  "application/vnd.nokia.catalogs": {
    source: "iana"
  },
  "application/vnd.nokia.conml+wbxml": {
    source: "iana"
  },
  "application/vnd.nokia.conml+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.nokia.iptv.config+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.nokia.isds-radio-presets": {
    source: "iana"
  },
  "application/vnd.nokia.landmark+wbxml": {
    source: "iana"
  },
  "application/vnd.nokia.landmark+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.nokia.landmarkcollection+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.nokia.n-gage.ac+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "ac"
    ]
  },
  "application/vnd.nokia.n-gage.data": {
    source: "iana",
    extensions: [
      "ngdat"
    ]
  },
  "application/vnd.nokia.n-gage.symbian.install": {
    source: "iana",
    extensions: [
      "n-gage"
    ]
  },
  "application/vnd.nokia.ncd": {
    source: "iana"
  },
  "application/vnd.nokia.pcd+wbxml": {
    source: "iana"
  },
  "application/vnd.nokia.pcd+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.nokia.radio-preset": {
    source: "iana",
    extensions: [
      "rpst"
    ]
  },
  "application/vnd.nokia.radio-presets": {
    source: "iana",
    extensions: [
      "rpss"
    ]
  },
  "application/vnd.novadigm.edm": {
    source: "iana",
    extensions: [
      "edm"
    ]
  },
  "application/vnd.novadigm.edx": {
    source: "iana",
    extensions: [
      "edx"
    ]
  },
  "application/vnd.novadigm.ext": {
    source: "iana",
    extensions: [
      "ext"
    ]
  },
  "application/vnd.ntt-local.content-share": {
    source: "iana"
  },
  "application/vnd.ntt-local.file-transfer": {
    source: "iana"
  },
  "application/vnd.ntt-local.ogw_remote-access": {
    source: "iana"
  },
  "application/vnd.ntt-local.sip-ta_remote": {
    source: "iana"
  },
  "application/vnd.ntt-local.sip-ta_tcp_stream": {
    source: "iana"
  },
  "application/vnd.oasis.opendocument.chart": {
    source: "iana",
    extensions: [
      "odc"
    ]
  },
  "application/vnd.oasis.opendocument.chart-template": {
    source: "iana",
    extensions: [
      "otc"
    ]
  },
  "application/vnd.oasis.opendocument.database": {
    source: "iana",
    extensions: [
      "odb"
    ]
  },
  "application/vnd.oasis.opendocument.formula": {
    source: "iana",
    extensions: [
      "odf"
    ]
  },
  "application/vnd.oasis.opendocument.formula-template": {
    source: "iana",
    extensions: [
      "odft"
    ]
  },
  "application/vnd.oasis.opendocument.graphics": {
    source: "iana",
    compressible: !1,
    extensions: [
      "odg"
    ]
  },
  "application/vnd.oasis.opendocument.graphics-template": {
    source: "iana",
    extensions: [
      "otg"
    ]
  },
  "application/vnd.oasis.opendocument.image": {
    source: "iana",
    extensions: [
      "odi"
    ]
  },
  "application/vnd.oasis.opendocument.image-template": {
    source: "iana",
    extensions: [
      "oti"
    ]
  },
  "application/vnd.oasis.opendocument.presentation": {
    source: "iana",
    compressible: !1,
    extensions: [
      "odp"
    ]
  },
  "application/vnd.oasis.opendocument.presentation-template": {
    source: "iana",
    extensions: [
      "otp"
    ]
  },
  "application/vnd.oasis.opendocument.spreadsheet": {
    source: "iana",
    compressible: !1,
    extensions: [
      "ods"
    ]
  },
  "application/vnd.oasis.opendocument.spreadsheet-template": {
    source: "iana",
    extensions: [
      "ots"
    ]
  },
  "application/vnd.oasis.opendocument.text": {
    source: "iana",
    compressible: !1,
    extensions: [
      "odt"
    ]
  },
  "application/vnd.oasis.opendocument.text-master": {
    source: "iana",
    extensions: [
      "odm"
    ]
  },
  "application/vnd.oasis.opendocument.text-template": {
    source: "iana",
    extensions: [
      "ott"
    ]
  },
  "application/vnd.oasis.opendocument.text-web": {
    source: "iana",
    extensions: [
      "oth"
    ]
  },
  "application/vnd.obn": {
    source: "iana"
  },
  "application/vnd.ocf+cbor": {
    source: "iana"
  },
  "application/vnd.oci.image.manifest.v1+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.oftn.l10n+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.oipf.contentaccessdownload+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.oipf.contentaccessstreaming+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.oipf.cspg-hexbinary": {
    source: "iana"
  },
  "application/vnd.oipf.dae.svg+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.oipf.dae.xhtml+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.oipf.mippvcontrolmessage+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.oipf.pae.gem": {
    source: "iana"
  },
  "application/vnd.oipf.spdiscovery+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.oipf.spdlist+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.oipf.ueprofile+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.oipf.userprofile+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.olpc-sugar": {
    source: "iana",
    extensions: [
      "xo"
    ]
  },
  "application/vnd.oma-scws-config": {
    source: "iana"
  },
  "application/vnd.oma-scws-http-request": {
    source: "iana"
  },
  "application/vnd.oma-scws-http-response": {
    source: "iana"
  },
  "application/vnd.oma.bcast.associated-procedure-parameter+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.oma.bcast.drm-trigger+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.oma.bcast.imd+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.oma.bcast.ltkm": {
    source: "iana"
  },
  "application/vnd.oma.bcast.notification+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.oma.bcast.provisioningtrigger": {
    source: "iana"
  },
  "application/vnd.oma.bcast.sgboot": {
    source: "iana"
  },
  "application/vnd.oma.bcast.sgdd+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.oma.bcast.sgdu": {
    source: "iana"
  },
  "application/vnd.oma.bcast.simple-symbol-container": {
    source: "iana"
  },
  "application/vnd.oma.bcast.smartcard-trigger+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.oma.bcast.sprov+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.oma.bcast.stkm": {
    source: "iana"
  },
  "application/vnd.oma.cab-address-book+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.oma.cab-feature-handler+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.oma.cab-pcc+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.oma.cab-subs-invite+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.oma.cab-user-prefs+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.oma.dcd": {
    source: "iana"
  },
  "application/vnd.oma.dcdc": {
    source: "iana"
  },
  "application/vnd.oma.dd2+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "dd2"
    ]
  },
  "application/vnd.oma.drm.risd+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.oma.group-usage-list+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.oma.lwm2m+cbor": {
    source: "iana"
  },
  "application/vnd.oma.lwm2m+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.oma.lwm2m+tlv": {
    source: "iana"
  },
  "application/vnd.oma.pal+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.oma.poc.detailed-progress-report+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.oma.poc.final-report+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.oma.poc.groups+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.oma.poc.invocation-descriptor+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.oma.poc.optimized-progress-report+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.oma.push": {
    source: "iana"
  },
  "application/vnd.oma.scidm.messages+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.oma.xcap-directory+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.omads-email+xml": {
    source: "iana",
    charset: "UTF-8",
    compressible: !0
  },
  "application/vnd.omads-file+xml": {
    source: "iana",
    charset: "UTF-8",
    compressible: !0
  },
  "application/vnd.omads-folder+xml": {
    source: "iana",
    charset: "UTF-8",
    compressible: !0
  },
  "application/vnd.omaloc-supl-init": {
    source: "iana"
  },
  "application/vnd.onepager": {
    source: "iana"
  },
  "application/vnd.onepagertamp": {
    source: "iana"
  },
  "application/vnd.onepagertamx": {
    source: "iana"
  },
  "application/vnd.onepagertat": {
    source: "iana"
  },
  "application/vnd.onepagertatp": {
    source: "iana"
  },
  "application/vnd.onepagertatx": {
    source: "iana"
  },
  "application/vnd.openblox.game+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "obgx"
    ]
  },
  "application/vnd.openblox.game-binary": {
    source: "iana"
  },
  "application/vnd.openeye.oeb": {
    source: "iana"
  },
  "application/vnd.openofficeorg.extension": {
    source: "apache",
    extensions: [
      "oxt"
    ]
  },
  "application/vnd.openstreetmap.data+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "osm"
    ]
  },
  "application/vnd.opentimestamps.ots": {
    source: "iana"
  },
  "application/vnd.openxmlformats-officedocument.custom-properties+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.customxmlproperties+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.drawing+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.drawingml.chart+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.drawingml.chartshapes+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.drawingml.diagramcolors+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.drawingml.diagramdata+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.drawingml.diagramlayout+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.drawingml.diagramstyle+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.extended-properties+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.presentationml.commentauthors+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.presentationml.comments+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.presentationml.handoutmaster+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.presentationml.notesmaster+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.presentationml.notesslide+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": {
    source: "iana",
    compressible: !1,
    extensions: [
      "pptx"
    ]
  },
  "application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.presentationml.presprops+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.presentationml.slide": {
    source: "iana",
    extensions: [
      "sldx"
    ]
  },
  "application/vnd.openxmlformats-officedocument.presentationml.slide+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.presentationml.slidelayout+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.presentationml.slidemaster+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.presentationml.slideshow": {
    source: "iana",
    extensions: [
      "ppsx"
    ]
  },
  "application/vnd.openxmlformats-officedocument.presentationml.slideshow.main+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.presentationml.slideupdateinfo+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.presentationml.tablestyles+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.presentationml.tags+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.presentationml.template": {
    source: "iana",
    extensions: [
      "potx"
    ]
  },
  "application/vnd.openxmlformats-officedocument.presentationml.template.main+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.presentationml.viewprops+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.spreadsheetml.calcchain+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.spreadsheetml.chartsheet+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.spreadsheetml.comments+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.spreadsheetml.connections+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.spreadsheetml.dialogsheet+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.spreadsheetml.externallink+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.spreadsheetml.pivotcachedefinition+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.spreadsheetml.pivotcacherecords+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.spreadsheetml.pivottable+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.spreadsheetml.querytable+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.spreadsheetml.revisionheaders+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.spreadsheetml.revisionlog+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sharedstrings+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": {
    source: "iana",
    compressible: !1,
    extensions: [
      "xlsx"
    ]
  },
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheetmetadata+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.spreadsheetml.table+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.spreadsheetml.tablesinglecells+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.spreadsheetml.template": {
    source: "iana",
    extensions: [
      "xltx"
    ]
  },
  "application/vnd.openxmlformats-officedocument.spreadsheetml.template.main+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.spreadsheetml.usernames+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.spreadsheetml.volatiledependencies+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.theme+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.themeoverride+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.vmldrawing": {
    source: "iana"
  },
  "application/vnd.openxmlformats-officedocument.wordprocessingml.comments+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": {
    source: "iana",
    compressible: !1,
    extensions: [
      "docx"
    ]
  },
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document.glossary+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.wordprocessingml.endnotes+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.wordprocessingml.fonttable+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.wordprocessingml.footnotes+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.wordprocessingml.template": {
    source: "iana",
    extensions: [
      "dotx"
    ]
  },
  "application/vnd.openxmlformats-officedocument.wordprocessingml.template.main+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-officedocument.wordprocessingml.websettings+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-package.core-properties+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-package.digital-signature-xmlsignature+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.openxmlformats-package.relationships+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.oracle.resource+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.orange.indata": {
    source: "iana"
  },
  "application/vnd.osa.netdeploy": {
    source: "iana"
  },
  "application/vnd.osgeo.mapguide.package": {
    source: "iana",
    extensions: [
      "mgp"
    ]
  },
  "application/vnd.osgi.bundle": {
    source: "iana"
  },
  "application/vnd.osgi.dp": {
    source: "iana",
    extensions: [
      "dp"
    ]
  },
  "application/vnd.osgi.subsystem": {
    source: "iana",
    extensions: [
      "esa"
    ]
  },
  "application/vnd.otps.ct-kip+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.oxli.countgraph": {
    source: "iana"
  },
  "application/vnd.pagerduty+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.palm": {
    source: "iana",
    extensions: [
      "pdb",
      "pqa",
      "oprc"
    ]
  },
  "application/vnd.panoply": {
    source: "iana"
  },
  "application/vnd.paos.xml": {
    source: "iana"
  },
  "application/vnd.patentdive": {
    source: "iana"
  },
  "application/vnd.patientecommsdoc": {
    source: "iana"
  },
  "application/vnd.pawaafile": {
    source: "iana",
    extensions: [
      "paw"
    ]
  },
  "application/vnd.pcos": {
    source: "iana"
  },
  "application/vnd.pg.format": {
    source: "iana",
    extensions: [
      "str"
    ]
  },
  "application/vnd.pg.osasli": {
    source: "iana",
    extensions: [
      "ei6"
    ]
  },
  "application/vnd.piaccess.application-licence": {
    source: "iana"
  },
  "application/vnd.picsel": {
    source: "iana",
    extensions: [
      "efif"
    ]
  },
  "application/vnd.pmi.widget": {
    source: "iana",
    extensions: [
      "wg"
    ]
  },
  "application/vnd.poc.group-advertisement+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.pocketlearn": {
    source: "iana",
    extensions: [
      "plf"
    ]
  },
  "application/vnd.powerbuilder6": {
    source: "iana",
    extensions: [
      "pbd"
    ]
  },
  "application/vnd.powerbuilder6-s": {
    source: "iana"
  },
  "application/vnd.powerbuilder7": {
    source: "iana"
  },
  "application/vnd.powerbuilder7-s": {
    source: "iana"
  },
  "application/vnd.powerbuilder75": {
    source: "iana"
  },
  "application/vnd.powerbuilder75-s": {
    source: "iana"
  },
  "application/vnd.preminet": {
    source: "iana"
  },
  "application/vnd.previewsystems.box": {
    source: "iana",
    extensions: [
      "box"
    ]
  },
  "application/vnd.proteus.magazine": {
    source: "iana",
    extensions: [
      "mgz"
    ]
  },
  "application/vnd.psfs": {
    source: "iana"
  },
  "application/vnd.publishare-delta-tree": {
    source: "iana",
    extensions: [
      "qps"
    ]
  },
  "application/vnd.pvi.ptid1": {
    source: "iana",
    extensions: [
      "ptid"
    ]
  },
  "application/vnd.pwg-multiplexed": {
    source: "iana"
  },
  "application/vnd.pwg-xhtml-print+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.qualcomm.brew-app-res": {
    source: "iana"
  },
  "application/vnd.quarantainenet": {
    source: "iana"
  },
  "application/vnd.quark.quarkxpress": {
    source: "iana",
    extensions: [
      "qxd",
      "qxt",
      "qwd",
      "qwt",
      "qxl",
      "qxb"
    ]
  },
  "application/vnd.quobject-quoxdocument": {
    source: "iana"
  },
  "application/vnd.radisys.moml+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.radisys.msml+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.radisys.msml-audit+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.radisys.msml-audit-conf+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.radisys.msml-audit-conn+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.radisys.msml-audit-dialog+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.radisys.msml-audit-stream+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.radisys.msml-conf+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.radisys.msml-dialog+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.radisys.msml-dialog-base+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.radisys.msml-dialog-fax-detect+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.radisys.msml-dialog-fax-sendrecv+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.radisys.msml-dialog-group+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.radisys.msml-dialog-speech+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.radisys.msml-dialog-transform+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.rainstor.data": {
    source: "iana"
  },
  "application/vnd.rapid": {
    source: "iana"
  },
  "application/vnd.rar": {
    source: "iana",
    extensions: [
      "rar"
    ]
  },
  "application/vnd.realvnc.bed": {
    source: "iana",
    extensions: [
      "bed"
    ]
  },
  "application/vnd.recordare.musicxml": {
    source: "iana",
    extensions: [
      "mxl"
    ]
  },
  "application/vnd.recordare.musicxml+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "musicxml"
    ]
  },
  "application/vnd.renlearn.rlprint": {
    source: "iana"
  },
  "application/vnd.resilient.logic": {
    source: "iana"
  },
  "application/vnd.restful+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.rig.cryptonote": {
    source: "iana",
    extensions: [
      "cryptonote"
    ]
  },
  "application/vnd.rim.cod": {
    source: "apache",
    extensions: [
      "cod"
    ]
  },
  "application/vnd.rn-realmedia": {
    source: "apache",
    extensions: [
      "rm"
    ]
  },
  "application/vnd.rn-realmedia-vbr": {
    source: "apache",
    extensions: [
      "rmvb"
    ]
  },
  "application/vnd.route66.link66+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "link66"
    ]
  },
  "application/vnd.rs-274x": {
    source: "iana"
  },
  "application/vnd.ruckus.download": {
    source: "iana"
  },
  "application/vnd.s3sms": {
    source: "iana"
  },
  "application/vnd.sailingtracker.track": {
    source: "iana",
    extensions: [
      "st"
    ]
  },
  "application/vnd.sar": {
    source: "iana"
  },
  "application/vnd.sbm.cid": {
    source: "iana"
  },
  "application/vnd.sbm.mid2": {
    source: "iana"
  },
  "application/vnd.scribus": {
    source: "iana"
  },
  "application/vnd.sealed.3df": {
    source: "iana"
  },
  "application/vnd.sealed.csf": {
    source: "iana"
  },
  "application/vnd.sealed.doc": {
    source: "iana"
  },
  "application/vnd.sealed.eml": {
    source: "iana"
  },
  "application/vnd.sealed.mht": {
    source: "iana"
  },
  "application/vnd.sealed.net": {
    source: "iana"
  },
  "application/vnd.sealed.ppt": {
    source: "iana"
  },
  "application/vnd.sealed.tiff": {
    source: "iana"
  },
  "application/vnd.sealed.xls": {
    source: "iana"
  },
  "application/vnd.sealedmedia.softseal.html": {
    source: "iana"
  },
  "application/vnd.sealedmedia.softseal.pdf": {
    source: "iana"
  },
  "application/vnd.seemail": {
    source: "iana",
    extensions: [
      "see"
    ]
  },
  "application/vnd.seis+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.sema": {
    source: "iana",
    extensions: [
      "sema"
    ]
  },
  "application/vnd.semd": {
    source: "iana",
    extensions: [
      "semd"
    ]
  },
  "application/vnd.semf": {
    source: "iana",
    extensions: [
      "semf"
    ]
  },
  "application/vnd.shade-save-file": {
    source: "iana"
  },
  "application/vnd.shana.informed.formdata": {
    source: "iana",
    extensions: [
      "ifm"
    ]
  },
  "application/vnd.shana.informed.formtemplate": {
    source: "iana",
    extensions: [
      "itp"
    ]
  },
  "application/vnd.shana.informed.interchange": {
    source: "iana",
    extensions: [
      "iif"
    ]
  },
  "application/vnd.shana.informed.package": {
    source: "iana",
    extensions: [
      "ipk"
    ]
  },
  "application/vnd.shootproof+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.shopkick+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.shp": {
    source: "iana"
  },
  "application/vnd.shx": {
    source: "iana"
  },
  "application/vnd.sigrok.session": {
    source: "iana"
  },
  "application/vnd.simtech-mindmapper": {
    source: "iana",
    extensions: [
      "twd",
      "twds"
    ]
  },
  "application/vnd.siren+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.smaf": {
    source: "iana",
    extensions: [
      "mmf"
    ]
  },
  "application/vnd.smart.notebook": {
    source: "iana"
  },
  "application/vnd.smart.teacher": {
    source: "iana",
    extensions: [
      "teacher"
    ]
  },
  "application/vnd.snesdev-page-table": {
    source: "iana"
  },
  "application/vnd.software602.filler.form+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "fo"
    ]
  },
  "application/vnd.software602.filler.form-xml-zip": {
    source: "iana"
  },
  "application/vnd.solent.sdkm+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "sdkm",
      "sdkd"
    ]
  },
  "application/vnd.spotfire.dxp": {
    source: "iana",
    extensions: [
      "dxp"
    ]
  },
  "application/vnd.spotfire.sfs": {
    source: "iana",
    extensions: [
      "sfs"
    ]
  },
  "application/vnd.sqlite3": {
    source: "iana"
  },
  "application/vnd.sss-cod": {
    source: "iana"
  },
  "application/vnd.sss-dtf": {
    source: "iana"
  },
  "application/vnd.sss-ntf": {
    source: "iana"
  },
  "application/vnd.stardivision.calc": {
    source: "apache",
    extensions: [
      "sdc"
    ]
  },
  "application/vnd.stardivision.draw": {
    source: "apache",
    extensions: [
      "sda"
    ]
  },
  "application/vnd.stardivision.impress": {
    source: "apache",
    extensions: [
      "sdd"
    ]
  },
  "application/vnd.stardivision.math": {
    source: "apache",
    extensions: [
      "smf"
    ]
  },
  "application/vnd.stardivision.writer": {
    source: "apache",
    extensions: [
      "sdw",
      "vor"
    ]
  },
  "application/vnd.stardivision.writer-global": {
    source: "apache",
    extensions: [
      "sgl"
    ]
  },
  "application/vnd.stepmania.package": {
    source: "iana",
    extensions: [
      "smzip"
    ]
  },
  "application/vnd.stepmania.stepchart": {
    source: "iana",
    extensions: [
      "sm"
    ]
  },
  "application/vnd.street-stream": {
    source: "iana"
  },
  "application/vnd.sun.wadl+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "wadl"
    ]
  },
  "application/vnd.sun.xml.calc": {
    source: "apache",
    extensions: [
      "sxc"
    ]
  },
  "application/vnd.sun.xml.calc.template": {
    source: "apache",
    extensions: [
      "stc"
    ]
  },
  "application/vnd.sun.xml.draw": {
    source: "apache",
    extensions: [
      "sxd"
    ]
  },
  "application/vnd.sun.xml.draw.template": {
    source: "apache",
    extensions: [
      "std"
    ]
  },
  "application/vnd.sun.xml.impress": {
    source: "apache",
    extensions: [
      "sxi"
    ]
  },
  "application/vnd.sun.xml.impress.template": {
    source: "apache",
    extensions: [
      "sti"
    ]
  },
  "application/vnd.sun.xml.math": {
    source: "apache",
    extensions: [
      "sxm"
    ]
  },
  "application/vnd.sun.xml.writer": {
    source: "apache",
    extensions: [
      "sxw"
    ]
  },
  "application/vnd.sun.xml.writer.global": {
    source: "apache",
    extensions: [
      "sxg"
    ]
  },
  "application/vnd.sun.xml.writer.template": {
    source: "apache",
    extensions: [
      "stw"
    ]
  },
  "application/vnd.sus-calendar": {
    source: "iana",
    extensions: [
      "sus",
      "susp"
    ]
  },
  "application/vnd.svd": {
    source: "iana",
    extensions: [
      "svd"
    ]
  },
  "application/vnd.swiftview-ics": {
    source: "iana"
  },
  "application/vnd.sycle+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.syft+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.symbian.install": {
    source: "apache",
    extensions: [
      "sis",
      "sisx"
    ]
  },
  "application/vnd.syncml+xml": {
    source: "iana",
    charset: "UTF-8",
    compressible: !0,
    extensions: [
      "xsm"
    ]
  },
  "application/vnd.syncml.dm+wbxml": {
    source: "iana",
    charset: "UTF-8",
    extensions: [
      "bdm"
    ]
  },
  "application/vnd.syncml.dm+xml": {
    source: "iana",
    charset: "UTF-8",
    compressible: !0,
    extensions: [
      "xdm"
    ]
  },
  "application/vnd.syncml.dm.notification": {
    source: "iana"
  },
  "application/vnd.syncml.dmddf+wbxml": {
    source: "iana"
  },
  "application/vnd.syncml.dmddf+xml": {
    source: "iana",
    charset: "UTF-8",
    compressible: !0,
    extensions: [
      "ddf"
    ]
  },
  "application/vnd.syncml.dmtnds+wbxml": {
    source: "iana"
  },
  "application/vnd.syncml.dmtnds+xml": {
    source: "iana",
    charset: "UTF-8",
    compressible: !0
  },
  "application/vnd.syncml.ds.notification": {
    source: "iana"
  },
  "application/vnd.tableschema+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.tao.intent-module-archive": {
    source: "iana",
    extensions: [
      "tao"
    ]
  },
  "application/vnd.tcpdump.pcap": {
    source: "iana",
    extensions: [
      "pcap",
      "cap",
      "dmp"
    ]
  },
  "application/vnd.think-cell.ppttc+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.tmd.mediaflex.api+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.tml": {
    source: "iana"
  },
  "application/vnd.tmobile-livetv": {
    source: "iana",
    extensions: [
      "tmo"
    ]
  },
  "application/vnd.tri.onesource": {
    source: "iana"
  },
  "application/vnd.trid.tpt": {
    source: "iana",
    extensions: [
      "tpt"
    ]
  },
  "application/vnd.triscape.mxs": {
    source: "iana",
    extensions: [
      "mxs"
    ]
  },
  "application/vnd.trueapp": {
    source: "iana",
    extensions: [
      "tra"
    ]
  },
  "application/vnd.truedoc": {
    source: "iana"
  },
  "application/vnd.ubisoft.webplayer": {
    source: "iana"
  },
  "application/vnd.ufdl": {
    source: "iana",
    extensions: [
      "ufd",
      "ufdl"
    ]
  },
  "application/vnd.uiq.theme": {
    source: "iana",
    extensions: [
      "utz"
    ]
  },
  "application/vnd.umajin": {
    source: "iana",
    extensions: [
      "umj"
    ]
  },
  "application/vnd.unity": {
    source: "iana",
    extensions: [
      "unityweb"
    ]
  },
  "application/vnd.uoml+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "uoml"
    ]
  },
  "application/vnd.uplanet.alert": {
    source: "iana"
  },
  "application/vnd.uplanet.alert-wbxml": {
    source: "iana"
  },
  "application/vnd.uplanet.bearer-choice": {
    source: "iana"
  },
  "application/vnd.uplanet.bearer-choice-wbxml": {
    source: "iana"
  },
  "application/vnd.uplanet.cacheop": {
    source: "iana"
  },
  "application/vnd.uplanet.cacheop-wbxml": {
    source: "iana"
  },
  "application/vnd.uplanet.channel": {
    source: "iana"
  },
  "application/vnd.uplanet.channel-wbxml": {
    source: "iana"
  },
  "application/vnd.uplanet.list": {
    source: "iana"
  },
  "application/vnd.uplanet.list-wbxml": {
    source: "iana"
  },
  "application/vnd.uplanet.listcmd": {
    source: "iana"
  },
  "application/vnd.uplanet.listcmd-wbxml": {
    source: "iana"
  },
  "application/vnd.uplanet.signal": {
    source: "iana"
  },
  "application/vnd.uri-map": {
    source: "iana"
  },
  "application/vnd.valve.source.material": {
    source: "iana"
  },
  "application/vnd.vcx": {
    source: "iana",
    extensions: [
      "vcx"
    ]
  },
  "application/vnd.vd-study": {
    source: "iana"
  },
  "application/vnd.vectorworks": {
    source: "iana"
  },
  "application/vnd.vel+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.verimatrix.vcas": {
    source: "iana"
  },
  "application/vnd.veritone.aion+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.veryant.thin": {
    source: "iana"
  },
  "application/vnd.ves.encrypted": {
    source: "iana"
  },
  "application/vnd.vidsoft.vidconference": {
    source: "iana"
  },
  "application/vnd.visio": {
    source: "iana",
    extensions: [
      "vsd",
      "vst",
      "vss",
      "vsw"
    ]
  },
  "application/vnd.visionary": {
    source: "iana",
    extensions: [
      "vis"
    ]
  },
  "application/vnd.vividence.scriptfile": {
    source: "iana"
  },
  "application/vnd.vsf": {
    source: "iana",
    extensions: [
      "vsf"
    ]
  },
  "application/vnd.wap.sic": {
    source: "iana"
  },
  "application/vnd.wap.slc": {
    source: "iana"
  },
  "application/vnd.wap.wbxml": {
    source: "iana",
    charset: "UTF-8",
    extensions: [
      "wbxml"
    ]
  },
  "application/vnd.wap.wmlc": {
    source: "iana",
    extensions: [
      "wmlc"
    ]
  },
  "application/vnd.wap.wmlscriptc": {
    source: "iana",
    extensions: [
      "wmlsc"
    ]
  },
  "application/vnd.webturbo": {
    source: "iana",
    extensions: [
      "wtb"
    ]
  },
  "application/vnd.wfa.dpp": {
    source: "iana"
  },
  "application/vnd.wfa.p2p": {
    source: "iana"
  },
  "application/vnd.wfa.wsc": {
    source: "iana"
  },
  "application/vnd.windows.devicepairing": {
    source: "iana"
  },
  "application/vnd.wmc": {
    source: "iana"
  },
  "application/vnd.wmf.bootstrap": {
    source: "iana"
  },
  "application/vnd.wolfram.mathematica": {
    source: "iana"
  },
  "application/vnd.wolfram.mathematica.package": {
    source: "iana"
  },
  "application/vnd.wolfram.player": {
    source: "iana",
    extensions: [
      "nbp"
    ]
  },
  "application/vnd.wordperfect": {
    source: "iana",
    extensions: [
      "wpd"
    ]
  },
  "application/vnd.wqd": {
    source: "iana",
    extensions: [
      "wqd"
    ]
  },
  "application/vnd.wrq-hp3000-labelled": {
    source: "iana"
  },
  "application/vnd.wt.stf": {
    source: "iana",
    extensions: [
      "stf"
    ]
  },
  "application/vnd.wv.csp+wbxml": {
    source: "iana"
  },
  "application/vnd.wv.csp+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.wv.ssp+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.xacml+json": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.xara": {
    source: "iana",
    extensions: [
      "xar"
    ]
  },
  "application/vnd.xfdl": {
    source: "iana",
    extensions: [
      "xfdl"
    ]
  },
  "application/vnd.xfdl.webform": {
    source: "iana"
  },
  "application/vnd.xmi+xml": {
    source: "iana",
    compressible: !0
  },
  "application/vnd.xmpie.cpkg": {
    source: "iana"
  },
  "application/vnd.xmpie.dpkg": {
    source: "iana"
  },
  "application/vnd.xmpie.plan": {
    source: "iana"
  },
  "application/vnd.xmpie.ppkg": {
    source: "iana"
  },
  "application/vnd.xmpie.xlim": {
    source: "iana"
  },
  "application/vnd.yamaha.hv-dic": {
    source: "iana",
    extensions: [
      "hvd"
    ]
  },
  "application/vnd.yamaha.hv-script": {
    source: "iana",
    extensions: [
      "hvs"
    ]
  },
  "application/vnd.yamaha.hv-voice": {
    source: "iana",
    extensions: [
      "hvp"
    ]
  },
  "application/vnd.yamaha.openscoreformat": {
    source: "iana",
    extensions: [
      "osf"
    ]
  },
  "application/vnd.yamaha.openscoreformat.osfpvg+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "osfpvg"
    ]
  },
  "application/vnd.yamaha.remote-setup": {
    source: "iana"
  },
  "application/vnd.yamaha.smaf-audio": {
    source: "iana",
    extensions: [
      "saf"
    ]
  },
  "application/vnd.yamaha.smaf-phrase": {
    source: "iana",
    extensions: [
      "spf"
    ]
  },
  "application/vnd.yamaha.through-ngn": {
    source: "iana"
  },
  "application/vnd.yamaha.tunnel-udpencap": {
    source: "iana"
  },
  "application/vnd.yaoweme": {
    source: "iana"
  },
  "application/vnd.yellowriver-custom-menu": {
    source: "iana",
    extensions: [
      "cmp"
    ]
  },
  "application/vnd.youtube.yt": {
    source: "iana"
  },
  "application/vnd.zul": {
    source: "iana",
    extensions: [
      "zir",
      "zirz"
    ]
  },
  "application/vnd.zzazz.deck+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "zaz"
    ]
  },
  "application/voicexml+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "vxml"
    ]
  },
  "application/voucher-cms+json": {
    source: "iana",
    compressible: !0
  },
  "application/vq-rtcpxr": {
    source: "iana"
  },
  "application/wasm": {
    source: "iana",
    compressible: !0,
    extensions: [
      "wasm"
    ]
  },
  "application/watcherinfo+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "wif"
    ]
  },
  "application/webpush-options+json": {
    source: "iana",
    compressible: !0
  },
  "application/whoispp-query": {
    source: "iana"
  },
  "application/whoispp-response": {
    source: "iana"
  },
  "application/widget": {
    source: "iana",
    extensions: [
      "wgt"
    ]
  },
  "application/winhlp": {
    source: "apache",
    extensions: [
      "hlp"
    ]
  },
  "application/wita": {
    source: "iana"
  },
  "application/wordperfect5.1": {
    source: "iana"
  },
  "application/wsdl+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "wsdl"
    ]
  },
  "application/wspolicy+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "wspolicy"
    ]
  },
  "application/x-7z-compressed": {
    source: "apache",
    compressible: !1,
    extensions: [
      "7z"
    ]
  },
  "application/x-abiword": {
    source: "apache",
    extensions: [
      "abw"
    ]
  },
  "application/x-ace-compressed": {
    source: "apache",
    extensions: [
      "ace"
    ]
  },
  "application/x-amf": {
    source: "apache"
  },
  "application/x-apple-diskimage": {
    source: "apache",
    extensions: [
      "dmg"
    ]
  },
  "application/x-arj": {
    compressible: !1,
    extensions: [
      "arj"
    ]
  },
  "application/x-authorware-bin": {
    source: "apache",
    extensions: [
      "aab",
      "x32",
      "u32",
      "vox"
    ]
  },
  "application/x-authorware-map": {
    source: "apache",
    extensions: [
      "aam"
    ]
  },
  "application/x-authorware-seg": {
    source: "apache",
    extensions: [
      "aas"
    ]
  },
  "application/x-bcpio": {
    source: "apache",
    extensions: [
      "bcpio"
    ]
  },
  "application/x-bdoc": {
    compressible: !1,
    extensions: [
      "bdoc"
    ]
  },
  "application/x-bittorrent": {
    source: "apache",
    extensions: [
      "torrent"
    ]
  },
  "application/x-blorb": {
    source: "apache",
    extensions: [
      "blb",
      "blorb"
    ]
  },
  "application/x-bzip": {
    source: "apache",
    compressible: !1,
    extensions: [
      "bz"
    ]
  },
  "application/x-bzip2": {
    source: "apache",
    compressible: !1,
    extensions: [
      "bz2",
      "boz"
    ]
  },
  "application/x-cbr": {
    source: "apache",
    extensions: [
      "cbr",
      "cba",
      "cbt",
      "cbz",
      "cb7"
    ]
  },
  "application/x-cdlink": {
    source: "apache",
    extensions: [
      "vcd"
    ]
  },
  "application/x-cfs-compressed": {
    source: "apache",
    extensions: [
      "cfs"
    ]
  },
  "application/x-chat": {
    source: "apache",
    extensions: [
      "chat"
    ]
  },
  "application/x-chess-pgn": {
    source: "apache",
    extensions: [
      "pgn"
    ]
  },
  "application/x-chrome-extension": {
    extensions: [
      "crx"
    ]
  },
  "application/x-cocoa": {
    source: "nginx",
    extensions: [
      "cco"
    ]
  },
  "application/x-compress": {
    source: "apache"
  },
  "application/x-conference": {
    source: "apache",
    extensions: [
      "nsc"
    ]
  },
  "application/x-cpio": {
    source: "apache",
    extensions: [
      "cpio"
    ]
  },
  "application/x-csh": {
    source: "apache",
    extensions: [
      "csh"
    ]
  },
  "application/x-deb": {
    compressible: !1
  },
  "application/x-debian-package": {
    source: "apache",
    extensions: [
      "deb",
      "udeb"
    ]
  },
  "application/x-dgc-compressed": {
    source: "apache",
    extensions: [
      "dgc"
    ]
  },
  "application/x-director": {
    source: "apache",
    extensions: [
      "dir",
      "dcr",
      "dxr",
      "cst",
      "cct",
      "cxt",
      "w3d",
      "fgd",
      "swa"
    ]
  },
  "application/x-doom": {
    source: "apache",
    extensions: [
      "wad"
    ]
  },
  "application/x-dtbncx+xml": {
    source: "apache",
    compressible: !0,
    extensions: [
      "ncx"
    ]
  },
  "application/x-dtbook+xml": {
    source: "apache",
    compressible: !0,
    extensions: [
      "dtb"
    ]
  },
  "application/x-dtbresource+xml": {
    source: "apache",
    compressible: !0,
    extensions: [
      "res"
    ]
  },
  "application/x-dvi": {
    source: "apache",
    compressible: !1,
    extensions: [
      "dvi"
    ]
  },
  "application/x-envoy": {
    source: "apache",
    extensions: [
      "evy"
    ]
  },
  "application/x-eva": {
    source: "apache",
    extensions: [
      "eva"
    ]
  },
  "application/x-font-bdf": {
    source: "apache",
    extensions: [
      "bdf"
    ]
  },
  "application/x-font-dos": {
    source: "apache"
  },
  "application/x-font-framemaker": {
    source: "apache"
  },
  "application/x-font-ghostscript": {
    source: "apache",
    extensions: [
      "gsf"
    ]
  },
  "application/x-font-libgrx": {
    source: "apache"
  },
  "application/x-font-linux-psf": {
    source: "apache",
    extensions: [
      "psf"
    ]
  },
  "application/x-font-pcf": {
    source: "apache",
    extensions: [
      "pcf"
    ]
  },
  "application/x-font-snf": {
    source: "apache",
    extensions: [
      "snf"
    ]
  },
  "application/x-font-speedo": {
    source: "apache"
  },
  "application/x-font-sunos-news": {
    source: "apache"
  },
  "application/x-font-type1": {
    source: "apache",
    extensions: [
      "pfa",
      "pfb",
      "pfm",
      "afm"
    ]
  },
  "application/x-font-vfont": {
    source: "apache"
  },
  "application/x-freearc": {
    source: "apache",
    extensions: [
      "arc"
    ]
  },
  "application/x-futuresplash": {
    source: "apache",
    extensions: [
      "spl"
    ]
  },
  "application/x-gca-compressed": {
    source: "apache",
    extensions: [
      "gca"
    ]
  },
  "application/x-glulx": {
    source: "apache",
    extensions: [
      "ulx"
    ]
  },
  "application/x-gnumeric": {
    source: "apache",
    extensions: [
      "gnumeric"
    ]
  },
  "application/x-gramps-xml": {
    source: "apache",
    extensions: [
      "gramps"
    ]
  },
  "application/x-gtar": {
    source: "apache",
    extensions: [
      "gtar"
    ]
  },
  "application/x-gzip": {
    source: "apache"
  },
  "application/x-hdf": {
    source: "apache",
    extensions: [
      "hdf"
    ]
  },
  "application/x-httpd-php": {
    compressible: !0,
    extensions: [
      "php"
    ]
  },
  "application/x-install-instructions": {
    source: "apache",
    extensions: [
      "install"
    ]
  },
  "application/x-iso9660-image": {
    source: "apache",
    extensions: [
      "iso"
    ]
  },
  "application/x-iwork-keynote-sffkey": {
    extensions: [
      "key"
    ]
  },
  "application/x-iwork-numbers-sffnumbers": {
    extensions: [
      "numbers"
    ]
  },
  "application/x-iwork-pages-sffpages": {
    extensions: [
      "pages"
    ]
  },
  "application/x-java-archive-diff": {
    source: "nginx",
    extensions: [
      "jardiff"
    ]
  },
  "application/x-java-jnlp-file": {
    source: "apache",
    compressible: !1,
    extensions: [
      "jnlp"
    ]
  },
  "application/x-javascript": {
    compressible: !0
  },
  "application/x-keepass2": {
    extensions: [
      "kdbx"
    ]
  },
  "application/x-latex": {
    source: "apache",
    compressible: !1,
    extensions: [
      "latex"
    ]
  },
  "application/x-lua-bytecode": {
    extensions: [
      "luac"
    ]
  },
  "application/x-lzh-compressed": {
    source: "apache",
    extensions: [
      "lzh",
      "lha"
    ]
  },
  "application/x-makeself": {
    source: "nginx",
    extensions: [
      "run"
    ]
  },
  "application/x-mie": {
    source: "apache",
    extensions: [
      "mie"
    ]
  },
  "application/x-mobipocket-ebook": {
    source: "apache",
    extensions: [
      "prc",
      "mobi"
    ]
  },
  "application/x-mpegurl": {
    compressible: !1
  },
  "application/x-ms-application": {
    source: "apache",
    extensions: [
      "application"
    ]
  },
  "application/x-ms-shortcut": {
    source: "apache",
    extensions: [
      "lnk"
    ]
  },
  "application/x-ms-wmd": {
    source: "apache",
    extensions: [
      "wmd"
    ]
  },
  "application/x-ms-wmz": {
    source: "apache",
    extensions: [
      "wmz"
    ]
  },
  "application/x-ms-xbap": {
    source: "apache",
    extensions: [
      "xbap"
    ]
  },
  "application/x-msaccess": {
    source: "apache",
    extensions: [
      "mdb"
    ]
  },
  "application/x-msbinder": {
    source: "apache",
    extensions: [
      "obd"
    ]
  },
  "application/x-mscardfile": {
    source: "apache",
    extensions: [
      "crd"
    ]
  },
  "application/x-msclip": {
    source: "apache",
    extensions: [
      "clp"
    ]
  },
  "application/x-msdos-program": {
    extensions: [
      "exe"
    ]
  },
  "application/x-msdownload": {
    source: "apache",
    extensions: [
      "exe",
      "dll",
      "com",
      "bat",
      "msi"
    ]
  },
  "application/x-msmediaview": {
    source: "apache",
    extensions: [
      "mvb",
      "m13",
      "m14"
    ]
  },
  "application/x-msmetafile": {
    source: "apache",
    extensions: [
      "wmf",
      "wmz",
      "emf",
      "emz"
    ]
  },
  "application/x-msmoney": {
    source: "apache",
    extensions: [
      "mny"
    ]
  },
  "application/x-mspublisher": {
    source: "apache",
    extensions: [
      "pub"
    ]
  },
  "application/x-msschedule": {
    source: "apache",
    extensions: [
      "scd"
    ]
  },
  "application/x-msterminal": {
    source: "apache",
    extensions: [
      "trm"
    ]
  },
  "application/x-mswrite": {
    source: "apache",
    extensions: [
      "wri"
    ]
  },
  "application/x-netcdf": {
    source: "apache",
    extensions: [
      "nc",
      "cdf"
    ]
  },
  "application/x-ns-proxy-autoconfig": {
    compressible: !0,
    extensions: [
      "pac"
    ]
  },
  "application/x-nzb": {
    source: "apache",
    extensions: [
      "nzb"
    ]
  },
  "application/x-perl": {
    source: "nginx",
    extensions: [
      "pl",
      "pm"
    ]
  },
  "application/x-pilot": {
    source: "nginx",
    extensions: [
      "prc",
      "pdb"
    ]
  },
  "application/x-pkcs12": {
    source: "apache",
    compressible: !1,
    extensions: [
      "p12",
      "pfx"
    ]
  },
  "application/x-pkcs7-certificates": {
    source: "apache",
    extensions: [
      "p7b",
      "spc"
    ]
  },
  "application/x-pkcs7-certreqresp": {
    source: "apache",
    extensions: [
      "p7r"
    ]
  },
  "application/x-pki-message": {
    source: "iana"
  },
  "application/x-rar-compressed": {
    source: "apache",
    compressible: !1,
    extensions: [
      "rar"
    ]
  },
  "application/x-redhat-package-manager": {
    source: "nginx",
    extensions: [
      "rpm"
    ]
  },
  "application/x-research-info-systems": {
    source: "apache",
    extensions: [
      "ris"
    ]
  },
  "application/x-sea": {
    source: "nginx",
    extensions: [
      "sea"
    ]
  },
  "application/x-sh": {
    source: "apache",
    compressible: !0,
    extensions: [
      "sh"
    ]
  },
  "application/x-shar": {
    source: "apache",
    extensions: [
      "shar"
    ]
  },
  "application/x-shockwave-flash": {
    source: "apache",
    compressible: !1,
    extensions: [
      "swf"
    ]
  },
  "application/x-silverlight-app": {
    source: "apache",
    extensions: [
      "xap"
    ]
  },
  "application/x-sql": {
    source: "apache",
    extensions: [
      "sql"
    ]
  },
  "application/x-stuffit": {
    source: "apache",
    compressible: !1,
    extensions: [
      "sit"
    ]
  },
  "application/x-stuffitx": {
    source: "apache",
    extensions: [
      "sitx"
    ]
  },
  "application/x-subrip": {
    source: "apache",
    extensions: [
      "srt"
    ]
  },
  "application/x-sv4cpio": {
    source: "apache",
    extensions: [
      "sv4cpio"
    ]
  },
  "application/x-sv4crc": {
    source: "apache",
    extensions: [
      "sv4crc"
    ]
  },
  "application/x-t3vm-image": {
    source: "apache",
    extensions: [
      "t3"
    ]
  },
  "application/x-tads": {
    source: "apache",
    extensions: [
      "gam"
    ]
  },
  "application/x-tar": {
    source: "apache",
    compressible: !0,
    extensions: [
      "tar"
    ]
  },
  "application/x-tcl": {
    source: "apache",
    extensions: [
      "tcl",
      "tk"
    ]
  },
  "application/x-tex": {
    source: "apache",
    extensions: [
      "tex"
    ]
  },
  "application/x-tex-tfm": {
    source: "apache",
    extensions: [
      "tfm"
    ]
  },
  "application/x-texinfo": {
    source: "apache",
    extensions: [
      "texinfo",
      "texi"
    ]
  },
  "application/x-tgif": {
    source: "apache",
    extensions: [
      "obj"
    ]
  },
  "application/x-ustar": {
    source: "apache",
    extensions: [
      "ustar"
    ]
  },
  "application/x-virtualbox-hdd": {
    compressible: !0,
    extensions: [
      "hdd"
    ]
  },
  "application/x-virtualbox-ova": {
    compressible: !0,
    extensions: [
      "ova"
    ]
  },
  "application/x-virtualbox-ovf": {
    compressible: !0,
    extensions: [
      "ovf"
    ]
  },
  "application/x-virtualbox-vbox": {
    compressible: !0,
    extensions: [
      "vbox"
    ]
  },
  "application/x-virtualbox-vbox-extpack": {
    compressible: !1,
    extensions: [
      "vbox-extpack"
    ]
  },
  "application/x-virtualbox-vdi": {
    compressible: !0,
    extensions: [
      "vdi"
    ]
  },
  "application/x-virtualbox-vhd": {
    compressible: !0,
    extensions: [
      "vhd"
    ]
  },
  "application/x-virtualbox-vmdk": {
    compressible: !0,
    extensions: [
      "vmdk"
    ]
  },
  "application/x-wais-source": {
    source: "apache",
    extensions: [
      "src"
    ]
  },
  "application/x-web-app-manifest+json": {
    compressible: !0,
    extensions: [
      "webapp"
    ]
  },
  "application/x-www-form-urlencoded": {
    source: "iana",
    compressible: !0
  },
  "application/x-x509-ca-cert": {
    source: "iana",
    extensions: [
      "der",
      "crt",
      "pem"
    ]
  },
  "application/x-x509-ca-ra-cert": {
    source: "iana"
  },
  "application/x-x509-next-ca-cert": {
    source: "iana"
  },
  "application/x-xfig": {
    source: "apache",
    extensions: [
      "fig"
    ]
  },
  "application/x-xliff+xml": {
    source: "apache",
    compressible: !0,
    extensions: [
      "xlf"
    ]
  },
  "application/x-xpinstall": {
    source: "apache",
    compressible: !1,
    extensions: [
      "xpi"
    ]
  },
  "application/x-xz": {
    source: "apache",
    extensions: [
      "xz"
    ]
  },
  "application/x-zmachine": {
    source: "apache",
    extensions: [
      "z1",
      "z2",
      "z3",
      "z4",
      "z5",
      "z6",
      "z7",
      "z8"
    ]
  },
  "application/x400-bp": {
    source: "iana"
  },
  "application/xacml+xml": {
    source: "iana",
    compressible: !0
  },
  "application/xaml+xml": {
    source: "apache",
    compressible: !0,
    extensions: [
      "xaml"
    ]
  },
  "application/xcap-att+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "xav"
    ]
  },
  "application/xcap-caps+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "xca"
    ]
  },
  "application/xcap-diff+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "xdf"
    ]
  },
  "application/xcap-el+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "xel"
    ]
  },
  "application/xcap-error+xml": {
    source: "iana",
    compressible: !0
  },
  "application/xcap-ns+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "xns"
    ]
  },
  "application/xcon-conference-info+xml": {
    source: "iana",
    compressible: !0
  },
  "application/xcon-conference-info-diff+xml": {
    source: "iana",
    compressible: !0
  },
  "application/xenc+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "xenc"
    ]
  },
  "application/xhtml+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "xhtml",
      "xht"
    ]
  },
  "application/xhtml-voice+xml": {
    source: "apache",
    compressible: !0
  },
  "application/xliff+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "xlf"
    ]
  },
  "application/xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "xml",
      "xsl",
      "xsd",
      "rng"
    ]
  },
  "application/xml-dtd": {
    source: "iana",
    compressible: !0,
    extensions: [
      "dtd"
    ]
  },
  "application/xml-external-parsed-entity": {
    source: "iana"
  },
  "application/xml-patch+xml": {
    source: "iana",
    compressible: !0
  },
  "application/xmpp+xml": {
    source: "iana",
    compressible: !0
  },
  "application/xop+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "xop"
    ]
  },
  "application/xproc+xml": {
    source: "apache",
    compressible: !0,
    extensions: [
      "xpl"
    ]
  },
  "application/xslt+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "xsl",
      "xslt"
    ]
  },
  "application/xspf+xml": {
    source: "apache",
    compressible: !0,
    extensions: [
      "xspf"
    ]
  },
  "application/xv+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "mxml",
      "xhvml",
      "xvml",
      "xvm"
    ]
  },
  "application/yang": {
    source: "iana",
    extensions: [
      "yang"
    ]
  },
  "application/yang-data+json": {
    source: "iana",
    compressible: !0
  },
  "application/yang-data+xml": {
    source: "iana",
    compressible: !0
  },
  "application/yang-patch+json": {
    source: "iana",
    compressible: !0
  },
  "application/yang-patch+xml": {
    source: "iana",
    compressible: !0
  },
  "application/yin+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "yin"
    ]
  },
  "application/zip": {
    source: "iana",
    compressible: !1,
    extensions: [
      "zip"
    ]
  },
  "application/zlib": {
    source: "iana"
  },
  "application/zstd": {
    source: "iana"
  },
  "audio/1d-interleaved-parityfec": {
    source: "iana"
  },
  "audio/32kadpcm": {
    source: "iana"
  },
  "audio/3gpp": {
    source: "iana",
    compressible: !1,
    extensions: [
      "3gpp"
    ]
  },
  "audio/3gpp2": {
    source: "iana"
  },
  "audio/aac": {
    source: "iana"
  },
  "audio/ac3": {
    source: "iana"
  },
  "audio/adpcm": {
    source: "apache",
    extensions: [
      "adp"
    ]
  },
  "audio/amr": {
    source: "iana",
    extensions: [
      "amr"
    ]
  },
  "audio/amr-wb": {
    source: "iana"
  },
  "audio/amr-wb+": {
    source: "iana"
  },
  "audio/aptx": {
    source: "iana"
  },
  "audio/asc": {
    source: "iana"
  },
  "audio/atrac-advanced-lossless": {
    source: "iana"
  },
  "audio/atrac-x": {
    source: "iana"
  },
  "audio/atrac3": {
    source: "iana"
  },
  "audio/basic": {
    source: "iana",
    compressible: !1,
    extensions: [
      "au",
      "snd"
    ]
  },
  "audio/bv16": {
    source: "iana"
  },
  "audio/bv32": {
    source: "iana"
  },
  "audio/clearmode": {
    source: "iana"
  },
  "audio/cn": {
    source: "iana"
  },
  "audio/dat12": {
    source: "iana"
  },
  "audio/dls": {
    source: "iana"
  },
  "audio/dsr-es201108": {
    source: "iana"
  },
  "audio/dsr-es202050": {
    source: "iana"
  },
  "audio/dsr-es202211": {
    source: "iana"
  },
  "audio/dsr-es202212": {
    source: "iana"
  },
  "audio/dv": {
    source: "iana"
  },
  "audio/dvi4": {
    source: "iana"
  },
  "audio/eac3": {
    source: "iana"
  },
  "audio/encaprtp": {
    source: "iana"
  },
  "audio/evrc": {
    source: "iana"
  },
  "audio/evrc-qcp": {
    source: "iana"
  },
  "audio/evrc0": {
    source: "iana"
  },
  "audio/evrc1": {
    source: "iana"
  },
  "audio/evrcb": {
    source: "iana"
  },
  "audio/evrcb0": {
    source: "iana"
  },
  "audio/evrcb1": {
    source: "iana"
  },
  "audio/evrcnw": {
    source: "iana"
  },
  "audio/evrcnw0": {
    source: "iana"
  },
  "audio/evrcnw1": {
    source: "iana"
  },
  "audio/evrcwb": {
    source: "iana"
  },
  "audio/evrcwb0": {
    source: "iana"
  },
  "audio/evrcwb1": {
    source: "iana"
  },
  "audio/evs": {
    source: "iana"
  },
  "audio/flexfec": {
    source: "iana"
  },
  "audio/fwdred": {
    source: "iana"
  },
  "audio/g711-0": {
    source: "iana"
  },
  "audio/g719": {
    source: "iana"
  },
  "audio/g722": {
    source: "iana"
  },
  "audio/g7221": {
    source: "iana"
  },
  "audio/g723": {
    source: "iana"
  },
  "audio/g726-16": {
    source: "iana"
  },
  "audio/g726-24": {
    source: "iana"
  },
  "audio/g726-32": {
    source: "iana"
  },
  "audio/g726-40": {
    source: "iana"
  },
  "audio/g728": {
    source: "iana"
  },
  "audio/g729": {
    source: "iana"
  },
  "audio/g7291": {
    source: "iana"
  },
  "audio/g729d": {
    source: "iana"
  },
  "audio/g729e": {
    source: "iana"
  },
  "audio/gsm": {
    source: "iana"
  },
  "audio/gsm-efr": {
    source: "iana"
  },
  "audio/gsm-hr-08": {
    source: "iana"
  },
  "audio/ilbc": {
    source: "iana"
  },
  "audio/ip-mr_v2.5": {
    source: "iana"
  },
  "audio/isac": {
    source: "apache"
  },
  "audio/l16": {
    source: "iana"
  },
  "audio/l20": {
    source: "iana"
  },
  "audio/l24": {
    source: "iana",
    compressible: !1
  },
  "audio/l8": {
    source: "iana"
  },
  "audio/lpc": {
    source: "iana"
  },
  "audio/melp": {
    source: "iana"
  },
  "audio/melp1200": {
    source: "iana"
  },
  "audio/melp2400": {
    source: "iana"
  },
  "audio/melp600": {
    source: "iana"
  },
  "audio/mhas": {
    source: "iana"
  },
  "audio/midi": {
    source: "apache",
    extensions: [
      "mid",
      "midi",
      "kar",
      "rmi"
    ]
  },
  "audio/mobile-xmf": {
    source: "iana",
    extensions: [
      "mxmf"
    ]
  },
  "audio/mp3": {
    compressible: !1,
    extensions: [
      "mp3"
    ]
  },
  "audio/mp4": {
    source: "iana",
    compressible: !1,
    extensions: [
      "m4a",
      "mp4a"
    ]
  },
  "audio/mp4a-latm": {
    source: "iana"
  },
  "audio/mpa": {
    source: "iana"
  },
  "audio/mpa-robust": {
    source: "iana"
  },
  "audio/mpeg": {
    source: "iana",
    compressible: !1,
    extensions: [
      "mpga",
      "mp2",
      "mp2a",
      "mp3",
      "m2a",
      "m3a"
    ]
  },
  "audio/mpeg4-generic": {
    source: "iana"
  },
  "audio/musepack": {
    source: "apache"
  },
  "audio/ogg": {
    source: "iana",
    compressible: !1,
    extensions: [
      "oga",
      "ogg",
      "spx",
      "opus"
    ]
  },
  "audio/opus": {
    source: "iana"
  },
  "audio/parityfec": {
    source: "iana"
  },
  "audio/pcma": {
    source: "iana"
  },
  "audio/pcma-wb": {
    source: "iana"
  },
  "audio/pcmu": {
    source: "iana"
  },
  "audio/pcmu-wb": {
    source: "iana"
  },
  "audio/prs.sid": {
    source: "iana"
  },
  "audio/qcelp": {
    source: "iana"
  },
  "audio/raptorfec": {
    source: "iana"
  },
  "audio/red": {
    source: "iana"
  },
  "audio/rtp-enc-aescm128": {
    source: "iana"
  },
  "audio/rtp-midi": {
    source: "iana"
  },
  "audio/rtploopback": {
    source: "iana"
  },
  "audio/rtx": {
    source: "iana"
  },
  "audio/s3m": {
    source: "apache",
    extensions: [
      "s3m"
    ]
  },
  "audio/scip": {
    source: "iana"
  },
  "audio/silk": {
    source: "apache",
    extensions: [
      "sil"
    ]
  },
  "audio/smv": {
    source: "iana"
  },
  "audio/smv-qcp": {
    source: "iana"
  },
  "audio/smv0": {
    source: "iana"
  },
  "audio/sofa": {
    source: "iana"
  },
  "audio/sp-midi": {
    source: "iana"
  },
  "audio/speex": {
    source: "iana"
  },
  "audio/t140c": {
    source: "iana"
  },
  "audio/t38": {
    source: "iana"
  },
  "audio/telephone-event": {
    source: "iana"
  },
  "audio/tetra_acelp": {
    source: "iana"
  },
  "audio/tetra_acelp_bb": {
    source: "iana"
  },
  "audio/tone": {
    source: "iana"
  },
  "audio/tsvcis": {
    source: "iana"
  },
  "audio/uemclip": {
    source: "iana"
  },
  "audio/ulpfec": {
    source: "iana"
  },
  "audio/usac": {
    source: "iana"
  },
  "audio/vdvi": {
    source: "iana"
  },
  "audio/vmr-wb": {
    source: "iana"
  },
  "audio/vnd.3gpp.iufp": {
    source: "iana"
  },
  "audio/vnd.4sb": {
    source: "iana"
  },
  "audio/vnd.audiokoz": {
    source: "iana"
  },
  "audio/vnd.celp": {
    source: "iana"
  },
  "audio/vnd.cisco.nse": {
    source: "iana"
  },
  "audio/vnd.cmles.radio-events": {
    source: "iana"
  },
  "audio/vnd.cns.anp1": {
    source: "iana"
  },
  "audio/vnd.cns.inf1": {
    source: "iana"
  },
  "audio/vnd.dece.audio": {
    source: "iana",
    extensions: [
      "uva",
      "uvva"
    ]
  },
  "audio/vnd.digital-winds": {
    source: "iana",
    extensions: [
      "eol"
    ]
  },
  "audio/vnd.dlna.adts": {
    source: "iana"
  },
  "audio/vnd.dolby.heaac.1": {
    source: "iana"
  },
  "audio/vnd.dolby.heaac.2": {
    source: "iana"
  },
  "audio/vnd.dolby.mlp": {
    source: "iana"
  },
  "audio/vnd.dolby.mps": {
    source: "iana"
  },
  "audio/vnd.dolby.pl2": {
    source: "iana"
  },
  "audio/vnd.dolby.pl2x": {
    source: "iana"
  },
  "audio/vnd.dolby.pl2z": {
    source: "iana"
  },
  "audio/vnd.dolby.pulse.1": {
    source: "iana"
  },
  "audio/vnd.dra": {
    source: "iana",
    extensions: [
      "dra"
    ]
  },
  "audio/vnd.dts": {
    source: "iana",
    extensions: [
      "dts"
    ]
  },
  "audio/vnd.dts.hd": {
    source: "iana",
    extensions: [
      "dtshd"
    ]
  },
  "audio/vnd.dts.uhd": {
    source: "iana"
  },
  "audio/vnd.dvb.file": {
    source: "iana"
  },
  "audio/vnd.everad.plj": {
    source: "iana"
  },
  "audio/vnd.hns.audio": {
    source: "iana"
  },
  "audio/vnd.lucent.voice": {
    source: "iana",
    extensions: [
      "lvp"
    ]
  },
  "audio/vnd.ms-playready.media.pya": {
    source: "iana",
    extensions: [
      "pya"
    ]
  },
  "audio/vnd.nokia.mobile-xmf": {
    source: "iana"
  },
  "audio/vnd.nortel.vbk": {
    source: "iana"
  },
  "audio/vnd.nuera.ecelp4800": {
    source: "iana",
    extensions: [
      "ecelp4800"
    ]
  },
  "audio/vnd.nuera.ecelp7470": {
    source: "iana",
    extensions: [
      "ecelp7470"
    ]
  },
  "audio/vnd.nuera.ecelp9600": {
    source: "iana",
    extensions: [
      "ecelp9600"
    ]
  },
  "audio/vnd.octel.sbc": {
    source: "iana"
  },
  "audio/vnd.presonus.multitrack": {
    source: "iana"
  },
  "audio/vnd.qcelp": {
    source: "iana"
  },
  "audio/vnd.rhetorex.32kadpcm": {
    source: "iana"
  },
  "audio/vnd.rip": {
    source: "iana",
    extensions: [
      "rip"
    ]
  },
  "audio/vnd.rn-realaudio": {
    compressible: !1
  },
  "audio/vnd.sealedmedia.softseal.mpeg": {
    source: "iana"
  },
  "audio/vnd.vmx.cvsd": {
    source: "iana"
  },
  "audio/vnd.wave": {
    compressible: !1
  },
  "audio/vorbis": {
    source: "iana",
    compressible: !1
  },
  "audio/vorbis-config": {
    source: "iana"
  },
  "audio/wav": {
    compressible: !1,
    extensions: [
      "wav"
    ]
  },
  "audio/wave": {
    compressible: !1,
    extensions: [
      "wav"
    ]
  },
  "audio/webm": {
    source: "apache",
    compressible: !1,
    extensions: [
      "weba"
    ]
  },
  "audio/x-aac": {
    source: "apache",
    compressible: !1,
    extensions: [
      "aac"
    ]
  },
  "audio/x-aiff": {
    source: "apache",
    extensions: [
      "aif",
      "aiff",
      "aifc"
    ]
  },
  "audio/x-caf": {
    source: "apache",
    compressible: !1,
    extensions: [
      "caf"
    ]
  },
  "audio/x-flac": {
    source: "apache",
    extensions: [
      "flac"
    ]
  },
  "audio/x-m4a": {
    source: "nginx",
    extensions: [
      "m4a"
    ]
  },
  "audio/x-matroska": {
    source: "apache",
    extensions: [
      "mka"
    ]
  },
  "audio/x-mpegurl": {
    source: "apache",
    extensions: [
      "m3u"
    ]
  },
  "audio/x-ms-wax": {
    source: "apache",
    extensions: [
      "wax"
    ]
  },
  "audio/x-ms-wma": {
    source: "apache",
    extensions: [
      "wma"
    ]
  },
  "audio/x-pn-realaudio": {
    source: "apache",
    extensions: [
      "ram",
      "ra"
    ]
  },
  "audio/x-pn-realaudio-plugin": {
    source: "apache",
    extensions: [
      "rmp"
    ]
  },
  "audio/x-realaudio": {
    source: "nginx",
    extensions: [
      "ra"
    ]
  },
  "audio/x-tta": {
    source: "apache"
  },
  "audio/x-wav": {
    source: "apache",
    extensions: [
      "wav"
    ]
  },
  "audio/xm": {
    source: "apache",
    extensions: [
      "xm"
    ]
  },
  "chemical/x-cdx": {
    source: "apache",
    extensions: [
      "cdx"
    ]
  },
  "chemical/x-cif": {
    source: "apache",
    extensions: [
      "cif"
    ]
  },
  "chemical/x-cmdf": {
    source: "apache",
    extensions: [
      "cmdf"
    ]
  },
  "chemical/x-cml": {
    source: "apache",
    extensions: [
      "cml"
    ]
  },
  "chemical/x-csml": {
    source: "apache",
    extensions: [
      "csml"
    ]
  },
  "chemical/x-pdb": {
    source: "apache"
  },
  "chemical/x-xyz": {
    source: "apache",
    extensions: [
      "xyz"
    ]
  },
  "font/collection": {
    source: "iana",
    extensions: [
      "ttc"
    ]
  },
  "font/otf": {
    source: "iana",
    compressible: !0,
    extensions: [
      "otf"
    ]
  },
  "font/sfnt": {
    source: "iana"
  },
  "font/ttf": {
    source: "iana",
    compressible: !0,
    extensions: [
      "ttf"
    ]
  },
  "font/woff": {
    source: "iana",
    extensions: [
      "woff"
    ]
  },
  "font/woff2": {
    source: "iana",
    extensions: [
      "woff2"
    ]
  },
  "image/aces": {
    source: "iana",
    extensions: [
      "exr"
    ]
  },
  "image/apng": {
    compressible: !1,
    extensions: [
      "apng"
    ]
  },
  "image/avci": {
    source: "iana",
    extensions: [
      "avci"
    ]
  },
  "image/avcs": {
    source: "iana",
    extensions: [
      "avcs"
    ]
  },
  "image/avif": {
    source: "iana",
    compressible: !1,
    extensions: [
      "avif"
    ]
  },
  "image/bmp": {
    source: "iana",
    compressible: !0,
    extensions: [
      "bmp"
    ]
  },
  "image/cgm": {
    source: "iana",
    extensions: [
      "cgm"
    ]
  },
  "image/dicom-rle": {
    source: "iana",
    extensions: [
      "drle"
    ]
  },
  "image/emf": {
    source: "iana",
    extensions: [
      "emf"
    ]
  },
  "image/fits": {
    source: "iana",
    extensions: [
      "fits"
    ]
  },
  "image/g3fax": {
    source: "iana",
    extensions: [
      "g3"
    ]
  },
  "image/gif": {
    source: "iana",
    compressible: !1,
    extensions: [
      "gif"
    ]
  },
  "image/heic": {
    source: "iana",
    extensions: [
      "heic"
    ]
  },
  "image/heic-sequence": {
    source: "iana",
    extensions: [
      "heics"
    ]
  },
  "image/heif": {
    source: "iana",
    extensions: [
      "heif"
    ]
  },
  "image/heif-sequence": {
    source: "iana",
    extensions: [
      "heifs"
    ]
  },
  "image/hej2k": {
    source: "iana",
    extensions: [
      "hej2"
    ]
  },
  "image/hsj2": {
    source: "iana",
    extensions: [
      "hsj2"
    ]
  },
  "image/ief": {
    source: "iana",
    extensions: [
      "ief"
    ]
  },
  "image/jls": {
    source: "iana",
    extensions: [
      "jls"
    ]
  },
  "image/jp2": {
    source: "iana",
    compressible: !1,
    extensions: [
      "jp2",
      "jpg2"
    ]
  },
  "image/jpeg": {
    source: "iana",
    compressible: !1,
    extensions: [
      "jpeg",
      "jpg",
      "jpe"
    ]
  },
  "image/jph": {
    source: "iana",
    extensions: [
      "jph"
    ]
  },
  "image/jphc": {
    source: "iana",
    extensions: [
      "jhc"
    ]
  },
  "image/jpm": {
    source: "iana",
    compressible: !1,
    extensions: [
      "jpm"
    ]
  },
  "image/jpx": {
    source: "iana",
    compressible: !1,
    extensions: [
      "jpx",
      "jpf"
    ]
  },
  "image/jxr": {
    source: "iana",
    extensions: [
      "jxr"
    ]
  },
  "image/jxra": {
    source: "iana",
    extensions: [
      "jxra"
    ]
  },
  "image/jxrs": {
    source: "iana",
    extensions: [
      "jxrs"
    ]
  },
  "image/jxs": {
    source: "iana",
    extensions: [
      "jxs"
    ]
  },
  "image/jxsc": {
    source: "iana",
    extensions: [
      "jxsc"
    ]
  },
  "image/jxsi": {
    source: "iana",
    extensions: [
      "jxsi"
    ]
  },
  "image/jxss": {
    source: "iana",
    extensions: [
      "jxss"
    ]
  },
  "image/ktx": {
    source: "iana",
    extensions: [
      "ktx"
    ]
  },
  "image/ktx2": {
    source: "iana",
    extensions: [
      "ktx2"
    ]
  },
  "image/naplps": {
    source: "iana"
  },
  "image/pjpeg": {
    compressible: !1
  },
  "image/png": {
    source: "iana",
    compressible: !1,
    extensions: [
      "png"
    ]
  },
  "image/prs.btif": {
    source: "iana",
    extensions: [
      "btif"
    ]
  },
  "image/prs.pti": {
    source: "iana",
    extensions: [
      "pti"
    ]
  },
  "image/pwg-raster": {
    source: "iana"
  },
  "image/sgi": {
    source: "apache",
    extensions: [
      "sgi"
    ]
  },
  "image/svg+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "svg",
      "svgz"
    ]
  },
  "image/t38": {
    source: "iana",
    extensions: [
      "t38"
    ]
  },
  "image/tiff": {
    source: "iana",
    compressible: !1,
    extensions: [
      "tif",
      "tiff"
    ]
  },
  "image/tiff-fx": {
    source: "iana",
    extensions: [
      "tfx"
    ]
  },
  "image/vnd.adobe.photoshop": {
    source: "iana",
    compressible: !0,
    extensions: [
      "psd"
    ]
  },
  "image/vnd.airzip.accelerator.azv": {
    source: "iana",
    extensions: [
      "azv"
    ]
  },
  "image/vnd.cns.inf2": {
    source: "iana"
  },
  "image/vnd.dece.graphic": {
    source: "iana",
    extensions: [
      "uvi",
      "uvvi",
      "uvg",
      "uvvg"
    ]
  },
  "image/vnd.djvu": {
    source: "iana",
    extensions: [
      "djvu",
      "djv"
    ]
  },
  "image/vnd.dvb.subtitle": {
    source: "iana",
    extensions: [
      "sub"
    ]
  },
  "image/vnd.dwg": {
    source: "iana",
    extensions: [
      "dwg"
    ]
  },
  "image/vnd.dxf": {
    source: "iana",
    extensions: [
      "dxf"
    ]
  },
  "image/vnd.fastbidsheet": {
    source: "iana",
    extensions: [
      "fbs"
    ]
  },
  "image/vnd.fpx": {
    source: "iana",
    extensions: [
      "fpx"
    ]
  },
  "image/vnd.fst": {
    source: "iana",
    extensions: [
      "fst"
    ]
  },
  "image/vnd.fujixerox.edmics-mmr": {
    source: "iana",
    extensions: [
      "mmr"
    ]
  },
  "image/vnd.fujixerox.edmics-rlc": {
    source: "iana",
    extensions: [
      "rlc"
    ]
  },
  "image/vnd.globalgraphics.pgb": {
    source: "iana"
  },
  "image/vnd.microsoft.icon": {
    source: "iana",
    compressible: !0,
    extensions: [
      "ico"
    ]
  },
  "image/vnd.mix": {
    source: "iana"
  },
  "image/vnd.mozilla.apng": {
    source: "iana"
  },
  "image/vnd.ms-dds": {
    compressible: !0,
    extensions: [
      "dds"
    ]
  },
  "image/vnd.ms-modi": {
    source: "iana",
    extensions: [
      "mdi"
    ]
  },
  "image/vnd.ms-photo": {
    source: "apache",
    extensions: [
      "wdp"
    ]
  },
  "image/vnd.net-fpx": {
    source: "iana",
    extensions: [
      "npx"
    ]
  },
  "image/vnd.pco.b16": {
    source: "iana",
    extensions: [
      "b16"
    ]
  },
  "image/vnd.radiance": {
    source: "iana"
  },
  "image/vnd.sealed.png": {
    source: "iana"
  },
  "image/vnd.sealedmedia.softseal.gif": {
    source: "iana"
  },
  "image/vnd.sealedmedia.softseal.jpg": {
    source: "iana"
  },
  "image/vnd.svf": {
    source: "iana"
  },
  "image/vnd.tencent.tap": {
    source: "iana",
    extensions: [
      "tap"
    ]
  },
  "image/vnd.valve.source.texture": {
    source: "iana",
    extensions: [
      "vtf"
    ]
  },
  "image/vnd.wap.wbmp": {
    source: "iana",
    extensions: [
      "wbmp"
    ]
  },
  "image/vnd.xiff": {
    source: "iana",
    extensions: [
      "xif"
    ]
  },
  "image/vnd.zbrush.pcx": {
    source: "iana",
    extensions: [
      "pcx"
    ]
  },
  "image/webp": {
    source: "apache",
    extensions: [
      "webp"
    ]
  },
  "image/wmf": {
    source: "iana",
    extensions: [
      "wmf"
    ]
  },
  "image/x-3ds": {
    source: "apache",
    extensions: [
      "3ds"
    ]
  },
  "image/x-cmu-raster": {
    source: "apache",
    extensions: [
      "ras"
    ]
  },
  "image/x-cmx": {
    source: "apache",
    extensions: [
      "cmx"
    ]
  },
  "image/x-freehand": {
    source: "apache",
    extensions: [
      "fh",
      "fhc",
      "fh4",
      "fh5",
      "fh7"
    ]
  },
  "image/x-icon": {
    source: "apache",
    compressible: !0,
    extensions: [
      "ico"
    ]
  },
  "image/x-jng": {
    source: "nginx",
    extensions: [
      "jng"
    ]
  },
  "image/x-mrsid-image": {
    source: "apache",
    extensions: [
      "sid"
    ]
  },
  "image/x-ms-bmp": {
    source: "nginx",
    compressible: !0,
    extensions: [
      "bmp"
    ]
  },
  "image/x-pcx": {
    source: "apache",
    extensions: [
      "pcx"
    ]
  },
  "image/x-pict": {
    source: "apache",
    extensions: [
      "pic",
      "pct"
    ]
  },
  "image/x-portable-anymap": {
    source: "apache",
    extensions: [
      "pnm"
    ]
  },
  "image/x-portable-bitmap": {
    source: "apache",
    extensions: [
      "pbm"
    ]
  },
  "image/x-portable-graymap": {
    source: "apache",
    extensions: [
      "pgm"
    ]
  },
  "image/x-portable-pixmap": {
    source: "apache",
    extensions: [
      "ppm"
    ]
  },
  "image/x-rgb": {
    source: "apache",
    extensions: [
      "rgb"
    ]
  },
  "image/x-tga": {
    source: "apache",
    extensions: [
      "tga"
    ]
  },
  "image/x-xbitmap": {
    source: "apache",
    extensions: [
      "xbm"
    ]
  },
  "image/x-xcf": {
    compressible: !1
  },
  "image/x-xpixmap": {
    source: "apache",
    extensions: [
      "xpm"
    ]
  },
  "image/x-xwindowdump": {
    source: "apache",
    extensions: [
      "xwd"
    ]
  },
  "message/cpim": {
    source: "iana"
  },
  "message/delivery-status": {
    source: "iana"
  },
  "message/disposition-notification": {
    source: "iana",
    extensions: [
      "disposition-notification"
    ]
  },
  "message/external-body": {
    source: "iana"
  },
  "message/feedback-report": {
    source: "iana"
  },
  "message/global": {
    source: "iana",
    extensions: [
      "u8msg"
    ]
  },
  "message/global-delivery-status": {
    source: "iana",
    extensions: [
      "u8dsn"
    ]
  },
  "message/global-disposition-notification": {
    source: "iana",
    extensions: [
      "u8mdn"
    ]
  },
  "message/global-headers": {
    source: "iana",
    extensions: [
      "u8hdr"
    ]
  },
  "message/http": {
    source: "iana",
    compressible: !1
  },
  "message/imdn+xml": {
    source: "iana",
    compressible: !0
  },
  "message/news": {
    source: "iana"
  },
  "message/partial": {
    source: "iana",
    compressible: !1
  },
  "message/rfc822": {
    source: "iana",
    compressible: !0,
    extensions: [
      "eml",
      "mime"
    ]
  },
  "message/s-http": {
    source: "iana"
  },
  "message/sip": {
    source: "iana"
  },
  "message/sipfrag": {
    source: "iana"
  },
  "message/tracking-status": {
    source: "iana"
  },
  "message/vnd.si.simp": {
    source: "iana"
  },
  "message/vnd.wfa.wsc": {
    source: "iana",
    extensions: [
      "wsc"
    ]
  },
  "model/3mf": {
    source: "iana",
    extensions: [
      "3mf"
    ]
  },
  "model/e57": {
    source: "iana"
  },
  "model/gltf+json": {
    source: "iana",
    compressible: !0,
    extensions: [
      "gltf"
    ]
  },
  "model/gltf-binary": {
    source: "iana",
    compressible: !0,
    extensions: [
      "glb"
    ]
  },
  "model/iges": {
    source: "iana",
    compressible: !1,
    extensions: [
      "igs",
      "iges"
    ]
  },
  "model/mesh": {
    source: "iana",
    compressible: !1,
    extensions: [
      "msh",
      "mesh",
      "silo"
    ]
  },
  "model/mtl": {
    source: "iana",
    extensions: [
      "mtl"
    ]
  },
  "model/obj": {
    source: "iana",
    extensions: [
      "obj"
    ]
  },
  "model/step": {
    source: "iana"
  },
  "model/step+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "stpx"
    ]
  },
  "model/step+zip": {
    source: "iana",
    compressible: !1,
    extensions: [
      "stpz"
    ]
  },
  "model/step-xml+zip": {
    source: "iana",
    compressible: !1,
    extensions: [
      "stpxz"
    ]
  },
  "model/stl": {
    source: "iana",
    extensions: [
      "stl"
    ]
  },
  "model/vnd.collada+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "dae"
    ]
  },
  "model/vnd.dwf": {
    source: "iana",
    extensions: [
      "dwf"
    ]
  },
  "model/vnd.flatland.3dml": {
    source: "iana"
  },
  "model/vnd.gdl": {
    source: "iana",
    extensions: [
      "gdl"
    ]
  },
  "model/vnd.gs-gdl": {
    source: "apache"
  },
  "model/vnd.gs.gdl": {
    source: "iana"
  },
  "model/vnd.gtw": {
    source: "iana",
    extensions: [
      "gtw"
    ]
  },
  "model/vnd.moml+xml": {
    source: "iana",
    compressible: !0
  },
  "model/vnd.mts": {
    source: "iana",
    extensions: [
      "mts"
    ]
  },
  "model/vnd.opengex": {
    source: "iana",
    extensions: [
      "ogex"
    ]
  },
  "model/vnd.parasolid.transmit.binary": {
    source: "iana",
    extensions: [
      "x_b"
    ]
  },
  "model/vnd.parasolid.transmit.text": {
    source: "iana",
    extensions: [
      "x_t"
    ]
  },
  "model/vnd.pytha.pyox": {
    source: "iana"
  },
  "model/vnd.rosette.annotated-data-model": {
    source: "iana"
  },
  "model/vnd.sap.vds": {
    source: "iana",
    extensions: [
      "vds"
    ]
  },
  "model/vnd.usdz+zip": {
    source: "iana",
    compressible: !1,
    extensions: [
      "usdz"
    ]
  },
  "model/vnd.valve.source.compiled-map": {
    source: "iana",
    extensions: [
      "bsp"
    ]
  },
  "model/vnd.vtu": {
    source: "iana",
    extensions: [
      "vtu"
    ]
  },
  "model/vrml": {
    source: "iana",
    compressible: !1,
    extensions: [
      "wrl",
      "vrml"
    ]
  },
  "model/x3d+binary": {
    source: "apache",
    compressible: !1,
    extensions: [
      "x3db",
      "x3dbz"
    ]
  },
  "model/x3d+fastinfoset": {
    source: "iana",
    extensions: [
      "x3db"
    ]
  },
  "model/x3d+vrml": {
    source: "apache",
    compressible: !1,
    extensions: [
      "x3dv",
      "x3dvz"
    ]
  },
  "model/x3d+xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "x3d",
      "x3dz"
    ]
  },
  "model/x3d-vrml": {
    source: "iana",
    extensions: [
      "x3dv"
    ]
  },
  "multipart/alternative": {
    source: "iana",
    compressible: !1
  },
  "multipart/appledouble": {
    source: "iana"
  },
  "multipart/byteranges": {
    source: "iana"
  },
  "multipart/digest": {
    source: "iana"
  },
  "multipart/encrypted": {
    source: "iana",
    compressible: !1
  },
  "multipart/form-data": {
    source: "iana",
    compressible: !1
  },
  "multipart/header-set": {
    source: "iana"
  },
  "multipart/mixed": {
    source: "iana"
  },
  "multipart/multilingual": {
    source: "iana"
  },
  "multipart/parallel": {
    source: "iana"
  },
  "multipart/related": {
    source: "iana",
    compressible: !1
  },
  "multipart/report": {
    source: "iana"
  },
  "multipart/signed": {
    source: "iana",
    compressible: !1
  },
  "multipart/vnd.bint.med-plus": {
    source: "iana"
  },
  "multipart/voice-message": {
    source: "iana"
  },
  "multipart/x-mixed-replace": {
    source: "iana"
  },
  "text/1d-interleaved-parityfec": {
    source: "iana"
  },
  "text/cache-manifest": {
    source: "iana",
    compressible: !0,
    extensions: [
      "appcache",
      "manifest"
    ]
  },
  "text/calendar": {
    source: "iana",
    extensions: [
      "ics",
      "ifb"
    ]
  },
  "text/calender": {
    compressible: !0
  },
  "text/cmd": {
    compressible: !0
  },
  "text/coffeescript": {
    extensions: [
      "coffee",
      "litcoffee"
    ]
  },
  "text/cql": {
    source: "iana"
  },
  "text/cql-expression": {
    source: "iana"
  },
  "text/cql-identifier": {
    source: "iana"
  },
  "text/css": {
    source: "iana",
    charset: "UTF-8",
    compressible: !0,
    extensions: [
      "css"
    ]
  },
  "text/csv": {
    source: "iana",
    compressible: !0,
    extensions: [
      "csv"
    ]
  },
  "text/csv-schema": {
    source: "iana"
  },
  "text/directory": {
    source: "iana"
  },
  "text/dns": {
    source: "iana"
  },
  "text/ecmascript": {
    source: "iana"
  },
  "text/encaprtp": {
    source: "iana"
  },
  "text/enriched": {
    source: "iana"
  },
  "text/fhirpath": {
    source: "iana"
  },
  "text/flexfec": {
    source: "iana"
  },
  "text/fwdred": {
    source: "iana"
  },
  "text/gff3": {
    source: "iana"
  },
  "text/grammar-ref-list": {
    source: "iana"
  },
  "text/html": {
    source: "iana",
    compressible: !0,
    extensions: [
      "html",
      "htm",
      "shtml"
    ]
  },
  "text/jade": {
    extensions: [
      "jade"
    ]
  },
  "text/javascript": {
    source: "iana",
    compressible: !0
  },
  "text/jcr-cnd": {
    source: "iana"
  },
  "text/jsx": {
    compressible: !0,
    extensions: [
      "jsx"
    ]
  },
  "text/less": {
    compressible: !0,
    extensions: [
      "less"
    ]
  },
  "text/markdown": {
    source: "iana",
    compressible: !0,
    extensions: [
      "markdown",
      "md"
    ]
  },
  "text/mathml": {
    source: "nginx",
    extensions: [
      "mml"
    ]
  },
  "text/mdx": {
    compressible: !0,
    extensions: [
      "mdx"
    ]
  },
  "text/mizar": {
    source: "iana"
  },
  "text/n3": {
    source: "iana",
    charset: "UTF-8",
    compressible: !0,
    extensions: [
      "n3"
    ]
  },
  "text/parameters": {
    source: "iana",
    charset: "UTF-8"
  },
  "text/parityfec": {
    source: "iana"
  },
  "text/plain": {
    source: "iana",
    compressible: !0,
    extensions: [
      "txt",
      "text",
      "conf",
      "def",
      "list",
      "log",
      "in",
      "ini"
    ]
  },
  "text/provenance-notation": {
    source: "iana",
    charset: "UTF-8"
  },
  "text/prs.fallenstein.rst": {
    source: "iana"
  },
  "text/prs.lines.tag": {
    source: "iana",
    extensions: [
      "dsc"
    ]
  },
  "text/prs.prop.logic": {
    source: "iana"
  },
  "text/raptorfec": {
    source: "iana"
  },
  "text/red": {
    source: "iana"
  },
  "text/rfc822-headers": {
    source: "iana"
  },
  "text/richtext": {
    source: "iana",
    compressible: !0,
    extensions: [
      "rtx"
    ]
  },
  "text/rtf": {
    source: "iana",
    compressible: !0,
    extensions: [
      "rtf"
    ]
  },
  "text/rtp-enc-aescm128": {
    source: "iana"
  },
  "text/rtploopback": {
    source: "iana"
  },
  "text/rtx": {
    source: "iana"
  },
  "text/sgml": {
    source: "iana",
    extensions: [
      "sgml",
      "sgm"
    ]
  },
  "text/shaclc": {
    source: "iana"
  },
  "text/shex": {
    source: "iana",
    extensions: [
      "shex"
    ]
  },
  "text/slim": {
    extensions: [
      "slim",
      "slm"
    ]
  },
  "text/spdx": {
    source: "iana",
    extensions: [
      "spdx"
    ]
  },
  "text/strings": {
    source: "iana"
  },
  "text/stylus": {
    extensions: [
      "stylus",
      "styl"
    ]
  },
  "text/t140": {
    source: "iana"
  },
  "text/tab-separated-values": {
    source: "iana",
    compressible: !0,
    extensions: [
      "tsv"
    ]
  },
  "text/troff": {
    source: "iana",
    extensions: [
      "t",
      "tr",
      "roff",
      "man",
      "me",
      "ms"
    ]
  },
  "text/turtle": {
    source: "iana",
    charset: "UTF-8",
    extensions: [
      "ttl"
    ]
  },
  "text/ulpfec": {
    source: "iana"
  },
  "text/uri-list": {
    source: "iana",
    compressible: !0,
    extensions: [
      "uri",
      "uris",
      "urls"
    ]
  },
  "text/vcard": {
    source: "iana",
    compressible: !0,
    extensions: [
      "vcard"
    ]
  },
  "text/vnd.a": {
    source: "iana"
  },
  "text/vnd.abc": {
    source: "iana"
  },
  "text/vnd.ascii-art": {
    source: "iana"
  },
  "text/vnd.curl": {
    source: "iana",
    extensions: [
      "curl"
    ]
  },
  "text/vnd.curl.dcurl": {
    source: "apache",
    extensions: [
      "dcurl"
    ]
  },
  "text/vnd.curl.mcurl": {
    source: "apache",
    extensions: [
      "mcurl"
    ]
  },
  "text/vnd.curl.scurl": {
    source: "apache",
    extensions: [
      "scurl"
    ]
  },
  "text/vnd.debian.copyright": {
    source: "iana",
    charset: "UTF-8"
  },
  "text/vnd.dmclientscript": {
    source: "iana"
  },
  "text/vnd.dvb.subtitle": {
    source: "iana",
    extensions: [
      "sub"
    ]
  },
  "text/vnd.esmertec.theme-descriptor": {
    source: "iana",
    charset: "UTF-8"
  },
  "text/vnd.familysearch.gedcom": {
    source: "iana",
    extensions: [
      "ged"
    ]
  },
  "text/vnd.ficlab.flt": {
    source: "iana"
  },
  "text/vnd.fly": {
    source: "iana",
    extensions: [
      "fly"
    ]
  },
  "text/vnd.fmi.flexstor": {
    source: "iana",
    extensions: [
      "flx"
    ]
  },
  "text/vnd.gml": {
    source: "iana"
  },
  "text/vnd.graphviz": {
    source: "iana",
    extensions: [
      "gv"
    ]
  },
  "text/vnd.hans": {
    source: "iana"
  },
  "text/vnd.hgl": {
    source: "iana"
  },
  "text/vnd.in3d.3dml": {
    source: "iana",
    extensions: [
      "3dml"
    ]
  },
  "text/vnd.in3d.spot": {
    source: "iana",
    extensions: [
      "spot"
    ]
  },
  "text/vnd.iptc.newsml": {
    source: "iana"
  },
  "text/vnd.iptc.nitf": {
    source: "iana"
  },
  "text/vnd.latex-z": {
    source: "iana"
  },
  "text/vnd.motorola.reflex": {
    source: "iana"
  },
  "text/vnd.ms-mediapackage": {
    source: "iana"
  },
  "text/vnd.net2phone.commcenter.command": {
    source: "iana"
  },
  "text/vnd.radisys.msml-basic-layout": {
    source: "iana"
  },
  "text/vnd.senx.warpscript": {
    source: "iana"
  },
  "text/vnd.si.uricatalogue": {
    source: "iana"
  },
  "text/vnd.sosi": {
    source: "iana"
  },
  "text/vnd.sun.j2me.app-descriptor": {
    source: "iana",
    charset: "UTF-8",
    extensions: [
      "jad"
    ]
  },
  "text/vnd.trolltech.linguist": {
    source: "iana",
    charset: "UTF-8"
  },
  "text/vnd.wap.si": {
    source: "iana"
  },
  "text/vnd.wap.sl": {
    source: "iana"
  },
  "text/vnd.wap.wml": {
    source: "iana",
    extensions: [
      "wml"
    ]
  },
  "text/vnd.wap.wmlscript": {
    source: "iana",
    extensions: [
      "wmls"
    ]
  },
  "text/vtt": {
    source: "iana",
    charset: "UTF-8",
    compressible: !0,
    extensions: [
      "vtt"
    ]
  },
  "text/x-asm": {
    source: "apache",
    extensions: [
      "s",
      "asm"
    ]
  },
  "text/x-c": {
    source: "apache",
    extensions: [
      "c",
      "cc",
      "cxx",
      "cpp",
      "h",
      "hh",
      "dic"
    ]
  },
  "text/x-component": {
    source: "nginx",
    extensions: [
      "htc"
    ]
  },
  "text/x-fortran": {
    source: "apache",
    extensions: [
      "f",
      "for",
      "f77",
      "f90"
    ]
  },
  "text/x-gwt-rpc": {
    compressible: !0
  },
  "text/x-handlebars-template": {
    extensions: [
      "hbs"
    ]
  },
  "text/x-java-source": {
    source: "apache",
    extensions: [
      "java"
    ]
  },
  "text/x-jquery-tmpl": {
    compressible: !0
  },
  "text/x-lua": {
    extensions: [
      "lua"
    ]
  },
  "text/x-markdown": {
    compressible: !0,
    extensions: [
      "mkd"
    ]
  },
  "text/x-nfo": {
    source: "apache",
    extensions: [
      "nfo"
    ]
  },
  "text/x-opml": {
    source: "apache",
    extensions: [
      "opml"
    ]
  },
  "text/x-org": {
    compressible: !0,
    extensions: [
      "org"
    ]
  },
  "text/x-pascal": {
    source: "apache",
    extensions: [
      "p",
      "pas"
    ]
  },
  "text/x-processing": {
    compressible: !0,
    extensions: [
      "pde"
    ]
  },
  "text/x-sass": {
    extensions: [
      "sass"
    ]
  },
  "text/x-scss": {
    extensions: [
      "scss"
    ]
  },
  "text/x-setext": {
    source: "apache",
    extensions: [
      "etx"
    ]
  },
  "text/x-sfv": {
    source: "apache",
    extensions: [
      "sfv"
    ]
  },
  "text/x-suse-ymp": {
    compressible: !0,
    extensions: [
      "ymp"
    ]
  },
  "text/x-uuencode": {
    source: "apache",
    extensions: [
      "uu"
    ]
  },
  "text/x-vcalendar": {
    source: "apache",
    extensions: [
      "vcs"
    ]
  },
  "text/x-vcard": {
    source: "apache",
    extensions: [
      "vcf"
    ]
  },
  "text/xml": {
    source: "iana",
    compressible: !0,
    extensions: [
      "xml"
    ]
  },
  "text/xml-external-parsed-entity": {
    source: "iana"
  },
  "text/yaml": {
    compressible: !0,
    extensions: [
      "yaml",
      "yml"
    ]
  },
  "video/1d-interleaved-parityfec": {
    source: "iana"
  },
  "video/3gpp": {
    source: "iana",
    extensions: [
      "3gp",
      "3gpp"
    ]
  },
  "video/3gpp-tt": {
    source: "iana"
  },
  "video/3gpp2": {
    source: "iana",
    extensions: [
      "3g2"
    ]
  },
  "video/av1": {
    source: "iana"
  },
  "video/bmpeg": {
    source: "iana"
  },
  "video/bt656": {
    source: "iana"
  },
  "video/celb": {
    source: "iana"
  },
  "video/dv": {
    source: "iana"
  },
  "video/encaprtp": {
    source: "iana"
  },
  "video/ffv1": {
    source: "iana"
  },
  "video/flexfec": {
    source: "iana"
  },
  "video/h261": {
    source: "iana",
    extensions: [
      "h261"
    ]
  },
  "video/h263": {
    source: "iana",
    extensions: [
      "h263"
    ]
  },
  "video/h263-1998": {
    source: "iana"
  },
  "video/h263-2000": {
    source: "iana"
  },
  "video/h264": {
    source: "iana",
    extensions: [
      "h264"
    ]
  },
  "video/h264-rcdo": {
    source: "iana"
  },
  "video/h264-svc": {
    source: "iana"
  },
  "video/h265": {
    source: "iana"
  },
  "video/iso.segment": {
    source: "iana",
    extensions: [
      "m4s"
    ]
  },
  "video/jpeg": {
    source: "iana",
    extensions: [
      "jpgv"
    ]
  },
  "video/jpeg2000": {
    source: "iana"
  },
  "video/jpm": {
    source: "apache",
    extensions: [
      "jpm",
      "jpgm"
    ]
  },
  "video/jxsv": {
    source: "iana"
  },
  "video/mj2": {
    source: "iana",
    extensions: [
      "mj2",
      "mjp2"
    ]
  },
  "video/mp1s": {
    source: "iana"
  },
  "video/mp2p": {
    source: "iana"
  },
  "video/mp2t": {
    source: "iana",
    extensions: [
      "ts"
    ]
  },
  "video/mp4": {
    source: "iana",
    compressible: !1,
    extensions: [
      "mp4",
      "mp4v",
      "mpg4"
    ]
  },
  "video/mp4v-es": {
    source: "iana"
  },
  "video/mpeg": {
    source: "iana",
    compressible: !1,
    extensions: [
      "mpeg",
      "mpg",
      "mpe",
      "m1v",
      "m2v"
    ]
  },
  "video/mpeg4-generic": {
    source: "iana"
  },
  "video/mpv": {
    source: "iana"
  },
  "video/nv": {
    source: "iana"
  },
  "video/ogg": {
    source: "iana",
    compressible: !1,
    extensions: [
      "ogv"
    ]
  },
  "video/parityfec": {
    source: "iana"
  },
  "video/pointer": {
    source: "iana"
  },
  "video/quicktime": {
    source: "iana",
    compressible: !1,
    extensions: [
      "qt",
      "mov"
    ]
  },
  "video/raptorfec": {
    source: "iana"
  },
  "video/raw": {
    source: "iana"
  },
  "video/rtp-enc-aescm128": {
    source: "iana"
  },
  "video/rtploopback": {
    source: "iana"
  },
  "video/rtx": {
    source: "iana"
  },
  "video/scip": {
    source: "iana"
  },
  "video/smpte291": {
    source: "iana"
  },
  "video/smpte292m": {
    source: "iana"
  },
  "video/ulpfec": {
    source: "iana"
  },
  "video/vc1": {
    source: "iana"
  },
  "video/vc2": {
    source: "iana"
  },
  "video/vnd.cctv": {
    source: "iana"
  },
  "video/vnd.dece.hd": {
    source: "iana",
    extensions: [
      "uvh",
      "uvvh"
    ]
  },
  "video/vnd.dece.mobile": {
    source: "iana",
    extensions: [
      "uvm",
      "uvvm"
    ]
  },
  "video/vnd.dece.mp4": {
    source: "iana"
  },
  "video/vnd.dece.pd": {
    source: "iana",
    extensions: [
      "uvp",
      "uvvp"
    ]
  },
  "video/vnd.dece.sd": {
    source: "iana",
    extensions: [
      "uvs",
      "uvvs"
    ]
  },
  "video/vnd.dece.video": {
    source: "iana",
    extensions: [
      "uvv",
      "uvvv"
    ]
  },
  "video/vnd.directv.mpeg": {
    source: "iana"
  },
  "video/vnd.directv.mpeg-tts": {
    source: "iana"
  },
  "video/vnd.dlna.mpeg-tts": {
    source: "iana"
  },
  "video/vnd.dvb.file": {
    source: "iana",
    extensions: [
      "dvb"
    ]
  },
  "video/vnd.fvt": {
    source: "iana",
    extensions: [
      "fvt"
    ]
  },
  "video/vnd.hns.video": {
    source: "iana"
  },
  "video/vnd.iptvforum.1dparityfec-1010": {
    source: "iana"
  },
  "video/vnd.iptvforum.1dparityfec-2005": {
    source: "iana"
  },
  "video/vnd.iptvforum.2dparityfec-1010": {
    source: "iana"
  },
  "video/vnd.iptvforum.2dparityfec-2005": {
    source: "iana"
  },
  "video/vnd.iptvforum.ttsavc": {
    source: "iana"
  },
  "video/vnd.iptvforum.ttsmpeg2": {
    source: "iana"
  },
  "video/vnd.motorola.video": {
    source: "iana"
  },
  "video/vnd.motorola.videop": {
    source: "iana"
  },
  "video/vnd.mpegurl": {
    source: "iana",
    extensions: [
      "mxu",
      "m4u"
    ]
  },
  "video/vnd.ms-playready.media.pyv": {
    source: "iana",
    extensions: [
      "pyv"
    ]
  },
  "video/vnd.nokia.interleaved-multimedia": {
    source: "iana"
  },
  "video/vnd.nokia.mp4vr": {
    source: "iana"
  },
  "video/vnd.nokia.videovoip": {
    source: "iana"
  },
  "video/vnd.objectvideo": {
    source: "iana"
  },
  "video/vnd.radgamettools.bink": {
    source: "iana"
  },
  "video/vnd.radgamettools.smacker": {
    source: "iana"
  },
  "video/vnd.sealed.mpeg1": {
    source: "iana"
  },
  "video/vnd.sealed.mpeg4": {
    source: "iana"
  },
  "video/vnd.sealed.swf": {
    source: "iana"
  },
  "video/vnd.sealedmedia.softseal.mov": {
    source: "iana"
  },
  "video/vnd.uvvu.mp4": {
    source: "iana",
    extensions: [
      "uvu",
      "uvvu"
    ]
  },
  "video/vnd.vivo": {
    source: "iana",
    extensions: [
      "viv"
    ]
  },
  "video/vnd.youtube.yt": {
    source: "iana"
  },
  "video/vp8": {
    source: "iana"
  },
  "video/vp9": {
    source: "iana"
  },
  "video/webm": {
    source: "apache",
    compressible: !1,
    extensions: [
      "webm"
    ]
  },
  "video/x-f4v": {
    source: "apache",
    extensions: [
      "f4v"
    ]
  },
  "video/x-fli": {
    source: "apache",
    extensions: [
      "fli"
    ]
  },
  "video/x-flv": {
    source: "apache",
    compressible: !1,
    extensions: [
      "flv"
    ]
  },
  "video/x-m4v": {
    source: "apache",
    extensions: [
      "m4v"
    ]
  },
  "video/x-matroska": {
    source: "apache",
    compressible: !1,
    extensions: [
      "mkv",
      "mk3d",
      "mks"
    ]
  },
  "video/x-mng": {
    source: "apache",
    extensions: [
      "mng"
    ]
  },
  "video/x-ms-asf": {
    source: "apache",
    extensions: [
      "asf",
      "asx"
    ]
  },
  "video/x-ms-vob": {
    source: "apache",
    extensions: [
      "vob"
    ]
  },
  "video/x-ms-wm": {
    source: "apache",
    extensions: [
      "wm"
    ]
  },
  "video/x-ms-wmv": {
    source: "apache",
    compressible: !1,
    extensions: [
      "wmv"
    ]
  },
  "video/x-ms-wmx": {
    source: "apache",
    extensions: [
      "wmx"
    ]
  },
  "video/x-ms-wvx": {
    source: "apache",
    extensions: [
      "wvx"
    ]
  },
  "video/x-msvideo": {
    source: "apache",
    extensions: [
      "avi"
    ]
  },
  "video/x-sgi-movie": {
    source: "apache",
    extensions: [
      "movie"
    ]
  },
  "video/x-smv": {
    source: "apache",
    extensions: [
      "smv"
    ]
  },
  "x-conference/x-cooltalk": {
    source: "apache",
    extensions: [
      "ice"
    ]
  },
  "x-shader/x-fragment": {
    compressible: !0
  },
  "x-shader/x-vertex": {
    compressible: !0
  }
};
/*!
 * mime-db
 * Copyright(c) 2014 Jonathan Ong
 * Copyright(c) 2015-2022 Douglas Christopher Wilson
 * MIT Licensed
 */
var Zc = Qc;
/*!
 * mime-types
 * Copyright(c) 2014 Jonathan Ong
 * Copyright(c) 2015 Douglas Christopher Wilson
 * MIT Licensed
 */
(function(e) {
  var n = Zc, t = y.extname, i = /^\s*([^;\s]*)(?:;|\s|$)/, a = /^text\//i;
  e.charset = o, e.charsets = { lookup: o }, e.contentType = s, e.extension = r, e.extensions = /* @__PURE__ */ Object.create(null), e.lookup = l, e.types = /* @__PURE__ */ Object.create(null), u(e.extensions, e.types);
  function o(p) {
    if (!p || typeof p != "string")
      return !1;
    var d = i.exec(p), m = d && n[d[1].toLowerCase()];
    return m && m.charset ? m.charset : d && a.test(d[1]) ? "UTF-8" : !1;
  }
  function s(p) {
    if (!p || typeof p != "string")
      return !1;
    var d = p.indexOf("/") === -1 ? e.lookup(p) : p;
    if (!d)
      return !1;
    if (d.indexOf("charset") === -1) {
      var m = e.charset(d);
      m && (d += "; charset=" + m.toLowerCase());
    }
    return d;
  }
  function r(p) {
    if (!p || typeof p != "string")
      return !1;
    var d = i.exec(p), m = d && e.extensions[d[1].toLowerCase()];
    return !m || !m.length ? !1 : m[0];
  }
  function l(p) {
    if (!p || typeof p != "string")
      return !1;
    var d = t("x." + p).toLowerCase().substr(1);
    return d && e.types[d] || !1;
  }
  function u(p, d) {
    var m = ["nginx", "apache", void 0, "iana"];
    Object.keys(n).forEach(function(g) {
      var _ = n[g], w = _.extensions;
      if (!(!w || !w.length)) {
        p[g] = w;
        for (var k = 0; k < w.length; k++) {
          var E = w[k];
          if (d[E]) {
            var C = m.indexOf(n[d[E]].source), R = m.indexOf(_.source);
            if (d[E] !== "application/octet-stream" && (C > R || C === R && d[E].substr(0, 12) === "application/"))
              continue;
          }
          d[E] = g;
        }
      }
    });
  }
})(qo);
var el = nl;
function nl(e) {
  var n = typeof setImmediate == "function" ? setImmediate : typeof process == "object" && typeof process.nextTick == "function" ? process.nextTick : null;
  n ? n(e) : setTimeout(e, 0);
}
var ja = el, Go = tl;
function tl(e) {
  var n = !1;
  return ja(function() {
    n = !0;
  }), function(i, a) {
    n ? e(i, a) : ja(function() {
      e(i, a);
    });
  };
}
var Jo = il;
function il(e) {
  Object.keys(e.jobs).forEach(al.bind(e)), e.jobs = {};
}
function al(e) {
  typeof this.jobs[e] == "function" && this.jobs[e]();
}
var Ca = Go, ol = Jo, Ko = sl;
function sl(e, n, t, i) {
  var a = t.keyedList ? t.keyedList[t.index] : t.index;
  t.jobs[a] = rl(n, a, e[a], function(o, s) {
    a in t.jobs && (delete t.jobs[a], o ? ol(t) : t.results[a] = s, i(o, t.results));
  });
}
function rl(e, n, t, i) {
  var a;
  return e.length == 2 ? a = e(t, Ca(i)) : a = e(t, n, Ca(i)), a;
}
var Xo = cl;
function cl(e, n) {
  var t = !Array.isArray(e), i = {
    index: 0,
    keyedList: t || n ? Object.keys(e) : null,
    jobs: {},
    results: t ? {} : [],
    size: t ? Object.keys(e).length : e.length
  };
  return n && i.keyedList.sort(t ? n : function(a, o) {
    return n(e[a], e[o]);
  }), i;
}
var ll = Jo, pl = Go, Yo = ul;
function ul(e) {
  Object.keys(this.jobs).length && (this.index = this.size, ll(this), pl(e)(null, this.results));
}
var dl = Ko, ml = Xo, fl = Yo, hl = vl;
function vl(e, n, t) {
  for (var i = ml(e); i.index < (i.keyedList || e).length; )
    dl(e, n, i, function(a, o) {
      if (a) {
        t(a, o);
        return;
      }
      if (Object.keys(i.jobs).length === 0) {
        t(null, i.results);
        return;
      }
    }), i.index++;
  return fl.bind(i, t);
}
var $t = { exports: {} }, Ta = Ko, xl = Xo, yl = Yo;
$t.exports = gl;
$t.exports.ascending = Qo;
$t.exports.descending = bl;
function gl(e, n, t, i) {
  var a = xl(e, t);
  return Ta(e, n, a, function o(s, r) {
    if (s) {
      i(s, r);
      return;
    }
    if (a.index++, a.index < (a.keyedList || e).length) {
      Ta(e, n, a, o);
      return;
    }
    i(null, a.results);
  }), yl.bind(a, i);
}
function Qo(e, n) {
  return e < n ? -1 : e > n ? 1 : 0;
}
function bl(e, n) {
  return -1 * Qo(e, n);
}
var Zo = $t.exports, wl = Zo, Sl = kl;
function kl(e, n, t) {
  return wl(e, n, null, t);
}
var _l = {
  parallel: hl,
  serial: Sl,
  serialOrdered: Zo
}, es = Object, El = Error, Pl = EvalError, jl = RangeError, Cl = ReferenceError, Tl = SyntaxError, Xi = TypeError, Dl = URIError, $l = Math.abs, Al = Math.floor, Ol = Math.max, Ll = Math.min, Il = Math.pow, Nl = Math.round, Fl = Number.isNaN || function(n) {
  return n !== n;
}, Rl = Fl, Ul = function(n) {
  return Rl(n) || n === 0 ? n : n < 0 ? -1 : 1;
}, Bl = Object.getOwnPropertyDescriptor, ut = Bl;
if (ut)
  try {
    ut([], "length");
  } catch {
    ut = null;
  }
var ns = ut, dt = Object.defineProperty || !1;
if (dt)
  try {
    dt({}, "a", { value: 1 });
  } catch {
    dt = !1;
  }
var Vl = dt, Qt, Da;
function ts() {
  return Da || (Da = 1, Qt = function() {
    if (typeof Symbol != "function" || typeof Object.getOwnPropertySymbols != "function")
      return !1;
    if (typeof Symbol.iterator == "symbol")
      return !0;
    var n = {}, t = Symbol("test"), i = Object(t);
    if (typeof t == "string" || Object.prototype.toString.call(t) !== "[object Symbol]" || Object.prototype.toString.call(i) !== "[object Symbol]")
      return !1;
    var a = 42;
    n[t] = a;
    for (var o in n)
      return !1;
    if (typeof Object.keys == "function" && Object.keys(n).length !== 0 || typeof Object.getOwnPropertyNames == "function" && Object.getOwnPropertyNames(n).length !== 0)
      return !1;
    var s = Object.getOwnPropertySymbols(n);
    if (s.length !== 1 || s[0] !== t || !Object.prototype.propertyIsEnumerable.call(n, t))
      return !1;
    if (typeof Object.getOwnPropertyDescriptor == "function") {
      var r = (
        /** @type {PropertyDescriptor} */
        Object.getOwnPropertyDescriptor(n, t)
      );
      if (r.value !== a || r.enumerable !== !0)
        return !1;
    }
    return !0;
  }), Qt;
}
var Zt, $a;
function zl() {
  if ($a) return Zt;
  $a = 1;
  var e = typeof Symbol < "u" && Symbol, n = ts();
  return Zt = function() {
    return typeof e != "function" || typeof Symbol != "function" || typeof e("foo") != "symbol" || typeof Symbol("bar") != "symbol" ? !1 : n();
  }, Zt;
}
var ei, Aa;
function is() {
  return Aa || (Aa = 1, ei = typeof Reflect < "u" && Reflect.getPrototypeOf || null), ei;
}
var ni, Oa;
function as() {
  if (Oa) return ni;
  Oa = 1;
  var e = es;
  return ni = e.getPrototypeOf || null, ni;
}
var Ml = "Function.prototype.bind called on incompatible ", Wl = Object.prototype.toString, Hl = Math.max, ql = "[object Function]", La = function(n, t) {
  for (var i = [], a = 0; a < n.length; a += 1)
    i[a] = n[a];
  for (var o = 0; o < t.length; o += 1)
    i[o + n.length] = t[o];
  return i;
}, Gl = function(n, t) {
  for (var i = [], a = t, o = 0; a < n.length; a += 1, o += 1)
    i[o] = n[a];
  return i;
}, Jl = function(e, n) {
  for (var t = "", i = 0; i < e.length; i += 1)
    t += e[i], i + 1 < e.length && (t += n);
  return t;
}, Kl = function(n) {
  var t = this;
  if (typeof t != "function" || Wl.apply(t) !== ql)
    throw new TypeError(Ml + t);
  for (var i = Gl(arguments, 1), a, o = function() {
    if (this instanceof a) {
      var p = t.apply(
        this,
        La(i, arguments)
      );
      return Object(p) === p ? p : this;
    }
    return t.apply(
      n,
      La(i, arguments)
    );
  }, s = Hl(0, t.length - i.length), r = [], l = 0; l < s; l++)
    r[l] = "$" + l;
  if (a = Function("binder", "return function (" + Jl(r, ",") + "){ return binder.apply(this,arguments); }")(o), t.prototype) {
    var u = function() {
    };
    u.prototype = t.prototype, a.prototype = new u(), u.prototype = null;
  }
  return a;
}, Xl = Kl, At = Function.prototype.bind || Xl, ti, Ia;
function Yi() {
  return Ia || (Ia = 1, ti = Function.prototype.call), ti;
}
var ii, Na;
function os() {
  return Na || (Na = 1, ii = Function.prototype.apply), ii;
}
var ai, Fa;
function Yl() {
  return Fa || (Fa = 1, ai = typeof Reflect < "u" && Reflect && Reflect.apply), ai;
}
var oi, Ra;
function Ql() {
  if (Ra) return oi;
  Ra = 1;
  var e = At, n = os(), t = Yi(), i = Yl();
  return oi = i || e.call(t, n), oi;
}
var si, Ua;
function Zl() {
  if (Ua) return si;
  Ua = 1;
  var e = At, n = Xi, t = Yi(), i = Ql();
  return si = function(o) {
    if (o.length < 1 || typeof o[0] != "function")
      throw new n("a function is required");
    return i(e, t, o);
  }, si;
}
var ri, Ba;
function ep() {
  if (Ba) return ri;
  Ba = 1;
  var e = Zl(), n = ns, t;
  try {
    t = /** @type {{ __proto__?: typeof Array.prototype }} */
    [].__proto__ === Array.prototype;
  } catch (s) {
    if (!s || typeof s != "object" || !("code" in s) || s.code !== "ERR_PROTO_ACCESS")
      throw s;
  }
  var i = !!t && n && n(
    Object.prototype,
    /** @type {keyof typeof Object.prototype} */
    "__proto__"
  ), a = Object, o = a.getPrototypeOf;
  return ri = i && typeof i.get == "function" ? e([i.get]) : typeof o == "function" ? (
    /** @type {import('./get')} */
    function(r) {
      return o(r == null ? r : a(r));
    }
  ) : !1, ri;
}
var ci, Va;
function np() {
  if (Va) return ci;
  Va = 1;
  var e = is(), n = as(), t = ep();
  return ci = e ? function(a) {
    return e(a);
  } : n ? function(a) {
    if (!a || typeof a != "object" && typeof a != "function")
      throw new TypeError("getProto: not an object");
    return n(a);
  } : t ? function(a) {
    return t(a);
  } : null, ci;
}
var tp = Function.prototype.call, ip = Object.prototype.hasOwnProperty, ap = At, Qi = ap.call(tp, ip), A, op = es, sp = El, rp = Pl, cp = jl, lp = Cl, vn = Tl, dn = Xi, pp = Dl, up = $l, dp = Al, mp = Ol, fp = Ll, hp = Il, vp = Nl, xp = Ul, ss = Function, li = function(e) {
  try {
    return ss('"use strict"; return (' + e + ").constructor;")();
  } catch {
  }
}, Nn = ns, yp = Vl, pi = function() {
  throw new dn();
}, gp = Nn ? function() {
  try {
    return arguments.callee, pi;
  } catch {
    try {
      return Nn(arguments, "callee").get;
    } catch {
      return pi;
    }
  }
}() : pi, sn = zl()(), te = np(), bp = as(), wp = is(), rs = os(), Hn = Yi(), cn = {}, Sp = typeof Uint8Array > "u" || !te ? A : te(Uint8Array), Xe = {
  __proto__: null,
  "%AggregateError%": typeof AggregateError > "u" ? A : AggregateError,
  "%Array%": Array,
  "%ArrayBuffer%": typeof ArrayBuffer > "u" ? A : ArrayBuffer,
  "%ArrayIteratorPrototype%": sn && te ? te([][Symbol.iterator]()) : A,
  "%AsyncFromSyncIteratorPrototype%": A,
  "%AsyncFunction%": cn,
  "%AsyncGenerator%": cn,
  "%AsyncGeneratorFunction%": cn,
  "%AsyncIteratorPrototype%": cn,
  "%Atomics%": typeof Atomics > "u" ? A : Atomics,
  "%BigInt%": typeof BigInt > "u" ? A : BigInt,
  "%BigInt64Array%": typeof BigInt64Array > "u" ? A : BigInt64Array,
  "%BigUint64Array%": typeof BigUint64Array > "u" ? A : BigUint64Array,
  "%Boolean%": Boolean,
  "%DataView%": typeof DataView > "u" ? A : DataView,
  "%Date%": Date,
  "%decodeURI%": decodeURI,
  "%decodeURIComponent%": decodeURIComponent,
  "%encodeURI%": encodeURI,
  "%encodeURIComponent%": encodeURIComponent,
  "%Error%": sp,
  "%eval%": eval,
  // eslint-disable-line no-eval
  "%EvalError%": rp,
  "%Float16Array%": typeof Float16Array > "u" ? A : Float16Array,
  "%Float32Array%": typeof Float32Array > "u" ? A : Float32Array,
  "%Float64Array%": typeof Float64Array > "u" ? A : Float64Array,
  "%FinalizationRegistry%": typeof FinalizationRegistry > "u" ? A : FinalizationRegistry,
  "%Function%": ss,
  "%GeneratorFunction%": cn,
  "%Int8Array%": typeof Int8Array > "u" ? A : Int8Array,
  "%Int16Array%": typeof Int16Array > "u" ? A : Int16Array,
  "%Int32Array%": typeof Int32Array > "u" ? A : Int32Array,
  "%isFinite%": isFinite,
  "%isNaN%": isNaN,
  "%IteratorPrototype%": sn && te ? te(te([][Symbol.iterator]())) : A,
  "%JSON%": typeof JSON == "object" ? JSON : A,
  "%Map%": typeof Map > "u" ? A : Map,
  "%MapIteratorPrototype%": typeof Map > "u" || !sn || !te ? A : te((/* @__PURE__ */ new Map())[Symbol.iterator]()),
  "%Math%": Math,
  "%Number%": Number,
  "%Object%": op,
  "%Object.getOwnPropertyDescriptor%": Nn,
  "%parseFloat%": parseFloat,
  "%parseInt%": parseInt,
  "%Promise%": typeof Promise > "u" ? A : Promise,
  "%Proxy%": typeof Proxy > "u" ? A : Proxy,
  "%RangeError%": cp,
  "%ReferenceError%": lp,
  "%Reflect%": typeof Reflect > "u" ? A : Reflect,
  "%RegExp%": RegExp,
  "%Set%": typeof Set > "u" ? A : Set,
  "%SetIteratorPrototype%": typeof Set > "u" || !sn || !te ? A : te((/* @__PURE__ */ new Set())[Symbol.iterator]()),
  "%SharedArrayBuffer%": typeof SharedArrayBuffer > "u" ? A : SharedArrayBuffer,
  "%String%": String,
  "%StringIteratorPrototype%": sn && te ? te(""[Symbol.iterator]()) : A,
  "%Symbol%": sn ? Symbol : A,
  "%SyntaxError%": vn,
  "%ThrowTypeError%": gp,
  "%TypedArray%": Sp,
  "%TypeError%": dn,
  "%Uint8Array%": typeof Uint8Array > "u" ? A : Uint8Array,
  "%Uint8ClampedArray%": typeof Uint8ClampedArray > "u" ? A : Uint8ClampedArray,
  "%Uint16Array%": typeof Uint16Array > "u" ? A : Uint16Array,
  "%Uint32Array%": typeof Uint32Array > "u" ? A : Uint32Array,
  "%URIError%": pp,
  "%WeakMap%": typeof WeakMap > "u" ? A : WeakMap,
  "%WeakRef%": typeof WeakRef > "u" ? A : WeakRef,
  "%WeakSet%": typeof WeakSet > "u" ? A : WeakSet,
  "%Function.prototype.call%": Hn,
  "%Function.prototype.apply%": rs,
  "%Object.defineProperty%": yp,
  "%Object.getPrototypeOf%": bp,
  "%Math.abs%": up,
  "%Math.floor%": dp,
  "%Math.max%": mp,
  "%Math.min%": fp,
  "%Math.pow%": hp,
  "%Math.round%": vp,
  "%Math.sign%": xp,
  "%Reflect.getPrototypeOf%": wp
};
if (te)
  try {
    null.error;
  } catch (e) {
    var kp = te(te(e));
    Xe["%Error.prototype%"] = kp;
  }
var _p = function e(n) {
  var t;
  if (n === "%AsyncFunction%")
    t = li("async function () {}");
  else if (n === "%GeneratorFunction%")
    t = li("function* () {}");
  else if (n === "%AsyncGeneratorFunction%")
    t = li("async function* () {}");
  else if (n === "%AsyncGenerator%") {
    var i = e("%AsyncGeneratorFunction%");
    i && (t = i.prototype);
  } else if (n === "%AsyncIteratorPrototype%") {
    var a = e("%AsyncGenerator%");
    a && te && (t = te(a.prototype));
  }
  return Xe[n] = t, t;
}, za = {
  __proto__: null,
  "%ArrayBufferPrototype%": ["ArrayBuffer", "prototype"],
  "%ArrayPrototype%": ["Array", "prototype"],
  "%ArrayProto_entries%": ["Array", "prototype", "entries"],
  "%ArrayProto_forEach%": ["Array", "prototype", "forEach"],
  "%ArrayProto_keys%": ["Array", "prototype", "keys"],
  "%ArrayProto_values%": ["Array", "prototype", "values"],
  "%AsyncFunctionPrototype%": ["AsyncFunction", "prototype"],
  "%AsyncGenerator%": ["AsyncGeneratorFunction", "prototype"],
  "%AsyncGeneratorPrototype%": ["AsyncGeneratorFunction", "prototype", "prototype"],
  "%BooleanPrototype%": ["Boolean", "prototype"],
  "%DataViewPrototype%": ["DataView", "prototype"],
  "%DatePrototype%": ["Date", "prototype"],
  "%ErrorPrototype%": ["Error", "prototype"],
  "%EvalErrorPrototype%": ["EvalError", "prototype"],
  "%Float32ArrayPrototype%": ["Float32Array", "prototype"],
  "%Float64ArrayPrototype%": ["Float64Array", "prototype"],
  "%FunctionPrototype%": ["Function", "prototype"],
  "%Generator%": ["GeneratorFunction", "prototype"],
  "%GeneratorPrototype%": ["GeneratorFunction", "prototype", "prototype"],
  "%Int8ArrayPrototype%": ["Int8Array", "prototype"],
  "%Int16ArrayPrototype%": ["Int16Array", "prototype"],
  "%Int32ArrayPrototype%": ["Int32Array", "prototype"],
  "%JSONParse%": ["JSON", "parse"],
  "%JSONStringify%": ["JSON", "stringify"],
  "%MapPrototype%": ["Map", "prototype"],
  "%NumberPrototype%": ["Number", "prototype"],
  "%ObjectPrototype%": ["Object", "prototype"],
  "%ObjProto_toString%": ["Object", "prototype", "toString"],
  "%ObjProto_valueOf%": ["Object", "prototype", "valueOf"],
  "%PromisePrototype%": ["Promise", "prototype"],
  "%PromiseProto_then%": ["Promise", "prototype", "then"],
  "%Promise_all%": ["Promise", "all"],
  "%Promise_reject%": ["Promise", "reject"],
  "%Promise_resolve%": ["Promise", "resolve"],
  "%RangeErrorPrototype%": ["RangeError", "prototype"],
  "%ReferenceErrorPrototype%": ["ReferenceError", "prototype"],
  "%RegExpPrototype%": ["RegExp", "prototype"],
  "%SetPrototype%": ["Set", "prototype"],
  "%SharedArrayBufferPrototype%": ["SharedArrayBuffer", "prototype"],
  "%StringPrototype%": ["String", "prototype"],
  "%SymbolPrototype%": ["Symbol", "prototype"],
  "%SyntaxErrorPrototype%": ["SyntaxError", "prototype"],
  "%TypedArrayPrototype%": ["TypedArray", "prototype"],
  "%TypeErrorPrototype%": ["TypeError", "prototype"],
  "%Uint8ArrayPrototype%": ["Uint8Array", "prototype"],
  "%Uint8ClampedArrayPrototype%": ["Uint8ClampedArray", "prototype"],
  "%Uint16ArrayPrototype%": ["Uint16Array", "prototype"],
  "%Uint32ArrayPrototype%": ["Uint32Array", "prototype"],
  "%URIErrorPrototype%": ["URIError", "prototype"],
  "%WeakMapPrototype%": ["WeakMap", "prototype"],
  "%WeakSetPrototype%": ["WeakSet", "prototype"]
}, qn = At, _t = Qi, Ep = qn.call(Hn, Array.prototype.concat), Pp = qn.call(rs, Array.prototype.splice), Ma = qn.call(Hn, String.prototype.replace), Et = qn.call(Hn, String.prototype.slice), jp = qn.call(Hn, RegExp.prototype.exec), Cp = /[^%.[\]]+|\[(?:(-?\d+(?:\.\d+)?)|(["'])((?:(?!\2)[^\\]|\\.)*?)\2)\]|(?=(?:\.|\[\])(?:\.|\[\]|%$))/g, Tp = /\\(\\)?/g, Dp = function(n) {
  var t = Et(n, 0, 1), i = Et(n, -1);
  if (t === "%" && i !== "%")
    throw new vn("invalid intrinsic syntax, expected closing `%`");
  if (i === "%" && t !== "%")
    throw new vn("invalid intrinsic syntax, expected opening `%`");
  var a = [];
  return Ma(n, Cp, function(o, s, r, l) {
    a[a.length] = r ? Ma(l, Tp, "$1") : s || o;
  }), a;
}, $p = function(n, t) {
  var i = n, a;
  if (_t(za, i) && (a = za[i], i = "%" + a[0] + "%"), _t(Xe, i)) {
    var o = Xe[i];
    if (o === cn && (o = _p(i)), typeof o > "u" && !t)
      throw new dn("intrinsic " + n + " exists, but is not available. Please file an issue!");
    return {
      alias: a,
      name: i,
      value: o
    };
  }
  throw new vn("intrinsic " + n + " does not exist!");
}, Ap = function(n, t) {
  if (typeof n != "string" || n.length === 0)
    throw new dn("intrinsic name must be a non-empty string");
  if (arguments.length > 1 && typeof t != "boolean")
    throw new dn('"allowMissing" argument must be a boolean');
  if (jp(/^%?[^%]*%?$/, n) === null)
    throw new vn("`%` may not be present anywhere but at the beginning and end of the intrinsic name");
  var i = Dp(n), a = i.length > 0 ? i[0] : "", o = $p("%" + a + "%", t), s = o.name, r = o.value, l = !1, u = o.alias;
  u && (a = u[0], Pp(i, Ep([0, 1], u)));
  for (var p = 1, d = !0; p < i.length; p += 1) {
    var m = i[p], h = Et(m, 0, 1), g = Et(m, -1);
    if ((h === '"' || h === "'" || h === "`" || g === '"' || g === "'" || g === "`") && h !== g)
      throw new vn("property names with quotes must have matching quotes");
    if ((m === "constructor" || !d) && (l = !0), a += "." + m, s = "%" + a + "%", _t(Xe, s))
      r = Xe[s];
    else if (r != null) {
      if (!(m in r)) {
        if (!t)
          throw new dn("base intrinsic for " + n + " exists, but the property is not available.");
        return;
      }
      if (Nn && p + 1 >= i.length) {
        var _ = Nn(r, m);
        d = !!_, d && "get" in _ && !("originalValue" in _.get) ? r = _.get : r = r[m];
      } else
        d = _t(r, m), r = r[m];
      d && !l && (Xe[s] = r);
    }
  }
  return r;
}, ui, Wa;
function Op() {
  if (Wa) return ui;
  Wa = 1;
  var e = ts();
  return ui = function() {
    return e() && !!Symbol.toStringTag;
  }, ui;
}
var Lp = Ap, Ha = Lp("%Object.defineProperty%", !0), Ip = Op()(), Np = Qi, Fp = Xi, Yn = Ip ? Symbol.toStringTag : null, Rp = function(n, t) {
  var i = arguments.length > 2 && !!arguments[2] && arguments[2].force, a = arguments.length > 2 && !!arguments[2] && arguments[2].nonConfigurable;
  if (typeof i < "u" && typeof i != "boolean" || typeof a < "u" && typeof a != "boolean")
    throw new Fp("if provided, the `overrideIfSet` and `nonConfigurable` options must be booleans");
  Yn && (i || !Np(n, Yn)) && (Ha ? Ha(n, Yn, {
    configurable: !a,
    enumerable: !1,
    value: t,
    writable: !1
  }) : n[Yn] = t);
}, Up = function(e, n) {
  return Object.keys(n).forEach(function(t) {
    e[t] = e[t] || n[t];
  }), e;
}, Zi = Yc, Bp = zn, di = y, Vp = Kr, zp = Xr, Mp = Yr.parse, Wp = x, Hp = Dt.Stream, qp = Qr, mi = qo, Gp = _l, Jp = Rp, ze = Qi, $i = Up;
function cs(e) {
  return String(e).replace(/\r/g, "%0D").replace(/\n/g, "%0A").replace(/"/g, "%22");
}
function L(e) {
  if (!(this instanceof L))
    return new L(e);
  this._overheadLength = 0, this._valueLength = 0, this._valuesToMeasure = [], Zi.call(this), e = e || {};
  for (var n in e)
    this[n] = e[n];
}
Bp.inherits(L, Zi);
L.LINE_BREAK = `\r
`;
L.DEFAULT_CONTENT_TYPE = "application/octet-stream";
L.prototype.append = function(e, n, t) {
  t = t || {}, typeof t == "string" && (t = { filename: t });
  var i = Zi.prototype.append.bind(this);
  if ((typeof n == "number" || n == null) && (n = String(n)), Array.isArray(n)) {
    this._error(new Error("Arrays are not supported."));
    return;
  }
  var a = this._multiPartHeader(e, n, t), o = this._multiPartFooter();
  i(a), i(n), i(o), this._trackLength(a, n, t);
};
L.prototype._trackLength = function(e, n, t) {
  var i = 0;
  t.knownLength != null ? i += Number(t.knownLength) : Buffer.isBuffer(n) ? i = n.length : typeof n == "string" && (i = Buffer.byteLength(n)), this._valueLength += i, this._overheadLength += Buffer.byteLength(e) + L.LINE_BREAK.length, !(!n || !n.path && !(n.readable && ze(n, "httpVersion")) && !(n instanceof Hp)) && (t.knownLength || this._valuesToMeasure.push(n));
};
L.prototype._lengthRetriever = function(e, n) {
  ze(e, "fd") ? e.end != null && e.end != 1 / 0 && e.start != null ? n(null, e.end + 1 - (e.start ? e.start : 0)) : Wp.stat(e.path, function(t, i) {
    if (t) {
      n(t);
      return;
    }
    var a = i.size - (e.start ? e.start : 0);
    n(null, a);
  }) : ze(e, "httpVersion") ? n(null, Number(e.headers["content-length"])) : ze(e, "httpModule") ? (e.on("response", function(t) {
    e.pause(), n(null, Number(t.headers["content-length"]));
  }), e.resume()) : n("Unknown stream");
};
L.prototype._multiPartHeader = function(e, n, t) {
  if (typeof t.header == "string")
    return t.header;
  var i = this._getContentDisposition(n, t), a = this._getContentType(n, t), o = "", s = {
    // add custom disposition as third element or keep it two elements if not
    "Content-Disposition": ["form-data", 'name="' + cs(e) + '"'].concat(i || []),
    // if no content type. allow it to be empty array
    "Content-Type": [].concat(a || [])
  };
  typeof t.header == "object" && $i(s, t.header);
  var r;
  for (var l in s)
    if (ze(s, l)) {
      if (r = s[l], r == null)
        continue;
      Array.isArray(r) || (r = [r]), r.length && (o += l + ": " + r.join("; ") + L.LINE_BREAK);
    }
  return "--" + this.getBoundary() + L.LINE_BREAK + o + L.LINE_BREAK;
};
L.prototype._getContentDisposition = function(e, n) {
  var t;
  if (typeof n.filepath == "string" ? t = di.normalize(n.filepath).replace(/\\/g, "/") : n.filename || e && (e.name || e.path) ? t = di.basename(n.filename || e && (e.name || e.path)) : e && e.readable && ze(e, "httpVersion") && (t = di.basename(e.client._httpMessage.path || "")), t)
    return 'filename="' + cs(t) + '"';
};
L.prototype._getContentType = function(e, n) {
  var t = n.contentType;
  return !t && e && e.name && (t = mi.lookup(e.name)), !t && e && e.path && (t = mi.lookup(e.path)), !t && e && e.readable && ze(e, "httpVersion") && (t = e.headers["content-type"]), !t && (n.filepath || n.filename) && (t = mi.lookup(n.filepath || n.filename)), !t && e && typeof e == "object" && (t = L.DEFAULT_CONTENT_TYPE), t;
};
L.prototype._multiPartFooter = function() {
  return (function(e) {
    var n = L.LINE_BREAK, t = this._streams.length === 0;
    t && (n += this._lastBoundary()), e(n);
  }).bind(this);
};
L.prototype._lastBoundary = function() {
  return "--" + this.getBoundary() + "--" + L.LINE_BREAK;
};
L.prototype.getHeaders = function(e) {
  var n, t = {
    "content-type": "multipart/form-data; boundary=" + this.getBoundary()
  };
  for (n in e)
    ze(e, n) && (t[n.toLowerCase()] = e[n]);
  return t;
};
L.prototype.setBoundary = function(e) {
  if (typeof e != "string")
    throw new TypeError("FormData boundary must be a string");
  this._boundary = e;
};
L.prototype.getBoundary = function() {
  return this._boundary || this._generateBoundary(), this._boundary;
};
L.prototype.getBuffer = function() {
  for (var e = new Buffer.alloc(0), n = this.getBoundary(), t = 0, i = this._streams.length; t < i; t++)
    typeof this._streams[t] != "function" && (Buffer.isBuffer(this._streams[t]) ? e = Buffer.concat([e, this._streams[t]]) : e = Buffer.concat([e, Buffer.from(this._streams[t])]), (typeof this._streams[t] != "string" || this._streams[t].substring(2, n.length + 2) !== n) && (e = Buffer.concat([e, Buffer.from(L.LINE_BREAK)])));
  return Buffer.concat([e, Buffer.from(this._lastBoundary())]);
};
L.prototype._generateBoundary = function() {
  this._boundary = "--------------------------" + qp.randomBytes(12).toString("hex");
};
L.prototype.getLengthSync = function() {
  var e = this._overheadLength + this._valueLength;
  return this._streams.length && (e += this._lastBoundary().length), this.hasKnownLength() || this._error(new Error("Cannot calculate proper length in synchronous way.")), e;
};
L.prototype.hasKnownLength = function() {
  var e = !0;
  return this._valuesToMeasure.length && (e = !1), e;
};
L.prototype.getLength = function(e) {
  var n = this._overheadLength + this._valueLength;
  if (this._streams.length && (n += this._lastBoundary().length), !this._valuesToMeasure.length) {
    process.nextTick(e.bind(this, null, n));
    return;
  }
  Gp.parallel(this._valuesToMeasure, this._lengthRetriever, function(t, i) {
    if (t) {
      e(t);
      return;
    }
    i.forEach(function(a) {
      n += a;
    }), e(null, n);
  });
};
L.prototype.submit = function(e, n) {
  var t, i, a = { method: "post" };
  return typeof e == "string" ? (e = Mp(e), i = $i({
    port: e.port,
    path: e.pathname,
    host: e.hostname,
    protocol: e.protocol
  }, a)) : (i = $i(e, a), i.port || (i.port = i.protocol === "https:" ? 443 : 80)), i.headers = this.getHeaders(e.headers), i.protocol === "https:" ? t = zp.request(i) : t = Vp.request(i), this.getLength((function(o, s) {
    if (o && o !== "Unknown stream") {
      this._error(o);
      return;
    }
    if (s && t.setHeader("Content-Length", s), this.pipe(t), n) {
      var r, l = function(u, p) {
        return t.removeListener("error", l), t.removeListener("response", r), n.call(this, u, p);
      };
      r = l.bind(this, null), t.on("error", l), t.on("response", r);
    }
  }).bind(this)), t;
};
L.prototype._error = function(e) {
  this.error || (this.error = e, this.pause(), this.emit("error", e));
};
L.prototype.toString = function() {
  return "[object FormData]";
};
Jp(L.prototype, "FormData");
var Kp = L;
const Xp = /* @__PURE__ */ Mo(Kp);
var ls = { exports: {} }, Gn = {}, pe = {};
pe.fromCallback = function(e) {
  return Object.defineProperty(function(...n) {
    if (typeof n[n.length - 1] == "function") e.apply(this, n);
    else
      return new Promise((t, i) => {
        n.push((a, o) => a != null ? i(a) : t(o)), e.apply(this, n);
      });
  }, "name", { value: e.name });
};
pe.fromPromise = function(e) {
  return Object.defineProperty(function(...n) {
    const t = n[n.length - 1];
    if (typeof t != "function") return e.apply(this, n);
    n.pop(), e.apply(this, n).then((i) => t(null, i), t);
  }, "name", { value: e.name });
};
var Ne = nc, Yp = process.cwd, mt = null, Qp = process.env.GRACEFUL_FS_PLATFORM || process.platform;
process.cwd = function() {
  return mt || (mt = Yp.call(process)), mt;
};
try {
  process.cwd();
} catch {
}
if (typeof process.chdir == "function") {
  var qa = process.chdir;
  process.chdir = function(e) {
    mt = null, qa.call(process, e);
  }, Object.setPrototypeOf && Object.setPrototypeOf(process.chdir, qa);
}
var Zp = eu;
function eu(e) {
  Ne.hasOwnProperty("O_SYMLINK") && process.version.match(/^v0\.6\.[0-2]|^v0\.5\./) && n(e), e.lutimes || t(e), e.chown = o(e.chown), e.fchown = o(e.fchown), e.lchown = o(e.lchown), e.chmod = i(e.chmod), e.fchmod = i(e.fchmod), e.lchmod = i(e.lchmod), e.chownSync = s(e.chownSync), e.fchownSync = s(e.fchownSync), e.lchownSync = s(e.lchownSync), e.chmodSync = a(e.chmodSync), e.fchmodSync = a(e.fchmodSync), e.lchmodSync = a(e.lchmodSync), e.stat = r(e.stat), e.fstat = r(e.fstat), e.lstat = r(e.lstat), e.statSync = l(e.statSync), e.fstatSync = l(e.fstatSync), e.lstatSync = l(e.lstatSync), e.chmod && !e.lchmod && (e.lchmod = function(p, d, m) {
    m && process.nextTick(m);
  }, e.lchmodSync = function() {
  }), e.chown && !e.lchown && (e.lchown = function(p, d, m, h) {
    h && process.nextTick(h);
  }, e.lchownSync = function() {
  }), Qp === "win32" && (e.rename = typeof e.rename != "function" ? e.rename : function(p) {
    function d(m, h, g) {
      var _ = Date.now(), w = 0;
      p(m, h, function k(E) {
        if (E && (E.code === "EACCES" || E.code === "EPERM" || E.code === "EBUSY") && Date.now() - _ < 6e4) {
          setTimeout(function() {
            e.stat(h, function(C, R) {
              C && C.code === "ENOENT" ? p(m, h, k) : g(E);
            });
          }, w), w < 100 && (w += 10);
          return;
        }
        g && g(E);
      });
    }
    return Object.setPrototypeOf && Object.setPrototypeOf(d, p), d;
  }(e.rename)), e.read = typeof e.read != "function" ? e.read : function(p) {
    function d(m, h, g, _, w, k) {
      var E;
      if (k && typeof k == "function") {
        var C = 0;
        E = function(R, W, ve) {
          if (R && R.code === "EAGAIN" && C < 10)
            return C++, p.call(e, m, h, g, _, w, E);
          k.apply(this, arguments);
        };
      }
      return p.call(e, m, h, g, _, w, E);
    }
    return Object.setPrototypeOf && Object.setPrototypeOf(d, p), d;
  }(e.read), e.readSync = typeof e.readSync != "function" ? e.readSync : /* @__PURE__ */ function(p) {
    return function(d, m, h, g, _) {
      for (var w = 0; ; )
        try {
          return p.call(e, d, m, h, g, _);
        } catch (k) {
          if (k.code === "EAGAIN" && w < 10) {
            w++;
            continue;
          }
          throw k;
        }
    };
  }(e.readSync);
  function n(p) {
    p.lchmod = function(d, m, h) {
      p.open(
        d,
        Ne.O_WRONLY | Ne.O_SYMLINK,
        m,
        function(g, _) {
          if (g) {
            h && h(g);
            return;
          }
          p.fchmod(_, m, function(w) {
            p.close(_, function(k) {
              h && h(w || k);
            });
          });
        }
      );
    }, p.lchmodSync = function(d, m) {
      var h = p.openSync(d, Ne.O_WRONLY | Ne.O_SYMLINK, m), g = !0, _;
      try {
        _ = p.fchmodSync(h, m), g = !1;
      } finally {
        if (g)
          try {
            p.closeSync(h);
          } catch {
          }
        else
          p.closeSync(h);
      }
      return _;
    };
  }
  function t(p) {
    Ne.hasOwnProperty("O_SYMLINK") && p.futimes ? (p.lutimes = function(d, m, h, g) {
      p.open(d, Ne.O_SYMLINK, function(_, w) {
        if (_) {
          g && g(_);
          return;
        }
        p.futimes(w, m, h, function(k) {
          p.close(w, function(E) {
            g && g(k || E);
          });
        });
      });
    }, p.lutimesSync = function(d, m, h) {
      var g = p.openSync(d, Ne.O_SYMLINK), _, w = !0;
      try {
        _ = p.futimesSync(g, m, h), w = !1;
      } finally {
        if (w)
          try {
            p.closeSync(g);
          } catch {
          }
        else
          p.closeSync(g);
      }
      return _;
    }) : p.futimes && (p.lutimes = function(d, m, h, g) {
      g && process.nextTick(g);
    }, p.lutimesSync = function() {
    });
  }
  function i(p) {
    return p && function(d, m, h) {
      return p.call(e, d, m, function(g) {
        u(g) && (g = null), h && h.apply(this, arguments);
      });
    };
  }
  function a(p) {
    return p && function(d, m) {
      try {
        return p.call(e, d, m);
      } catch (h) {
        if (!u(h)) throw h;
      }
    };
  }
  function o(p) {
    return p && function(d, m, h, g) {
      return p.call(e, d, m, h, function(_) {
        u(_) && (_ = null), g && g.apply(this, arguments);
      });
    };
  }
  function s(p) {
    return p && function(d, m, h) {
      try {
        return p.call(e, d, m, h);
      } catch (g) {
        if (!u(g)) throw g;
      }
    };
  }
  function r(p) {
    return p && function(d, m, h) {
      typeof m == "function" && (h = m, m = null);
      function g(_, w) {
        w && (w.uid < 0 && (w.uid += 4294967296), w.gid < 0 && (w.gid += 4294967296)), h && h.apply(this, arguments);
      }
      return m ? p.call(e, d, m, g) : p.call(e, d, g);
    };
  }
  function l(p) {
    return p && function(d, m) {
      var h = m ? p.call(e, d, m) : p.call(e, d);
      return h && (h.uid < 0 && (h.uid += 4294967296), h.gid < 0 && (h.gid += 4294967296)), h;
    };
  }
  function u(p) {
    if (!p || p.code === "ENOSYS")
      return !0;
    var d = !process.getuid || process.getuid() !== 0;
    return !!(d && (p.code === "EINVAL" || p.code === "EPERM"));
  }
}
var Ga = Dt.Stream, nu = tu;
function tu(e) {
  return {
    ReadStream: n,
    WriteStream: t
  };
  function n(i, a) {
    if (!(this instanceof n)) return new n(i, a);
    Ga.call(this);
    var o = this;
    this.path = i, this.fd = null, this.readable = !0, this.paused = !1, this.flags = "r", this.mode = 438, this.bufferSize = 64 * 1024, a = a || {};
    for (var s = Object.keys(a), r = 0, l = s.length; r < l; r++) {
      var u = s[r];
      this[u] = a[u];
    }
    if (this.encoding && this.setEncoding(this.encoding), this.start !== void 0) {
      if (typeof this.start != "number")
        throw TypeError("start must be a Number");
      if (this.end === void 0)
        this.end = 1 / 0;
      else if (typeof this.end != "number")
        throw TypeError("end must be a Number");
      if (this.start > this.end)
        throw new Error("start must be <= end");
      this.pos = this.start;
    }
    if (this.fd !== null) {
      process.nextTick(function() {
        o._read();
      });
      return;
    }
    e.open(this.path, this.flags, this.mode, function(p, d) {
      if (p) {
        o.emit("error", p), o.readable = !1;
        return;
      }
      o.fd = d, o.emit("open", d), o._read();
    });
  }
  function t(i, a) {
    if (!(this instanceof t)) return new t(i, a);
    Ga.call(this), this.path = i, this.fd = null, this.writable = !0, this.flags = "w", this.encoding = "binary", this.mode = 438, this.bytesWritten = 0, a = a || {};
    for (var o = Object.keys(a), s = 0, r = o.length; s < r; s++) {
      var l = o[s];
      this[l] = a[l];
    }
    if (this.start !== void 0) {
      if (typeof this.start != "number")
        throw TypeError("start must be a Number");
      if (this.start < 0)
        throw new Error("start must be >= zero");
      this.pos = this.start;
    }
    this.busy = !1, this._queue = [], this.fd === null && (this._open = e.open, this._queue.push([this._open, this.path, this.flags, this.mode, void 0]), this.flush());
  }
}
var iu = ou, au = Object.getPrototypeOf || function(e) {
  return e.__proto__;
};
function ou(e) {
  if (e === null || typeof e != "object")
    return e;
  if (e instanceof Object)
    var n = { __proto__: au(e) };
  else
    var n = /* @__PURE__ */ Object.create(null);
  return Object.getOwnPropertyNames(e).forEach(function(t) {
    Object.defineProperty(n, t, Object.getOwnPropertyDescriptor(e, t));
  }), n;
}
var G = x, su = Zp, ru = nu, cu = iu, Qn = zn, ae, Pt;
typeof Symbol == "function" && typeof Symbol.for == "function" ? (ae = Symbol.for("graceful-fs.queue"), Pt = Symbol.for("graceful-fs.previous")) : (ae = "___graceful-fs.queue", Pt = "___graceful-fs.previous");
function lu() {
}
function ps(e, n) {
  Object.defineProperty(e, ae, {
    get: function() {
      return n;
    }
  });
}
var Ye = lu;
Qn.debuglog ? Ye = Qn.debuglog("gfs4") : /\bgfs4\b/i.test(process.env.NODE_DEBUG || "") && (Ye = function() {
  var e = Qn.format.apply(Qn, arguments);
  e = "GFS4: " + e.split(/\n/).join(`
GFS4: `), console.error(e);
});
if (!G[ae]) {
  var pu = Di[ae] || [];
  ps(G, pu), G.close = function(e) {
    function n(t, i) {
      return e.call(G, t, function(a) {
        a || Ja(), typeof i == "function" && i.apply(this, arguments);
      });
    }
    return Object.defineProperty(n, Pt, {
      value: e
    }), n;
  }(G.close), G.closeSync = function(e) {
    function n(t) {
      e.apply(G, arguments), Ja();
    }
    return Object.defineProperty(n, Pt, {
      value: e
    }), n;
  }(G.closeSync), /\bgfs4\b/i.test(process.env.NODE_DEBUG || "") && process.on("exit", function() {
    Ye(G[ae]), Lo.equal(G[ae].length, 0);
  });
}
Di[ae] || ps(Di, G[ae]);
var re = ea(cu(G));
process.env.TEST_GRACEFUL_FS_GLOBAL_PATCH && !G.__patched && (re = ea(G), G.__patched = !0);
function ea(e) {
  su(e), e.gracefulify = ea, e.createReadStream = W, e.createWriteStream = ve;
  var n = e.readFile;
  e.readFile = t;
  function t(j, F, O) {
    return typeof F == "function" && (O = F, F = null), Y(j, F, O);
    function Y(J, I, T, z) {
      return n(J, I, function($) {
        $ && ($.code === "EMFILE" || $.code === "ENFILE") ? rn([Y, [J, I, T], $, z || Date.now(), Date.now()]) : typeof T == "function" && T.apply(this, arguments);
      });
    }
  }
  var i = e.writeFile;
  e.writeFile = a;
  function a(j, F, O, Y) {
    return typeof O == "function" && (Y = O, O = null), J(j, F, O, Y);
    function J(I, T, z, $, U) {
      return i(I, T, z, function(D) {
        D && (D.code === "EMFILE" || D.code === "ENFILE") ? rn([J, [I, T, z, $], D, U || Date.now(), Date.now()]) : typeof $ == "function" && $.apply(this, arguments);
      });
    }
  }
  var o = e.appendFile;
  o && (e.appendFile = s);
  function s(j, F, O, Y) {
    return typeof O == "function" && (Y = O, O = null), J(j, F, O, Y);
    function J(I, T, z, $, U) {
      return o(I, T, z, function(D) {
        D && (D.code === "EMFILE" || D.code === "ENFILE") ? rn([J, [I, T, z, $], D, U || Date.now(), Date.now()]) : typeof $ == "function" && $.apply(this, arguments);
      });
    }
  }
  var r = e.copyFile;
  r && (e.copyFile = l);
  function l(j, F, O, Y) {
    return typeof O == "function" && (Y = O, O = 0), J(j, F, O, Y);
    function J(I, T, z, $, U) {
      return r(I, T, z, function(D) {
        D && (D.code === "EMFILE" || D.code === "ENFILE") ? rn([J, [I, T, z, $], D, U || Date.now(), Date.now()]) : typeof $ == "function" && $.apply(this, arguments);
      });
    }
  }
  var u = e.readdir;
  e.readdir = d;
  var p = /^v[0-5]\./;
  function d(j, F, O) {
    typeof F == "function" && (O = F, F = null);
    var Y = p.test(process.version) ? function(T, z, $, U) {
      return u(T, J(
        T,
        z,
        $,
        U
      ));
    } : function(T, z, $, U) {
      return u(T, z, J(
        T,
        z,
        $,
        U
      ));
    };
    return Y(j, F, O);
    function J(I, T, z, $) {
      return function(U, D) {
        U && (U.code === "EMFILE" || U.code === "ENFILE") ? rn([
          Y,
          [I, T, z],
          U,
          $ || Date.now(),
          Date.now()
        ]) : (D && D.sort && D.sort(), typeof z == "function" && z.call(this, U, D));
      };
    }
  }
  if (process.version.substr(0, 4) === "v0.8") {
    var m = ru(e);
    k = m.ReadStream, C = m.WriteStream;
  }
  var h = e.ReadStream;
  h && (k.prototype = Object.create(h.prototype), k.prototype.open = E);
  var g = e.WriteStream;
  g && (C.prototype = Object.create(g.prototype), C.prototype.open = R), Object.defineProperty(e, "ReadStream", {
    get: function() {
      return k;
    },
    set: function(j) {
      k = j;
    },
    enumerable: !0,
    configurable: !0
  }), Object.defineProperty(e, "WriteStream", {
    get: function() {
      return C;
    },
    set: function(j) {
      C = j;
    },
    enumerable: !0,
    configurable: !0
  });
  var _ = k;
  Object.defineProperty(e, "FileReadStream", {
    get: function() {
      return _;
    },
    set: function(j) {
      _ = j;
    },
    enumerable: !0,
    configurable: !0
  });
  var w = C;
  Object.defineProperty(e, "FileWriteStream", {
    get: function() {
      return w;
    },
    set: function(j) {
      w = j;
    },
    enumerable: !0,
    configurable: !0
  });
  function k(j, F) {
    return this instanceof k ? (h.apply(this, arguments), this) : k.apply(Object.create(k.prototype), arguments);
  }
  function E() {
    var j = this;
    bn(j.path, j.flags, j.mode, function(F, O) {
      F ? (j.autoClose && j.destroy(), j.emit("error", F)) : (j.fd = O, j.emit("open", O), j.read());
    });
  }
  function C(j, F) {
    return this instanceof C ? (g.apply(this, arguments), this) : C.apply(Object.create(C.prototype), arguments);
  }
  function R() {
    var j = this;
    bn(j.path, j.flags, j.mode, function(F, O) {
      F ? (j.destroy(), j.emit("error", F)) : (j.fd = O, j.emit("open", O));
    });
  }
  function W(j, F) {
    return new e.ReadStream(j, F);
  }
  function ve(j, F) {
    return new e.WriteStream(j, F);
  }
  var Se = e.open;
  e.open = bn;
  function bn(j, F, O, Y) {
    return typeof O == "function" && (Y = O, O = null), J(j, F, O, Y);
    function J(I, T, z, $, U) {
      return Se(I, T, z, function(D, Le) {
        D && (D.code === "EMFILE" || D.code === "ENFILE") ? rn([J, [I, T, z, $], D, U || Date.now(), Date.now()]) : typeof $ == "function" && $.apply(this, arguments);
      });
    }
  }
  return e;
}
function rn(e) {
  Ye("ENQUEUE", e[0].name, e[1]), G[ae].push(e), na();
}
var Zn;
function Ja() {
  for (var e = Date.now(), n = 0; n < G[ae].length; ++n)
    G[ae][n].length > 2 && (G[ae][n][3] = e, G[ae][n][4] = e);
  na();
}
function na() {
  if (clearTimeout(Zn), Zn = void 0, G[ae].length !== 0) {
    var e = G[ae].shift(), n = e[0], t = e[1], i = e[2], a = e[3], o = e[4];
    if (a === void 0)
      Ye("RETRY", n.name, t), n.apply(null, t);
    else if (Date.now() - a >= 6e4) {
      Ye("TIMEOUT", n.name, t);
      var s = t.pop();
      typeof s == "function" && s.call(null, i);
    } else {
      var r = Date.now() - o, l = Math.max(o - a, 1), u = Math.min(l * 1.2, 100);
      r >= u ? (Ye("RETRY", n.name, t), n.apply(null, t.concat([a]))) : G[ae].push(e);
    }
    Zn === void 0 && (Zn = setTimeout(na, 0));
  }
}
(function(e) {
  const n = pe.fromCallback, t = re, i = [
    "access",
    "appendFile",
    "chmod",
    "chown",
    "close",
    "copyFile",
    "fchmod",
    "fchown",
    "fdatasync",
    "fstat",
    "fsync",
    "ftruncate",
    "futimes",
    "lchmod",
    "lchown",
    "link",
    "lstat",
    "mkdir",
    "mkdtemp",
    "open",
    "opendir",
    "readdir",
    "readFile",
    "readlink",
    "realpath",
    "rename",
    "rm",
    "rmdir",
    "stat",
    "symlink",
    "truncate",
    "unlink",
    "utimes",
    "writeFile"
  ].filter((a) => typeof t[a] == "function");
  Object.keys(t).forEach((a) => {
    a !== "promises" && (e[a] = t[a]);
  }), i.forEach((a) => {
    e[a] = n(t[a]);
  }), e.exists = function(a, o) {
    return typeof o == "function" ? t.exists(a, o) : new Promise((s) => t.exists(a, s));
  }, e.read = function(a, o, s, r, l, u) {
    return typeof u == "function" ? t.read(a, o, s, r, l, u) : new Promise((p, d) => {
      t.read(a, o, s, r, l, (m, h, g) => {
        if (m) return d(m);
        p({ bytesRead: h, buffer: g });
      });
    });
  }, e.write = function(a, o, ...s) {
    return typeof s[s.length - 1] == "function" ? t.write(a, o, ...s) : new Promise((r, l) => {
      t.write(a, o, ...s, (u, p, d) => {
        if (u) return l(u);
        r({ bytesWritten: p, buffer: d });
      });
    });
  }, typeof t.writev == "function" && (e.writev = function(a, o, ...s) {
    return typeof s[s.length - 1] == "function" ? t.writev(a, o, ...s) : new Promise((r, l) => {
      t.writev(a, o, ...s, (u, p, d) => {
        if (u) return l(u);
        r({ bytesWritten: p, buffers: d });
      });
    });
  }), typeof t.realpath.native == "function" && (e.realpath.native = n(t.realpath.native));
})(Gn);
var ta = {}, us = (e) => {
  const n = process.versions.node.split(".").map((t) => parseInt(t, 10));
  return e = e.split(".").map((t) => parseInt(t, 10)), n[0] > e[0] || n[0] === e[0] && (n[1] > e[1] || n[1] === e[1] && n[2] >= e[2]);
};
const mn = Gn, De = y, uu = us, ds = uu("10.12.0"), ms = (e) => {
  if (process.platform === "win32" && /[<>:"|?*]/.test(e.replace(De.parse(e).root, ""))) {
    const t = new Error(`Path contains invalid characters: ${e}`);
    throw t.code = "EINVAL", t;
  }
}, fs = (e) => {
  const n = { mode: 511 };
  return typeof e == "number" && (e = { mode: e }), { ...n, ...e };
}, hs = (e) => {
  const n = new Error(`operation not permitted, mkdir '${e}'`);
  return n.code = "EPERM", n.errno = -4048, n.path = e, n.syscall = "mkdir", n;
};
ta.makeDir = async (e, n) => {
  if (ms(e), n = fs(n), ds) {
    const i = De.resolve(e);
    return mn.mkdir(i, {
      mode: n.mode,
      recursive: !0
    });
  }
  const t = async (i) => {
    try {
      await mn.mkdir(i, n.mode);
    } catch (a) {
      if (a.code === "EPERM")
        throw a;
      if (a.code === "ENOENT") {
        if (De.dirname(i) === i)
          throw hs(i);
        if (a.message.includes("null bytes"))
          throw a;
        return await t(De.dirname(i)), t(i);
      }
      try {
        if (!(await mn.stat(i)).isDirectory())
          throw new Error("The path is not a directory");
      } catch {
        throw a;
      }
    }
  };
  return t(De.resolve(e));
};
ta.makeDirSync = (e, n) => {
  if (ms(e), n = fs(n), ds) {
    const i = De.resolve(e);
    return mn.mkdirSync(i, {
      mode: n.mode,
      recursive: !0
    });
  }
  const t = (i) => {
    try {
      mn.mkdirSync(i, n.mode);
    } catch (a) {
      if (a.code === "EPERM")
        throw a;
      if (a.code === "ENOENT") {
        if (De.dirname(i) === i)
          throw hs(i);
        if (a.message.includes("null bytes"))
          throw a;
        return t(De.dirname(i)), t(i);
      }
      try {
        if (!mn.statSync(i).isDirectory())
          throw new Error("The path is not a directory");
      } catch {
        throw a;
      }
    }
  };
  return t(De.resolve(e));
};
const du = pe.fromPromise, { makeDir: mu, makeDirSync: fi } = ta, hi = du(mu);
var je = {
  mkdirs: hi,
  mkdirsSync: fi,
  // alias
  mkdirp: hi,
  mkdirpSync: fi,
  ensureDir: hi,
  ensureDirSync: fi
};
const fn = re;
function fu(e, n, t, i) {
  fn.open(e, "r+", (a, o) => {
    if (a) return i(a);
    fn.futimes(o, n, t, (s) => {
      fn.close(o, (r) => {
        i && i(s || r);
      });
    });
  });
}
function hu(e, n, t) {
  const i = fn.openSync(e, "r+");
  return fn.futimesSync(i, n, t), fn.closeSync(i);
}
var vs = {
  utimesMillis: fu,
  utimesMillisSync: hu
};
const xn = Gn, fe = y, vu = zn, xu = us, Ot = xu("10.5.0"), Ka = (e) => Ot ? xn.stat(e, { bigint: !0 }) : xn.stat(e), Ai = (e) => Ot ? xn.statSync(e, { bigint: !0 }) : xn.statSync(e);
function yu(e, n) {
  return Promise.all([
    Ka(e),
    Ka(n).catch((t) => {
      if (t.code === "ENOENT") return null;
      throw t;
    })
  ]).then(([t, i]) => ({ srcStat: t, destStat: i }));
}
function gu(e, n) {
  let t;
  const i = Ai(e);
  try {
    t = Ai(n);
  } catch (a) {
    if (a.code === "ENOENT") return { srcStat: i, destStat: null };
    throw a;
  }
  return { srcStat: i, destStat: t };
}
function bu(e, n, t, i) {
  vu.callbackify(yu)(e, n, (a, o) => {
    if (a) return i(a);
    const { srcStat: s, destStat: r } = o;
    return r && Lt(s, r) ? i(new Error("Source and destination must not be the same.")) : s.isDirectory() && ia(e, n) ? i(new Error(It(e, n, t))) : i(null, { srcStat: s, destStat: r });
  });
}
function wu(e, n, t) {
  const { srcStat: i, destStat: a } = gu(e, n);
  if (a && Lt(i, a))
    throw new Error("Source and destination must not be the same.");
  if (i.isDirectory() && ia(e, n))
    throw new Error(It(e, n, t));
  return { srcStat: i, destStat: a };
}
function xs(e, n, t, i, a) {
  const o = fe.resolve(fe.dirname(e)), s = fe.resolve(fe.dirname(t));
  if (s === o || s === fe.parse(s).root) return a();
  const r = (l, u) => l ? l.code === "ENOENT" ? a() : a(l) : Lt(n, u) ? a(new Error(It(e, t, i))) : xs(e, n, s, i, a);
  Ot ? xn.stat(s, { bigint: !0 }, r) : xn.stat(s, r);
}
function ys(e, n, t, i) {
  const a = fe.resolve(fe.dirname(e)), o = fe.resolve(fe.dirname(t));
  if (o === a || o === fe.parse(o).root) return;
  let s;
  try {
    s = Ai(o);
  } catch (r) {
    if (r.code === "ENOENT") return;
    throw r;
  }
  if (Lt(n, s))
    throw new Error(It(e, t, i));
  return ys(e, n, o, i);
}
function Lt(e, n) {
  return !!(n.ino && n.dev && n.ino === e.ino && n.dev === e.dev && (Ot || n.ino < Number.MAX_SAFE_INTEGER || n.size === e.size && n.mode === e.mode && n.nlink === e.nlink && n.atimeMs === e.atimeMs && n.mtimeMs === e.mtimeMs && n.ctimeMs === e.ctimeMs && n.birthtimeMs === e.birthtimeMs));
}
function ia(e, n) {
  const t = fe.resolve(e).split(fe.sep).filter((a) => a), i = fe.resolve(n).split(fe.sep).filter((a) => a);
  return t.reduce((a, o, s) => a && i[s] === o, !0);
}
function It(e, n, t) {
  return `Cannot ${t} '${e}' to a subdirectory of itself, '${n}'.`;
}
var Nt = {
  checkPaths: bu,
  checkPathsSync: wu,
  checkParentPaths: xs,
  checkParentPathsSync: ys,
  isSrcSubdir: ia
};
const oe = re, Fn = y, Su = je.mkdirsSync, ku = vs.utimesMillisSync, Rn = Nt;
function _u(e, n, t) {
  typeof t == "function" && (t = { filter: t }), t = t || {}, t.clobber = "clobber" in t ? !!t.clobber : !0, t.overwrite = "overwrite" in t ? !!t.overwrite : t.clobber, t.preserveTimestamps && process.arch === "ia32" && console.warn(`fs-extra: Using the preserveTimestamps option in 32-bit node is not recommended;

    see https://github.com/jprichardson/node-fs-extra/issues/269`);
  const { srcStat: i, destStat: a } = Rn.checkPathsSync(e, n, "copy");
  return Rn.checkParentPathsSync(e, i, n, "copy"), Eu(a, e, n, t);
}
function Eu(e, n, t, i) {
  if (i.filter && !i.filter(n, t)) return;
  const a = Fn.dirname(t);
  return oe.existsSync(a) || Su(a), gs(e, n, t, i);
}
function gs(e, n, t, i) {
  if (!(i.filter && !i.filter(n, t)))
    return Pu(e, n, t, i);
}
function Pu(e, n, t, i) {
  const o = (i.dereference ? oe.statSync : oe.lstatSync)(n);
  if (o.isDirectory()) return Ou(o, e, n, t, i);
  if (o.isFile() || o.isCharacterDevice() || o.isBlockDevice()) return ju(o, e, n, t, i);
  if (o.isSymbolicLink()) return Nu(e, n, t, i);
}
function ju(e, n, t, i, a) {
  return n ? Cu(e, t, i, a) : bs(e, t, i, a);
}
function Cu(e, n, t, i) {
  if (i.overwrite)
    return oe.unlinkSync(t), bs(e, n, t, i);
  if (i.errorOnExist)
    throw new Error(`'${t}' already exists`);
}
function bs(e, n, t, i) {
  return oe.copyFileSync(n, t), i.preserveTimestamps && Tu(e.mode, n, t), aa(t, e.mode);
}
function Tu(e, n, t) {
  return Du(e) && $u(t, e), Au(n, t);
}
function Du(e) {
  return (e & 128) === 0;
}
function $u(e, n) {
  return aa(e, n | 128);
}
function aa(e, n) {
  return oe.chmodSync(e, n);
}
function Au(e, n) {
  const t = oe.statSync(e);
  return ku(n, t.atime, t.mtime);
}
function Ou(e, n, t, i, a) {
  if (!n) return Lu(e.mode, t, i, a);
  if (n && !n.isDirectory())
    throw new Error(`Cannot overwrite non-directory '${i}' with directory '${t}'.`);
  return ws(t, i, a);
}
function Lu(e, n, t, i) {
  return oe.mkdirSync(t), ws(n, t, i), aa(t, e);
}
function ws(e, n, t) {
  oe.readdirSync(e).forEach((i) => Iu(i, e, n, t));
}
function Iu(e, n, t, i) {
  const a = Fn.join(n, e), o = Fn.join(t, e), { destStat: s } = Rn.checkPathsSync(a, o, "copy");
  return gs(s, a, o, i);
}
function Nu(e, n, t, i) {
  let a = oe.readlinkSync(n);
  if (i.dereference && (a = Fn.resolve(process.cwd(), a)), e) {
    let o;
    try {
      o = oe.readlinkSync(t);
    } catch (s) {
      if (s.code === "EINVAL" || s.code === "UNKNOWN") return oe.symlinkSync(a, t);
      throw s;
    }
    if (i.dereference && (o = Fn.resolve(process.cwd(), o)), Rn.isSrcSubdir(a, o))
      throw new Error(`Cannot copy '${a}' to a subdirectory of itself, '${o}'.`);
    if (oe.statSync(t).isDirectory() && Rn.isSrcSubdir(o, a))
      throw new Error(`Cannot overwrite '${o}' with '${a}'.`);
    return Fu(a, t);
  } else
    return oe.symlinkSync(a, t);
}
function Fu(e, n) {
  return oe.unlinkSync(n), oe.symlinkSync(e, n);
}
var Ru = _u, Ss = {
  copySync: Ru
};
const Uu = pe.fromPromise, ks = Gn;
function Bu(e) {
  return ks.access(e).then(() => !0).catch(() => !1);
}
var an = {
  pathExists: Uu(Bu),
  pathExistsSync: ks.existsSync
};
const he = re, Un = y, Vu = je.mkdirs, zu = an.pathExists, Mu = vs.utimesMillis, Bn = Nt;
function Wu(e, n, t, i) {
  typeof t == "function" && !i ? (i = t, t = {}) : typeof t == "function" && (t = { filter: t }), i = i || function() {
  }, t = t || {}, t.clobber = "clobber" in t ? !!t.clobber : !0, t.overwrite = "overwrite" in t ? !!t.overwrite : t.clobber, t.preserveTimestamps && process.arch === "ia32" && console.warn(`fs-extra: Using the preserveTimestamps option in 32-bit node is not recommended;

    see https://github.com/jprichardson/node-fs-extra/issues/269`), Bn.checkPaths(e, n, "copy", (a, o) => {
    if (a) return i(a);
    const { srcStat: s, destStat: r } = o;
    Bn.checkParentPaths(e, s, n, "copy", (l) => l ? i(l) : t.filter ? _s(Xa, r, e, n, t, i) : Xa(r, e, n, t, i));
  });
}
function Xa(e, n, t, i, a) {
  const o = Un.dirname(t);
  zu(o, (s, r) => {
    if (s) return a(s);
    if (r) return Oi(e, n, t, i, a);
    Vu(o, (l) => l ? a(l) : Oi(e, n, t, i, a));
  });
}
function _s(e, n, t, i, a, o) {
  Promise.resolve(a.filter(t, i)).then((s) => s ? e(n, t, i, a, o) : o(), (s) => o(s));
}
function Oi(e, n, t, i, a) {
  return i.filter ? _s(Ya, e, n, t, i, a) : Ya(e, n, t, i, a);
}
function Ya(e, n, t, i, a) {
  (i.dereference ? he.stat : he.lstat)(n, (s, r) => {
    if (s) return a(s);
    if (r.isDirectory()) return Yu(r, e, n, t, i, a);
    if (r.isFile() || r.isCharacterDevice() || r.isBlockDevice()) return Hu(r, e, n, t, i, a);
    if (r.isSymbolicLink()) return ed(e, n, t, i, a);
  });
}
function Hu(e, n, t, i, a, o) {
  return n ? qu(e, t, i, a, o) : Es(e, t, i, a, o);
}
function qu(e, n, t, i, a) {
  if (i.overwrite)
    he.unlink(t, (o) => o ? a(o) : Es(e, n, t, i, a));
  else return i.errorOnExist ? a(new Error(`'${t}' already exists`)) : a();
}
function Es(e, n, t, i, a) {
  he.copyFile(n, t, (o) => o ? a(o) : i.preserveTimestamps ? Gu(e.mode, n, t, a) : Ft(t, e.mode, a));
}
function Gu(e, n, t, i) {
  return Ju(e) ? Ku(t, e, (a) => a ? i(a) : Qa(e, n, t, i)) : Qa(e, n, t, i);
}
function Ju(e) {
  return (e & 128) === 0;
}
function Ku(e, n, t) {
  return Ft(e, n | 128, t);
}
function Qa(e, n, t, i) {
  Xu(n, t, (a) => a ? i(a) : Ft(t, e, i));
}
function Ft(e, n, t) {
  return he.chmod(e, n, t);
}
function Xu(e, n, t) {
  he.stat(e, (i, a) => i ? t(i) : Mu(n, a.atime, a.mtime, t));
}
function Yu(e, n, t, i, a, o) {
  return n ? n && !n.isDirectory() ? o(new Error(`Cannot overwrite non-directory '${i}' with directory '${t}'.`)) : Ps(t, i, a, o) : Qu(e.mode, t, i, a, o);
}
function Qu(e, n, t, i, a) {
  he.mkdir(t, (o) => {
    if (o) return a(o);
    Ps(n, t, i, (s) => s ? a(s) : Ft(t, e, a));
  });
}
function Ps(e, n, t, i) {
  he.readdir(e, (a, o) => a ? i(a) : js(o, e, n, t, i));
}
function js(e, n, t, i, a) {
  const o = e.pop();
  return o ? Zu(e, o, n, t, i, a) : a();
}
function Zu(e, n, t, i, a, o) {
  const s = Un.join(t, n), r = Un.join(i, n);
  Bn.checkPaths(s, r, "copy", (l, u) => {
    if (l) return o(l);
    const { destStat: p } = u;
    Oi(p, s, r, a, (d) => d ? o(d) : js(e, t, i, a, o));
  });
}
function ed(e, n, t, i, a) {
  he.readlink(n, (o, s) => {
    if (o) return a(o);
    if (i.dereference && (s = Un.resolve(process.cwd(), s)), e)
      he.readlink(t, (r, l) => r ? r.code === "EINVAL" || r.code === "UNKNOWN" ? he.symlink(s, t, a) : a(r) : (i.dereference && (l = Un.resolve(process.cwd(), l)), Bn.isSrcSubdir(s, l) ? a(new Error(`Cannot copy '${s}' to a subdirectory of itself, '${l}'.`)) : e.isDirectory() && Bn.isSrcSubdir(l, s) ? a(new Error(`Cannot overwrite '${l}' with '${s}'.`)) : nd(s, t, a)));
    else
      return he.symlink(s, t, a);
  });
}
function nd(e, n, t) {
  he.unlink(n, (i) => i ? t(i) : he.symlink(e, n, t));
}
var td = Wu;
const id = pe.fromCallback;
var Cs = {
  copy: id(td)
};
const Za = re, Ts = y, B = Lo, Vn = process.platform === "win32";
function Ds(e) {
  [
    "unlink",
    "chmod",
    "stat",
    "lstat",
    "rmdir",
    "readdir"
  ].forEach((t) => {
    e[t] = e[t] || Za[t], t = t + "Sync", e[t] = e[t] || Za[t];
  }), e.maxBusyTries = e.maxBusyTries || 3;
}
function oa(e, n, t) {
  let i = 0;
  typeof n == "function" && (t = n, n = {}), B(e, "rimraf: missing path"), B.strictEqual(typeof e, "string", "rimraf: path should be a string"), B.strictEqual(typeof t, "function", "rimraf: callback function required"), B(n, "rimraf: invalid options argument provided"), B.strictEqual(typeof n, "object", "rimraf: options should be object"), Ds(n), eo(e, n, function a(o) {
    if (o) {
      if ((o.code === "EBUSY" || o.code === "ENOTEMPTY" || o.code === "EPERM") && i < n.maxBusyTries) {
        i++;
        const s = i * 100;
        return setTimeout(() => eo(e, n, a), s);
      }
      o.code === "ENOENT" && (o = null);
    }
    t(o);
  });
}
function eo(e, n, t) {
  B(e), B(n), B(typeof t == "function"), n.lstat(e, (i, a) => {
    if (i && i.code === "ENOENT")
      return t(null);
    if (i && i.code === "EPERM" && Vn)
      return no(e, n, i, t);
    if (a && a.isDirectory())
      return ft(e, n, i, t);
    n.unlink(e, (o) => {
      if (o) {
        if (o.code === "ENOENT")
          return t(null);
        if (o.code === "EPERM")
          return Vn ? no(e, n, o, t) : ft(e, n, o, t);
        if (o.code === "EISDIR")
          return ft(e, n, o, t);
      }
      return t(o);
    });
  });
}
function no(e, n, t, i) {
  B(e), B(n), B(typeof i == "function"), n.chmod(e, 438, (a) => {
    a ? i(a.code === "ENOENT" ? null : t) : n.stat(e, (o, s) => {
      o ? i(o.code === "ENOENT" ? null : t) : s.isDirectory() ? ft(e, n, t, i) : n.unlink(e, i);
    });
  });
}
function to(e, n, t) {
  let i;
  B(e), B(n);
  try {
    n.chmodSync(e, 438);
  } catch (a) {
    if (a.code === "ENOENT")
      return;
    throw t;
  }
  try {
    i = n.statSync(e);
  } catch (a) {
    if (a.code === "ENOENT")
      return;
    throw t;
  }
  i.isDirectory() ? ht(e, n, t) : n.unlinkSync(e);
}
function ft(e, n, t, i) {
  B(e), B(n), B(typeof i == "function"), n.rmdir(e, (a) => {
    a && (a.code === "ENOTEMPTY" || a.code === "EEXIST" || a.code === "EPERM") ? ad(e, n, i) : a && a.code === "ENOTDIR" ? i(t) : i(a);
  });
}
function ad(e, n, t) {
  B(e), B(n), B(typeof t == "function"), n.readdir(e, (i, a) => {
    if (i) return t(i);
    let o = a.length, s;
    if (o === 0) return n.rmdir(e, t);
    a.forEach((r) => {
      oa(Ts.join(e, r), n, (l) => {
        if (!s) {
          if (l) return t(s = l);
          --o === 0 && n.rmdir(e, t);
        }
      });
    });
  });
}
function $s(e, n) {
  let t;
  n = n || {}, Ds(n), B(e, "rimraf: missing path"), B.strictEqual(typeof e, "string", "rimraf: path should be a string"), B(n, "rimraf: missing options"), B.strictEqual(typeof n, "object", "rimraf: options should be object");
  try {
    t = n.lstatSync(e);
  } catch (i) {
    if (i.code === "ENOENT")
      return;
    i.code === "EPERM" && Vn && to(e, n, i);
  }
  try {
    t && t.isDirectory() ? ht(e, n, null) : n.unlinkSync(e);
  } catch (i) {
    if (i.code === "ENOENT")
      return;
    if (i.code === "EPERM")
      return Vn ? to(e, n, i) : ht(e, n, i);
    if (i.code !== "EISDIR")
      throw i;
    ht(e, n, i);
  }
}
function ht(e, n, t) {
  B(e), B(n);
  try {
    n.rmdirSync(e);
  } catch (i) {
    if (i.code === "ENOTDIR")
      throw t;
    if (i.code === "ENOTEMPTY" || i.code === "EEXIST" || i.code === "EPERM")
      od(e, n);
    else if (i.code !== "ENOENT")
      throw i;
  }
}
function od(e, n) {
  if (B(e), B(n), n.readdirSync(e).forEach((t) => $s(Ts.join(e, t), n)), Vn) {
    const t = Date.now();
    do
      try {
        return n.rmdirSync(e, n);
      } catch {
      }
    while (Date.now() - t < 500);
  } else
    return n.rmdirSync(e, n);
}
var sd = oa;
oa.sync = $s;
const rd = pe.fromCallback, io = sd;
var Rt = {
  remove: rd(io),
  removeSync: io.sync
};
const cd = pe.fromCallback, As = re, Os = y, Ls = je, Is = Rt, ao = cd(function(n, t) {
  t = t || function() {
  }, As.readdir(n, (i, a) => {
    if (i) return Ls.mkdirs(n, t);
    a = a.map((s) => Os.join(n, s)), o();
    function o() {
      const s = a.pop();
      if (!s) return t();
      Is.remove(s, (r) => {
        if (r) return t(r);
        o();
      });
    }
  });
});
function oo(e) {
  let n;
  try {
    n = As.readdirSync(e);
  } catch {
    return Ls.mkdirsSync(e);
  }
  n.forEach((t) => {
    t = Os.join(e, t), Is.removeSync(t);
  });
}
var ld = {
  emptyDirSync: oo,
  emptydirSync: oo,
  emptyDir: ao,
  emptydir: ao
};
const pd = pe.fromCallback, Ns = y, Ue = re, Fs = je;
function ud(e, n) {
  function t() {
    Ue.writeFile(e, "", (i) => {
      if (i) return n(i);
      n();
    });
  }
  Ue.stat(e, (i, a) => {
    if (!i && a.isFile()) return n();
    const o = Ns.dirname(e);
    Ue.stat(o, (s, r) => {
      if (s)
        return s.code === "ENOENT" ? Fs.mkdirs(o, (l) => {
          if (l) return n(l);
          t();
        }) : n(s);
      r.isDirectory() ? t() : Ue.readdir(o, (l) => {
        if (l) return n(l);
      });
    });
  });
}
function dd(e) {
  let n;
  try {
    n = Ue.statSync(e);
  } catch {
  }
  if (n && n.isFile()) return;
  const t = Ns.dirname(e);
  try {
    Ue.statSync(t).isDirectory() || Ue.readdirSync(t);
  } catch (i) {
    if (i && i.code === "ENOENT") Fs.mkdirsSync(t);
    else throw i;
  }
  Ue.writeFileSync(e, "");
}
var md = {
  createFile: pd(ud),
  createFileSync: dd
};
const fd = pe.fromCallback, Rs = y, qe = re, Us = je, so = an.pathExists;
function hd(e, n, t) {
  function i(a, o) {
    qe.link(a, o, (s) => {
      if (s) return t(s);
      t(null);
    });
  }
  so(n, (a, o) => {
    if (a) return t(a);
    if (o) return t(null);
    qe.lstat(e, (s) => {
      if (s)
        return s.message = s.message.replace("lstat", "ensureLink"), t(s);
      const r = Rs.dirname(n);
      so(r, (l, u) => {
        if (l) return t(l);
        if (u) return i(e, n);
        Us.mkdirs(r, (p) => {
          if (p) return t(p);
          i(e, n);
        });
      });
    });
  });
}
function vd(e, n) {
  if (qe.existsSync(n)) return;
  try {
    qe.lstatSync(e);
  } catch (o) {
    throw o.message = o.message.replace("lstat", "ensureLink"), o;
  }
  const i = Rs.dirname(n);
  return qe.existsSync(i) || Us.mkdirsSync(i), qe.linkSync(e, n);
}
var xd = {
  createLink: fd(hd),
  createLinkSync: vd
};
const Be = y, Dn = re, yd = an.pathExists;
function gd(e, n, t) {
  if (Be.isAbsolute(e))
    return Dn.lstat(e, (i) => i ? (i.message = i.message.replace("lstat", "ensureSymlink"), t(i)) : t(null, {
      toCwd: e,
      toDst: e
    }));
  {
    const i = Be.dirname(n), a = Be.join(i, e);
    return yd(a, (o, s) => o ? t(o) : s ? t(null, {
      toCwd: a,
      toDst: e
    }) : Dn.lstat(e, (r) => r ? (r.message = r.message.replace("lstat", "ensureSymlink"), t(r)) : t(null, {
      toCwd: e,
      toDst: Be.relative(i, e)
    })));
  }
}
function bd(e, n) {
  let t;
  if (Be.isAbsolute(e)) {
    if (t = Dn.existsSync(e), !t) throw new Error("absolute srcpath does not exist");
    return {
      toCwd: e,
      toDst: e
    };
  } else {
    const i = Be.dirname(n), a = Be.join(i, e);
    if (t = Dn.existsSync(a), t)
      return {
        toCwd: a,
        toDst: e
      };
    if (t = Dn.existsSync(e), !t) throw new Error("relative srcpath does not exist");
    return {
      toCwd: e,
      toDst: Be.relative(i, e)
    };
  }
}
var wd = {
  symlinkPaths: gd,
  symlinkPathsSync: bd
};
const Bs = re;
function Sd(e, n, t) {
  if (t = typeof n == "function" ? n : t, n = typeof n == "function" ? !1 : n, n) return t(null, n);
  Bs.lstat(e, (i, a) => {
    if (i) return t(null, "file");
    n = a && a.isDirectory() ? "dir" : "file", t(null, n);
  });
}
function kd(e, n) {
  let t;
  if (n) return n;
  try {
    t = Bs.lstatSync(e);
  } catch {
    return "file";
  }
  return t && t.isDirectory() ? "dir" : "file";
}
var _d = {
  symlinkType: Sd,
  symlinkTypeSync: kd
};
const Ed = pe.fromCallback, Vs = y, un = re, zs = je, Pd = zs.mkdirs, jd = zs.mkdirsSync, Ms = wd, Cd = Ms.symlinkPaths, Td = Ms.symlinkPathsSync, Ws = _d, Dd = Ws.symlinkType, $d = Ws.symlinkTypeSync, ro = an.pathExists;
function Ad(e, n, t, i) {
  i = typeof t == "function" ? t : i, t = typeof t == "function" ? !1 : t, ro(n, (a, o) => {
    if (a) return i(a);
    if (o) return i(null);
    Cd(e, n, (s, r) => {
      if (s) return i(s);
      e = r.toDst, Dd(r.toCwd, t, (l, u) => {
        if (l) return i(l);
        const p = Vs.dirname(n);
        ro(p, (d, m) => {
          if (d) return i(d);
          if (m) return un.symlink(e, n, u, i);
          Pd(p, (h) => {
            if (h) return i(h);
            un.symlink(e, n, u, i);
          });
        });
      });
    });
  });
}
function Od(e, n, t) {
  if (un.existsSync(n)) return;
  const a = Td(e, n);
  e = a.toDst, t = $d(a.toCwd, t);
  const o = Vs.dirname(n);
  return un.existsSync(o) || jd(o), un.symlinkSync(e, n, t);
}
var Ld = {
  createSymlink: Ed(Ad),
  createSymlinkSync: Od
};
const et = md, nt = xd, tt = Ld;
var Id = {
  // file
  createFile: et.createFile,
  createFileSync: et.createFileSync,
  ensureFile: et.createFile,
  ensureFileSync: et.createFileSync,
  // link
  createLink: nt.createLink,
  createLinkSync: nt.createLinkSync,
  ensureLink: nt.createLink,
  ensureLinkSync: nt.createLinkSync,
  // symlink
  createSymlink: tt.createSymlink,
  createSymlinkSync: tt.createSymlinkSync,
  ensureSymlink: tt.createSymlink,
  ensureSymlinkSync: tt.createSymlinkSync
};
function Nd(e, { EOL: n = `
`, finalEOL: t = !0, replacer: i = null, spaces: a } = {}) {
  const o = t ? n : "", s = JSON.stringify(e, i, a);
  if (s === void 0)
    throw new TypeError(`Converting ${typeof e} value to JSON is not supported`);
  return s.replace(/\n/g, n) + o;
}
function Fd(e) {
  return Buffer.isBuffer(e) && (e = e.toString("utf8")), e.replace(/^\uFEFF/, "");
}
var sa = { stringify: Nd, stripBom: Fd };
let yn;
try {
  yn = re;
} catch {
  yn = x;
}
const Ut = pe, { stringify: Hs, stripBom: qs } = sa;
async function Rd(e, n = {}) {
  typeof n == "string" && (n = { encoding: n });
  const t = n.fs || yn, i = "throws" in n ? n.throws : !0;
  let a = await Ut.fromCallback(t.readFile)(e, n);
  a = qs(a);
  let o;
  try {
    o = JSON.parse(a, n ? n.reviver : null);
  } catch (s) {
    if (i)
      throw s.message = `${e}: ${s.message}`, s;
    return null;
  }
  return o;
}
const Ud = Ut.fromPromise(Rd);
function Bd(e, n = {}) {
  typeof n == "string" && (n = { encoding: n });
  const t = n.fs || yn, i = "throws" in n ? n.throws : !0;
  try {
    let a = t.readFileSync(e, n);
    return a = qs(a), JSON.parse(a, n.reviver);
  } catch (a) {
    if (i)
      throw a.message = `${e}: ${a.message}`, a;
    return null;
  }
}
async function Vd(e, n, t = {}) {
  const i = t.fs || yn, a = Hs(n, t);
  await Ut.fromCallback(i.writeFile)(e, a, t);
}
const zd = Ut.fromPromise(Vd);
function Md(e, n, t = {}) {
  const i = t.fs || yn, a = Hs(n, t);
  return i.writeFileSync(e, a, t);
}
var Wd = {
  readFile: Ud,
  readFileSync: Bd,
  writeFile: zd,
  writeFileSync: Md
};
const it = Wd;
var Hd = {
  // jsonfile exports
  readJson: it.readFile,
  readJsonSync: it.readFileSync,
  writeJson: it.writeFile,
  writeJsonSync: it.writeFileSync
};
const qd = pe.fromCallback, $n = re, Gs = y, Js = je, Gd = an.pathExists;
function Jd(e, n, t, i) {
  typeof t == "function" && (i = t, t = "utf8");
  const a = Gs.dirname(e);
  Gd(a, (o, s) => {
    if (o) return i(o);
    if (s) return $n.writeFile(e, n, t, i);
    Js.mkdirs(a, (r) => {
      if (r) return i(r);
      $n.writeFile(e, n, t, i);
    });
  });
}
function Kd(e, ...n) {
  const t = Gs.dirname(e);
  if ($n.existsSync(t))
    return $n.writeFileSync(e, ...n);
  Js.mkdirsSync(t), $n.writeFileSync(e, ...n);
}
var ra = {
  outputFile: qd(Jd),
  outputFileSync: Kd
};
const { stringify: Xd } = sa, { outputFile: Yd } = ra;
async function Qd(e, n, t = {}) {
  const i = Xd(n, t);
  await Yd(e, i, t);
}
var Zd = Qd;
const { stringify: em } = sa, { outputFileSync: nm } = ra;
function tm(e, n, t) {
  const i = em(n, t);
  nm(e, i, t);
}
var im = tm;
const am = pe.fromPromise, le = Hd;
le.outputJson = am(Zd);
le.outputJsonSync = im;
le.outputJSON = le.outputJson;
le.outputJSONSync = le.outputJsonSync;
le.writeJSON = le.writeJson;
le.writeJSONSync = le.writeJsonSync;
le.readJSON = le.readJson;
le.readJSONSync = le.readJsonSync;
var om = le;
const Ks = re, sm = y, rm = Ss.copySync, Xs = Rt.removeSync, cm = je.mkdirpSync, co = Nt;
function lm(e, n, t) {
  t = t || {};
  const i = t.overwrite || t.clobber || !1, { srcStat: a } = co.checkPathsSync(e, n, "move");
  return co.checkParentPathsSync(e, a, n, "move"), cm(sm.dirname(n)), pm(e, n, i);
}
function pm(e, n, t) {
  if (t)
    return Xs(n), lo(e, n, t);
  if (Ks.existsSync(n)) throw new Error("dest already exists.");
  return lo(e, n, t);
}
function lo(e, n, t) {
  try {
    Ks.renameSync(e, n);
  } catch (i) {
    if (i.code !== "EXDEV") throw i;
    return um(e, n, t);
  }
}
function um(e, n, t) {
  return rm(e, n, {
    overwrite: t,
    errorOnExist: !0
  }), Xs(e);
}
var dm = lm, mm = {
  moveSync: dm
};
const fm = re, hm = y, vm = Cs.copy, Ys = Rt.remove, xm = je.mkdirp, ym = an.pathExists, po = Nt;
function gm(e, n, t, i) {
  typeof t == "function" && (i = t, t = {});
  const a = t.overwrite || t.clobber || !1;
  po.checkPaths(e, n, "move", (o, s) => {
    if (o) return i(o);
    const { srcStat: r } = s;
    po.checkParentPaths(e, r, n, "move", (l) => {
      if (l) return i(l);
      xm(hm.dirname(n), (u) => u ? i(u) : bm(e, n, a, i));
    });
  });
}
function bm(e, n, t, i) {
  if (t)
    return Ys(n, (a) => a ? i(a) : uo(e, n, t, i));
  ym(n, (a, o) => a ? i(a) : o ? i(new Error("dest already exists.")) : uo(e, n, t, i));
}
function uo(e, n, t, i) {
  fm.rename(e, n, (a) => a ? a.code !== "EXDEV" ? i(a) : wm(e, n, t, i) : i());
}
function wm(e, n, t, i) {
  vm(e, n, {
    overwrite: t,
    errorOnExist: !0
  }, (o) => o ? i(o) : Ys(e, i));
}
var Sm = gm;
const km = pe.fromCallback;
var _m = {
  move: km(Sm)
};
(function(e) {
  e.exports = {
    // Export promiseified graceful-fs:
    ...Gn,
    // Export extra methods:
    ...Ss,
    ...Cs,
    ...ld,
    ...Id,
    ...om,
    ...je,
    ...mm,
    ..._m,
    ...ra,
    ...an,
    ...Rt
  };
  const n = x;
  Object.getOwnPropertyDescriptor(n, "promises") && Object.defineProperty(e.exports, "promises", {
    get() {
      return n.promises;
    }
  });
})(ls);
var Em = ls.exports;
const at = /* @__PURE__ */ Mo(Em);
async function Pm(e, n, t) {
  const i = ["Local Storage", "IndexedDB"], a = "Cookies";
  for (const r of i) {
    const l = y.join(n, r), u = y.join(t, e, r);
    at.existsSync(l) && (await at.copy(l, u, { overwrite: !0 }), console.log(`[${e}] copy ${r} success`));
  }
  const o = y.join(n, a), s = y.join(t, e, a);
  at.existsSync(o) && (await at.copy(o, s, { overwrite: !0 }), console.log(`[${e}] copy Cookies success`));
}
function jm(e, n = process.platform) {
  if (n === "win32") return e;
  const t = e.replace(/\\/g, "/");
  return /^x:\//i.test(t) ? t.slice(2) : e;
}
function Qs(e, n) {
  return new Promise((t, i) => {
    const a = v.createWriteStream(n), o = Io("zip", { zlib: { level: 9 } });
    a.on("close", () => t(n)), o.on("error", (s) => {
      c.error("Archive error:", s), i(s);
    }), o.pipe(a), o.directory(e, !1), o.finalize();
  });
}
function Cm(e, n) {
  return new Promise((t, i) => {
    const a = v.createWriteStream(e), o = Io("zip", { zlib: { level: 9 } });
    a.on("close", () => t(e)), o.on("error", (s) => {
      c.error("Archive error:", s), i(s);
    }), o.pipe(a);
    for (const s of n)
      o.directory(s.src, s.destName);
    o.finalize();
  });
}
function Tm(e, n, t = 3) {
  const i = [], a = (o, s) => {
    let r;
    try {
      r = v.readdirSync(o, { withFileTypes: !0 });
    } catch {
      return;
    }
    for (const l of r) {
      if (!l.isDirectory() || l.name.startsWith(".")) continue;
      const u = f.join(o, l.name);
      l.name === n ? i.push(u) : s < t && a(u, s + 1);
    }
  };
  return v.existsSync(e) && a(e, 0), i;
}
async function Dm(e, n, t) {
  if (t.length === 0)
    throw new Error("no log files to include");
  const i = qr(8).toString("hex"), a = f.join(Z.tmpdir(), `eigent-diagnostics-${i}`);
  await ie.mkdir(a, { recursive: !0 });
  try {
    for (const s of t) {
      if (!v.existsSync(s.src)) {
        c.warn(`[diagnostics] skip missing log: ${s.src}`);
        continue;
      }
      await ie.copyFile(s.src, f.join(a, s.destName));
    }
    if (await ie.writeFile(
      f.join(a, "bug_report.txt"),
      n,
      "utf-8"
    ), (await ie.readdir(a)).length === 0)
      throw new Error("no log files to include");
    await Qs(a, e);
  } finally {
    await ie.rm(a, { recursive: !0, force: !0 });
  }
}
function Li(e) {
  return e.split("@")[0].replace(/[\\/*?:"<>|\s]/g, "_").replace(/^\.+|\.+$/g, "");
}
function $m(e, n) {
  const t = [];
  if (n != null && n !== "") {
    const i = String(n);
    t.push(
      Li(
        i.startsWith("user_") ? i : `user_${i}`
      )
    );
  }
  return t.push(Li(e)), [...new Set(t.filter(Boolean))];
}
function Am({
  homeDir: e,
  email: n,
  projectId: t,
  userId: i,
  existsSync: a
}) {
  const o = $m(n, i), s = o[0] || Li(n), r = f.join(
    e,
    "eigent",
    s,
    `project_${t}`
  );
  for (const l of o) {
    const u = f.join(
      e,
      "eigent",
      l,
      `project_${t}`
    );
    if (a(u))
      return u;
  }
  return r;
}
class Om {
  constructor(n) {
    ke(this, "win", null);
    // Folders to hide in the Agent Folder view
    ke(this, "hiddenFolders", [
      "browser_agent",
      "camel_logs",
      "developer_agent",
      "document_agent",
      "multi_modal_agent",
      "terminal_logs"
    ]);
    this.win = n;
  }
  // Remove automatic IPC handler registration from constructor
  // IPC handlers should be registered once in the main process
  async parseDocx(n) {
    try {
      return (await ba.convertToHtml({ path: n })).value;
    } catch (t) {
      throw console.error("DOCX parsing error:", t), t;
    }
  }
  async parseDoc(n) {
    try {
      return (await ba.convertToHtml({ path: n })).value;
    } catch (t) {
      throw console.error("DOC parsing error:", t), t;
    }
  }
  async parseXlsx(n) {
    var t, i, a;
    try {
      const o = await wa.Open.file(n), s = o.files.find(
        (p) => p.path === "xl/sharedStrings.xml"
      ), r = o.files.filter(
        (p) => p.path.match(/^xl\/worksheets\/sheet\d+\.xml$/)
      );
      let l = [];
      if (s) {
        const d = (await s.buffer()).toString("utf-8"), m = await Yt(d);
        m.sst && m.sst.si && (l = m.sst.si.map((h) => h.t && h.t[0] ? typeof h.t[0] == "string" ? h.t[0] : String(h.t[0]) : h.r ? h.r.map((g) => g.t && g.t[0] ? typeof g.t[0] == "string" ? g.t[0] : String(g.t[0]) : "").join("") : typeof h == "string" ? h : ""), console.log(`Parsed ${l.length} shared strings`));
      }
      let u = `
				<style>
					.xlsx-container {
						font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
						padding: 20px;
					}
					.xlsx-table {
						border-collapse: collapse;
						width: 100%;
						margin: 10px 0;
						font-size: 14px;
						box-shadow: 0 1px 3px rgba(0,0,0,0.1);
					}
					.xlsx-table th {
						background-color: #f8f9fa;
						border: 1px solid #dee2e6;
						padding: 12px 8px;
						text-align: left;
						font-weight: 600;
						color: #495057;
						position: sticky;
						top: 0;
						z-index: 10;
					}
					.xlsx-table td {
						border: 1px solid #dee2e6;
						padding: 8px;
						color: #212529;
					}
					.xlsx-table tr:nth-child(even) {
						background-color: #f8f9fa;
					}
					.xlsx-table tr:hover {
						background-color: #e9ecef;
					}
					.sheet-title {
						font-size: 18px;
						font-weight: 600;
						margin: 20px 0 10px 0;
						color: #212529;
					}
				</style>
				<div class="xlsx-container">
			`;
      for (let p = 0; p < r.length && p < 5; p++) {
        const h = (await r[p].buffer()).toString("utf-8"), g = await Yt(h);
        r.length > 1 && (u += `<h3 class="sheet-title">Sheet ${p + 1}</h3>`), u += '<table class="xlsx-table">';
        const _ = ((a = (i = (t = g.worksheet) == null ? void 0 : t.sheetData) == null ? void 0 : i[0]) == null ? void 0 : a.row) || [];
        let w = 0;
        for (const k of _) {
          const E = k.c || [];
          for (const C of E)
            if (C.$ && C.$.r) {
              const R = C.$.r.match(/^([A-Z]+)/);
              if (R) {
                const W = this.columnToNumber(R[1]);
                w = Math.max(w, W);
              }
            }
        }
        u += "<thead><tr>", u += '<th style="background-color: #e9ecef; width: 50px;"></th>';
        for (let k = 0; k < w; k++)
          u += `<th>${this.numberToColumn(k + 1)}</th>`;
        u += "</tr></thead>", u += "<tbody>";
        for (const k of _) {
          u += "<tr>";
          const E = k.$ && k.$.r ? k.$.r : "";
          u += `<th style="background-color: #e9ecef; text-align: center;">${E}</th>`;
          const C = k.c || [], R = /* @__PURE__ */ new Map();
          for (const W of C)
            if (W.$ && W.$.r) {
              const ve = W.$.r.match(/^([A-Z]+)/);
              if (ve) {
                const Se = this.columnToNumber(ve[1]);
                R.set(Se, W);
              }
            }
          for (let W = 1; W <= w; W++) {
            const ve = R.get(W), Se = ve ? this.getCellValue(ve, l) : "";
            u += `<td>${Se}</td>`;
          }
          u += "</tr>";
        }
        u += "</tbody>", u += "</table>";
      }
      return u += "</div></div>", u;
    } catch (o) {
      throw console.error("XLSX parsing error:", o), o;
    }
  }
  columnToNumber(n) {
    let t = 0;
    for (let i = 0; i < n.length; i++)
      t = t * 26 + (n.charCodeAt(i) - 65 + 1);
    return t;
  }
  numberToColumn(n) {
    let t = "";
    for (; n > 0; )
      n--, t = String.fromCharCode(n % 26 + 65) + t, n = Math.floor(n / 26);
    return t;
  }
  getCellValue(n, t) {
    var i, a, o;
    try {
      if (n.v && n.v[0] !== void 0) {
        const s = n.v[0];
        if (n.$ && n.$.t === "s") {
          const r = parseInt(s);
          return !isNaN(r) && r >= 0 && r < t.length ? t[r] || "" : (console.warn(
            `Shared string index ${r} out of bounds (array length: ${t.length})`
          ), s);
        } else {
          if (n.$ && n.$.t === "inlineStr")
            return ((o = (a = (i = n.is) == null ? void 0 : i[0]) == null ? void 0 : a.t) == null ? void 0 : o[0]) || "";
          if (n.$ && n.$.t === "str")
            return s;
          {
            const r = parseFloat(s);
            return !isNaN(r) && r % 1 !== 0 ? r.toFixed(2) : s;
          }
        }
      }
      return n.is && n.is[0] && n.is[0].t && n.is[0].t[0] ? n.is[0].t[0] : n.f && n.f[0] && n.v && n.v[0] ? n.v[0] : "";
    } catch (s) {
      return console.error(
        "Error getting cell value:",
        s,
        "Cell:",
        JSON.stringify(n)
      ), "";
    }
  }
  async parsePptx(n) {
    var t, i, a;
    try {
      const s = (await wa.Open.file(n)).files.filter(
        (l) => l.path.match(/^ppt\/slides\/slide\d+\.xml$/)
      );
      let r = '<div style="font-family: sans-serif;">';
      for (let l = 0; l < s.length; l++) {
        const d = (await s[l].buffer()).toString("utf-8"), m = await Yt(d);
        r += `<h3>Slide ${l + 1}</h3><ul>`;
        const h = m["p:sld"]["p:cSld"][0]["p:spTree"][0]["p:sp"] || [];
        for (const g of h) {
          const _ = ((i = (t = g == null ? void 0 : g["p:txBody"]) == null ? void 0 : t[0]) == null ? void 0 : i["a:p"]) || [];
          for (const w of _) {
            const k = (w == null ? void 0 : w["a:r"]) || [];
            for (const E of k) {
              const C = (a = E == null ? void 0 : E["a:t"]) == null ? void 0 : a[0];
              C && (r += `<li>${C}</li>`);
            }
          }
        }
        r += "</ul><hr/>";
      }
      return r += "</div>", r;
    } catch (o) {
      throw console.error("PPTX unzip parse error:", o), o;
    }
  }
  async parseCsv(n) {
    try {
      const t = v.readFileSync(n, "utf-8"), i = ic.parse(t, {
        header: !0,
        skipEmptyLines: !0,
        delimiter: ","
      });
      if (i.data && i.data.length > 0) {
        const a = Object.keys(i.data[0]);
        let o = '<table style="border-collapse: collapse; width: 100%; font-family: monospace;">';
        return o += '<thead><tr style="background-color: #f5f5f5;">', a.forEach((s) => {
          o += `<th style="border: 1px solid #ddd; padding: 8px; text-align: left;">${s}</th>`;
        }), o += "</tr></thead>", o += "<tbody>", i.data.forEach((s) => {
          o += "<tr>", a.forEach((r) => {
            o += `<td style="border: 1px solid #ddd; padding: 8px;">${s[r] || ""}</td>`;
          }), o += "</tr>";
        }), o += "</tbody></table>", o;
      }
      return "<p>Empty CSV file</p>";
    } catch (t) {
      throw console.error("CSV parsing error:", t), t;
    }
  }
  // add download file method
  async downloadFile(n, t) {
    return new Promise((i, a) => {
      const r = (new Oo(n).protocol === "https:" ? tc : gn).get(n, (l) => {
        if (l.statusCode !== 200) {
          a(
            new Error(`HTTP ${l.statusCode}: ${l.statusMessage}`)
          );
          return;
        }
        const u = v.createWriteStream(t);
        l.pipe(u), u.on("finish", () => {
          u.close(), i();
        }), u.on("error", (p) => {
          v.unlink(t, (d) => {
            d && console.error("Failed to delete incomplete file:", d);
          }), a(p);
        });
      });
      r.on("error", (l) => {
        a(l);
      }), r.setTimeout(3e4, () => {
        r.destroy(), a(new Error("Download timeout"));
      });
    });
  }
  // check if it is a local file path
  isLocalFile(n) {
    return n.startsWith("localfile://") || n.startsWith("file://") || !n.startsWith("http://") && !n.startsWith("https://") && !n.includes("://");
  }
  // get temporary file path
  getTempFilePath(n, t) {
    const i = S.getPath("userData"), a = f.join(i, "temp");
    v.existsSync(a) || v.mkdirSync(a, { recursive: !0 });
    const o = f.basename(n) || `temp_${Date.now()}.${t}`;
    return f.join(a, o);
  }
  openFile(n, t, i) {
    return new Promise(async (a, o) => {
      try {
        if (t = jm(t), !this.isLocalFile(t)) {
          console.log("detect remote file, start downloading:", t);
          const s = this.getTempFilePath(t, n);
          try {
            await this.downloadFile(t, s), console.log("file download completed:", s), t = s;
          } catch (r) {
            console.error("file download failed:", r), o(r);
            return;
          }
        }
        if (n === "md") {
          const s = v.readFileSync(t, "utf-8");
          a(s);
        } else if (n === "html") {
          const s = v.readFileSync(t, "utf-8");
          a(s);
        } else if (["pdf"].includes(n))
          a(t);
        else if (n === "csv")
          try {
            const s = await this.parseCsv(t);
            a(s);
          } catch (s) {
            console.warn("CSV parsing failed, reading as text:", s);
            const r = v.readFileSync(t, "utf-8");
            a(r);
          }
        else if (n === "docx")
          try {
            const s = await this.parseDocx(t);
            a(s);
          } catch (s) {
            console.warn("DOCX parsing failed, reading as text:", s);
            const r = v.readFileSync(t, "utf-8");
            a(r);
          }
        else if (n === "doc")
          try {
            const s = await this.parseDoc(t);
            a(s);
          } catch (s) {
            console.warn("DOC parsing failed, reading as text:", s);
            const r = v.readFileSync(t, "utf-8");
            a(r);
          }
        else if (n === "pptx")
          try {
            const s = await this.parsePptx(t);
            a(s);
          } catch (s) {
            console.warn(
              "PPTX parsing failed, reading as binary string:",
              s
            );
            const r = v.readFileSync(t, "base64");
            a(`<pre>${r}</pre>`);
          }
        else if (n === "xlsx")
          try {
            const s = await this.parseXlsx(t);
            a(s);
          } catch (s) {
            console.warn("XLSX parsing failed, reading as text:", s);
            const r = v.readFileSync(t, "utf-8");
            a(r);
          }
        else {
          const s = v.readFileSync(t, "utf-8");
          a(s);
        }
      } catch (s) {
        o(s);
      }
    });
  }
  getFilesRecursive(n, t, i) {
    var a;
    try {
      const o = i ?? v.realpathSync(t), s = v.readdirSync(n), r = [];
      for (const l of s) {
        if (l.startsWith(".") || this.hiddenFolders.includes(l)) continue;
        const u = f.join(n, l);
        try {
          const p = v.lstatSync(u);
          if (p.isSymbolicLink()) continue;
          const d = v.realpathSync(u), m = f.relative(o, d);
          if (m.startsWith("..") || f.isAbsolute(m))
            continue;
          const h = p.isDirectory(), g = f.relative(t, n), _ = {
            path: u,
            name: l,
            type: h ? "folder" : ((a = l.split(".").pop()) == null ? void 0 : a.toLowerCase()) || "",
            isFolder: h,
            relativePath: g === "" ? "" : g
          };
          if (r.push(_), h) {
            const w = this.getFilesRecursive(
              u,
              t,
              o
            );
            r.push(...w);
          }
        } catch (p) {
          console.warn("Skipping inaccessible file:", u, p);
          continue;
        }
      }
      return r;
    } catch (o) {
      return console.error("Error reading directory:", n, o), [];
    }
  }
  sanitizeIdentity(n) {
    return n.split("@")[0].replace(/[\\/*?:"<>|\s]/g, "_").replace(/^\.+|\.+$/g, "");
  }
  normalizeTaskId(n) {
    return String(n).replace(/^task_/, "");
  }
  taskDirName(n) {
    return `task_${this.normalizeTaskId(n)}`;
  }
  taskDirNameCandidates(n) {
    return [.../* @__PURE__ */ new Set([this.taskDirName(n), `task_${n}`])];
  }
  getStorageIdentityCandidates(n, t) {
    const i = [this.sanitizeIdentity(n)];
    if (t != null && t !== "") {
      const a = String(t);
      i.push(
        this.sanitizeIdentity(
          a.startsWith("user_") ? a : `user_${a}`
        )
      );
    }
    return [...new Set(i.filter(Boolean))];
  }
  resolveProjectPath(n, t, i) {
    return Am({
      homeDir: S.getPath("home"),
      email: n,
      projectId: t,
      userId: i,
      existsSync: v.existsSync
    });
  }
  findProjectTaskPath(n, t, i, a, o) {
    for (const s of i)
      for (const r of this.taskDirNameCandidates(o)) {
        const l = f.join(
          n,
          t,
          s,
          `project_${a}`,
          r
        );
        if (v.existsSync(l))
          return l;
      }
    return null;
  }
  findTaskInProjects(n, t) {
    try {
      if (!v.existsSync(n))
        return null;
      const i = v.readdirSync(n);
      for (const a of i)
        if (a.startsWith("project_")) {
          const o = f.join(n, a);
          for (const s of this.taskDirNameCandidates(t)) {
            const r = f.join(o, s);
            if (v.existsSync(r))
              return r;
          }
        }
      return null;
    } catch (i) {
      return console.error("Error finding task in projects:", i), null;
    }
  }
  resolveTaskPaths(n, t, i, a) {
    const o = this.getStorageIdentityCandidates(n, a), s = o[0] || this.sanitizeIdentity(n), r = S.getPath("home");
    let l, u;
    if (i)
      return l = this.findProjectTaskPath(
        r,
        "eigent",
        o,
        i,
        t
      ) || f.join(
        r,
        "eigent",
        s,
        `project_${i}`,
        this.taskDirName(t)
      ), u = this.findProjectTaskPath(
        r,
        ".eigent",
        o,
        i,
        t
      ) || f.join(
        r,
        ".eigent",
        s,
        `project_${i}`,
        this.taskDirName(t)
      ), { dirPath: l, logPath: u };
    const p = f.join(r, "eigent", s), d = this.findTaskInProjects(p, t);
    if (d) {
      l = d;
      const m = d.match(/project_([^\\\/]+)/);
      return m ? u = f.join(
        r,
        ".eigent",
        s,
        m[0],
        this.taskDirName(t)
      ) : u = f.join(
        r,
        ".eigent",
        s,
        this.taskDirName(t)
      ), { dirPath: l, logPath: u };
    }
    return l = f.join(
      r,
      "eigent",
      s,
      this.taskDirName(t)
    ), u = f.join(
      r,
      ".eigent",
      s,
      this.taskDirName(t)
    ), { dirPath: l, logPath: u };
  }
  getFileList(n, t, i, a) {
    const { dirPath: o, logPath: s } = this.resolveTaskPaths(
      n,
      t,
      i,
      a
    ), r = f.join(s, "camel_logs");
    try {
      const l = v.existsSync(o) ? this.getFilesRecursive(o, o).map((p) => ({
        ...p,
        source: "project_output"
      })) : [], u = v.existsSync(r) ? this.getFilesRecursive(r, r).map((p) => ({
        ...p,
        source: "camel_log"
      })) : [];
      return l.length === 0 && u.length === 0 ? [] : [...l, ...u];
    } catch (l) {
      return console.error("Load file failed:", l), [];
    }
  }
  /**
   * Resolves the `camel_logs` directories to export as `{ src, destName }`
   * entries (destName is the path inside `~/.eigent`, so the zip stays readable).
   *
   * Prefers the specific task the user last ran (via {@link resolveTaskPaths},
   * the same resolution `get-file-list` uses). Falls back to every `camel_logs`
   * folder under the user's identity roots when no task is supplied or its
   * folder is missing.
   */
  getCamelLogEntries(n, t, i, a) {
    const o = S.getPath("home"), s = f.join(o, ".eigent"), r = (d) => ({
      src: d,
      destName: f.relative(s, d) || f.basename(d)
    });
    if (t) {
      const { logPath: d } = this.resolveTaskPaths(
        n,
        t,
        i,
        a
      ), m = f.join(d, "camel_logs");
      return v.existsSync(m) ? [r(m)] : [];
    }
    const l = this.getStorageIdentityCandidates(n, a), u = /* @__PURE__ */ new Set(), p = [];
    for (const d of l) {
      const m = f.join(s, d);
      for (const h of Tm(m, "camel_logs", 4))
        u.has(h) || (u.add(h), p.push(r(h)));
    }
    return p;
  }
  deleteTaskFiles(n, t, i) {
    const { dirPath: a, logPath: o } = this.resolveTaskPaths(
      n,
      t,
      i
    );
    try {
      let s = !1;
      return v.existsSync(a) && (v.rmSync(a, { recursive: !0, force: !0 }), s = !0), v.existsSync(o) && (v.rmSync(o, { recursive: !0, force: !0 }), s = !0), { success: s, path: { dirPath: a, logPath: o } };
    } catch (s) {
      return console.error("Delete task files failed:", a, s), { success: !1, path: { dirPath: a, logPath: o } };
    }
  }
  getLogFolder(n) {
    const t = n.split("@")[0].replace(/[\\/*?:"<>|\s]/g, "_").replace(/^\.+|\.+$/g, ""), i = S.getPath("home"), a = f.join(i, "eigent", t);
    try {
      return v.existsSync(a) ? a : "";
    } catch (o) {
      return console.error("Load file failed:", o), "";
    }
  }
  createProjectStructure(n, t, i) {
    const a = this.resolveProjectPath(n, t, i);
    try {
      return v.existsSync(a) || v.mkdirSync(a, { recursive: !0 }), { success: !0, path: a };
    } catch (o) {
      return console.error("Create project structure failed:", o), { success: !1, path: a };
    }
  }
  getProjectList(n) {
    const t = n.split("@")[0].replace(/[\\/*?:"<>|\s]/g, "_").replace(/^\.+|\.+$/g, ""), i = S.getPath("home"), a = f.join(i, "eigent", t);
    try {
      if (!v.existsSync(a))
        return [];
      const o = v.readdirSync(a), s = [];
      for (const r of o)
        if (r.startsWith("project_")) {
          const l = f.join(a, r), u = v.statSync(l);
          if (u.isDirectory()) {
            const p = r.replace("project_", ""), d = this.countTasksInProject(l);
            s.push({
              id: p,
              name: `Project ${p}`,
              path: l,
              taskCount: d,
              createdAt: u.birthtime
            });
          }
        }
      return s.sort(
        (r, l) => l.createdAt.getTime() - r.createdAt.getTime()
      );
    } catch (o) {
      return console.error("Get project list failed:", o), [];
    }
  }
  getTasksInProject(n, t) {
    const i = n.split("@")[0].replace(/[\\/*?:"<>|\s]/g, "_").replace(/^\.+|\.+$/g, ""), a = S.getPath("home"), o = f.join(
      a,
      "eigent",
      i,
      `project_${t}`
    );
    try {
      if (!v.existsSync(o))
        return [];
      const s = v.readdirSync(o), r = [];
      for (const l of s)
        if (l.startsWith("task_")) {
          const u = f.join(o, l), p = v.statSync(u);
          if (p.isDirectory()) {
            const d = l.replace(/^task_/, "");
            r.push({
              id: d,
              name: `Task ${d}`,
              path: u,
              createdAt: p.birthtime
            });
          }
        }
      return r.sort(
        (l, u) => u.createdAt.getTime() - l.createdAt.getTime()
      );
    } catch (s) {
      return console.error("Get tasks in project failed:", s), [];
    }
  }
  moveTaskToProject(n, t, i) {
    const a = n.split("@")[0].replace(/[\\/*?:"<>|\s]/g, "_").replace(/^\.+|\.+$/g, ""), o = S.getPath("home"), s = this.taskDirNameCandidates(t).map(
      (d) => f.join(o, "eigent", a, d)
    ).find((d) => v.existsSync(d)) || f.join(o, "eigent", a, this.taskDirName(t)), r = this.taskDirNameCandidates(t).map(
      (d) => f.join(o, ".eigent", a, d)
    ).find((d) => v.existsSync(d)) || f.join(o, ".eigent", a, this.taskDirName(t)), l = f.join(
      o,
      "eigent",
      a,
      `project_${i}`
    ), u = f.join(l, this.taskDirName(t)), p = f.join(
      o,
      ".eigent",
      a,
      `project_${i}`,
      this.taskDirName(t)
    );
    try {
      v.existsSync(l) || v.mkdirSync(l, { recursive: !0 });
      const d = f.dirname(p);
      return v.existsSync(d) || v.mkdirSync(d, { recursive: !0 }), v.existsSync(s) && v.renameSync(s, u), v.existsSync(r) && v.renameSync(r, p), {
        success: !0,
        message: `Task ${t} moved to project ${i}`
      };
    } catch (d) {
      return console.error("Move task to project failed:", d), { success: !1, message: `Failed to move task: ${d}` };
    }
  }
  getProjectFileList(n, t, i) {
    const a = this.resolveProjectPath(n, t, i);
    try {
      return v.existsSync(a) ? this.getFilesRecursive(a, a).filter((s) => !s.isFolder).map((s) => {
        const r = f.relative(a, s.path), l = r.match(/^task_([^/\\]+)/);
        return {
          ...s,
          task_id: l == null ? void 0 : l[1],
          project_id: t,
          relativePath: r === "." ? "" : r
        };
      }).sort((s, r) => s.path.localeCompare(r.path)) : [];
    } catch (o) {
      return console.error("Get project file list failed:", o), [];
    }
  }
  countTasksInProject(n) {
    try {
      return v.readdirSync(n).filter((i) => i.startsWith("task_")).length;
    } catch (t) {
      return console.error("Count tasks in project failed:", t), 0;
    }
  }
}
const Ii = "# === MCP INTEGRATION ENV START ===", Ni = "# === MCP INTEGRATION ENV END ===";
function ot(e) {
  const n = e.split("@")[0].replace(/[\\/*?:"<>|\s]/g, "_").replace(".", "_"), t = y.join(ne.homedir(), ".eigent");
  x.existsSync(t) || x.mkdirSync(t, { recursive: !0 });
  const i = y.join(t, ".env." + n), a = y.join(process.resourcesPath, "backend", ".env");
  return !x.existsSync(i) && x.existsSync(a) && (x.copyFileSync(a, i), x.chmodSync(i, 384)), i;
}
function mo(e, n) {
  let t = e.findIndex((r) => r.trim() === Ii), i = e.findIndex((r) => r.trim() === Ni);
  if (t === -1 || i === -1 || i < t)
    return e.push(Ii), Object.entries(n).forEach(([r, l]) => {
      e.push(`${r}=${l}`);
    }), e.push(Ni), e;
  const a = e.slice(t + 1, i), o = {};
  a.forEach((r) => {
    const l = r.match(/^([A-Z0-9_]+)=(.*)$/);
    l && (o[l[1]] = l[2]);
  }), Object.entries(n).forEach(([r, l]) => {
    o[r] = l;
  });
  const s = Object.entries(o).map(([r, l]) => `${r}=${l}`);
  return [...e.slice(0, t + 1), ...s, ...e.slice(i)];
}
function fo(e, n) {
  let t = e.findIndex((s) => s.trim() === Ii), i = e.findIndex((s) => s.trim() === Ni);
  if (t === -1 || i === -1 || i < t) return e;
  const o = e.slice(t + 1, i).filter((s) => !s.startsWith(n + "="));
  return [...e.slice(0, t + 1), ...o, ...e.slice(i)];
}
function ca(e) {
  try {
    const n = y.join(ne.homedir(), ".eigent", ".env");
    if (!x.existsSync(n)) return null;
    const t = x.readFileSync(n, "utf-8"), i = e + "=";
    for (const a of t.split(/\r?\n/))
      if (a.startsWith(i)) {
        let o = a.slice(i.length).trim();
        return (o.startsWith('"') && o.endsWith('"') || o.startsWith("'") && o.endsWith("'")) && (o = o.slice(1, -1)), o;
      }
  } catch {
  }
  return null;
}
function la(e) {
  try {
    const n = new URL(e);
    if (n.username || n.password)
      return n.username = "***", n.password = "***", n.toString();
  } catch {
  }
  return e;
}
function _n(e) {
  const n = e.split("@")[0].replace(/[\\/*?:"<>|\s]/g, "_").replace(".", "_"), t = y.join(ne.homedir(), ".eigent"), i = y.join(t, n);
  x.existsSync(i) || x.mkdirSync(i, { recursive: !0 });
  const a = y.join(i, "mcp-remote-0.1.22");
  let o = !1;
  try {
    const s = x.readdirSync(a).find((r) => r.includes("token"));
    s ? (console.log("tokenFile", s), o = !0) : o = !1;
  } catch {
    o = !1;
  }
  return { MCP_REMOTE_CONFIG_DIR: i, MCP_CONFIG_DIR: t, tempEmail: n, hasToken: o };
}
function Lm() {
  return y.join(S.getAppPath(), "resources");
}
function Bt() {
  return S.isPackaged ? y.join(process.resourcesPath, "backend") : y.join(S.getAppPath(), "backend");
}
function Im(e) {
  return new Promise((n, t) => {
    const i = y.join(
      Lm(),
      "scripts",
      e
    );
    c.info(`Running script at: ${i}`);
    const a = ce(process.execPath, [i], {
      env: { ...process.env, ELECTRON_RUN_AS_NODE: "1" }
    });
    let o = "";
    a.stdout.on("data", (s) => {
      c.info(`Script output: ${s}`);
    }), a.stderr.on("data", (s) => {
      const r = s.toString();
      o += r, c.error(`Script error: ${r}`);
    }), a.on("close", (s) => {
      if (s === 0)
        c.info("Script completed successfully"), n(!0);
      else {
        c.error(`Script exited with code ${s}`);
        const r = o.trim() || `Script exited with code ${s}`;
        t(new Error(r));
      }
    });
  });
}
async function Nm(e) {
  return process.platform === "win32" ? `${e}.exe` : e;
}
function Zs(e) {
  if (!S.isPackaged)
    return null;
  const n = y.join(process.resourcesPath, "prebuilt", "bin");
  if (!x.existsSync(n))
    return null;
  if (!e)
    return n;
  const t = process.platform === "win32" ? `${e}.exe` : e, i = y.join(n, t);
  return x.existsSync(i) ? i : null;
}
async function Vt(e) {
  var i;
  if (S.isPackaged) {
    const a = Zs(e);
    if (a)
      return c.info(`Using prebuilt binary: ${a}`), a;
  }
  if (!S.isPackaged && e === "uv")
    try {
      const a = process.platform === "win32" ? "where.exe" : "which", s = (i = ac(a, [e], {
        encoding: "utf-8",
        stdio: ["pipe", "pipe", "pipe"]
      }).trim().split(/\r?\n/)[0]) == null ? void 0 : i.trim();
      if (s && x.existsSync(s))
        return c.info(`[DEV] Using system uv from PATH: ${s}`), s;
    } catch {
    }
  const n = y.join(ne.homedir(), ".eigent", "bin");
  if (x.existsSync(n) || x.mkdirSync(n, { recursive: !0 }), !e)
    return n;
  const t = await Nm(e);
  return y.join(n, t);
}
function nn(e) {
  if (S.isPackaged) {
    const t = y.join(
      process.resourcesPath,
      "prebuilt",
      "cache",
      e
    );
    if (x.existsSync(t))
      return c.info(`Using prebuilt cache: ${t}`), t;
  }
  const n = y.join(ne.homedir(), ".eigent", "cache", e);
  return x.existsSync(n) || x.mkdirSync(n, { recursive: !0 }), n;
}
function zt(e) {
  try {
    let n = x.readFileSync(e, "utf-8");
    if (n.includes("{{PREBUILT_PYTHON_DIR}}")) {
      const i = on();
      if (!i)
        return c.warn(
          "[VENV] Cannot fix pyvenv.cfg: prebuilt Python directory not found"
        ), !1;
      n = n.replace(
        /\{\{PREBUILT_PYTHON_DIR\}\}/g,
        i
      );
      const a = n.match(/^home\s*=\s*(.+)$/m);
      if (a) {
        const o = a[1].trim();
        c.info(`[VENV] pyvenv.cfg home path set to: ${o}`), x.existsSync(o) ? c.info("[VENV] home path verified successfully") : c.warn(
          `[VENV] WARNING: home path does not exist: ${o}`
        );
      }
      return x.writeFileSync(e, n), c.info(
        `[VENV] Fixed pyvenv.cfg placeholder with: ${i}`
      ), !0;
    }
    const t = n.match(/^home\s*=\s*(.+)$/m);
    if (t) {
      const i = t[1].trim();
      if (!x.existsSync(i))
        return c.warn(`[VENV] pyvenv.cfg home path does not exist: ${i}`), !1;
    }
    return !0;
  } catch (n) {
    return c.warn(`[VENV] Failed to fix pyvenv.cfg: ${n}`), !1;
  }
}
function er(e) {
  const n = y.join(e, "pyvenv.cfg");
  if (!x.existsSync(n)) return null;
  const i = x.readFileSync(n, "utf-8").match(/^home\s*=\s*(.+)$/m);
  if (!i) return null;
  const a = i[1].trim();
  if (!y.isAbsolute(a) || !x.existsSync(a)) return null;
  try {
    const s = x.readdirSync(a).find(
      (r) => r === "python3" || r.startsWith("python3.") && !r.endsWith(".py")
    );
    if (s) {
      const r = y.join(a, s);
      if (x.existsSync(r)) return r;
    }
  } catch {
  }
  return null;
}
function Mt(e) {
  if (process.platform === "win32")
    return c.info("[VENV] Skipping shebang fixes on Windows (not needed)"), !0;
  const t = y.join(e, "bin");
  if (!x.existsSync(t)) return !1;
  const i = y.join(t, "python");
  if (!x.existsSync(i))
    return c.warn(`[VENV] Python executable not found: ${i}`), !1;
  const a = er(e) ?? nr();
  try {
    const o = x.readdirSync(t);
    let s = 0;
    for (const r of o) {
      const l = y.join(t, r);
      try {
        const u = x.lstatSync(l);
        if (u.isDirectory() || u.isSymbolicLink() || r.endsWith(".exe") || r.endsWith(".dll") || r.endsWith(".pyd"))
          continue;
      } catch {
        continue;
      }
      try {
        const u = x.readFileSync(l, "utf-8"), p = u.split(`
`)[0];
        if (!(p != null && p.startsWith("#!"))) continue;
        const d = p.slice(2).trim();
        let m = u;
        if (u.includes("{{PREBUILT_VENV_PYTHON}}") && (m = m.replace(
          /\{\{PREBUILT_VENV_PYTHON\}\}/g,
          a ?? i
        )), u.includes("{{PREBUILT_PYTHON_DIR}}")) {
          const h = on();
          h && (m = m.replace(
            /\{\{PREBUILT_PYTHON_DIR\}\}/g,
            h
          ));
        }
        if (a && d && !d.startsWith("{{")) {
          const h = y.resolve(y.dirname(l), d);
          x.existsSync(h) || (m = m.replace(/^#!.*$/m, `#!${a}`));
        }
        m !== u && (x.writeFileSync(l, m, "utf-8"), process.platform !== "win32" && x.chmodSync(l, 493), s++);
      } catch {
      }
    }
    return s > 0 && c.info(`[VENV] Fixed shebangs in ${s} script(s)`), !0;
  } catch (o) {
    return c.warn(`[VENV] Failed to fix script shebangs: ${o}`), !1;
  }
}
const Fm = ".prebuilt_fixed";
function Wt(e) {
  if (process.platform === "win32") return !0;
  const n = y.join(e, "bin"), t = y.join(n, "python");
  if (!x.existsSync(n)) return !1;
  try {
    return x.accessSync(t, x.constants.X_OK), !0;
  } catch {
    c.info(
      `[VENV] python not found or broken at ${t}, creating symlink...`
    );
  }
  const i = er(e), o = x.readdirSync(n, { withFileTypes: !0 }).find(
    (r) => !r.isDirectory() && (r.name === "python3" || r.name.startsWith("python3.") && !r.name.endsWith(".py"))
  ), s = o ? y.join(n, o.name) : null;
  try {
    try {
      x.lstatSync(t), x.unlinkSync(t);
    } catch {
    }
    let r = null;
    if (i && x.existsSync(i) ? r = i : s && x.existsSync(s) && (r = o.name), !r)
      return c.warn("[VENV] No valid Python target found for symlink"), !1;
    x.symlinkSync(r, t);
    try {
      x.chmodSync(t, 493);
    } catch {
    }
    return c.info(`[VENV] Created python symlink -> ${r}`), !0;
  } catch (r) {
    return c.warn(`[VENV] Failed to create python symlink: ${r}`), !1;
  }
}
function Rm() {
  if (!S.isPackaged)
    return null;
  const e = y.join(process.resourcesPath, "prebuilt"), n = y.join(e, "venv"), t = y.join(n, "pyvenv.cfg"), i = y.join(e, Fm), a = S.getVersion();
  if (x.existsSync(n) && x.existsSync(t)) {
    (!x.existsSync(i) || x.readFileSync(i, "utf-8").trim() !== a) && (zt(t), Wt(n), Mt(n), x.writeFileSync(i, a, "utf-8"));
    const s = Jn(n);
    if (x.existsSync(s))
      return n;
    c.warn(`[VENV] Prebuilt venv Python missing at: ${s}`);
  }
  return null;
}
function nr() {
  const e = on();
  if (!e)
    return null;
  const n = [];
  n.push(
    y.join(e, "install", "bin", "python"),
    y.join(e, "install", "python.exe"),
    y.join(e, "bin", "python"),
    y.join(e, "python.exe")
  );
  try {
    if (x.existsSync(e)) {
      const t = x.readdirSync(e, {
        withFileTypes: !0
      });
      for (const i of t)
        if (i.isDirectory() && i.name.startsWith("cpython-")) {
          const a = y.join(e, i.name);
          n.push(
            y.join(a, "install", "bin", "python"),
            y.join(a, "install", "python.exe"),
            y.join(a, "bin", "python"),
            y.join(a, "python.exe")
          );
        }
    }
  } catch (t) {
    c.warn("[PROCESS] Error searching for prebuilt Python:", t);
  }
  for (const t of n)
    if (x.existsSync(t))
      return t;
  return null;
}
const Um = ".terminal_venv_version", Bm = ".backend_venv_version";
let ho = !1;
function vo(e) {
  if (!S.isPackaged || ho) return;
  ho = !0;
  const n = Zs("uv"), t = Bt(), i = y.join(t, "uv.lock");
  if (!n || !x.existsSync(i) || !x.existsSync(y.join(t, "pyproject.toml")))
    return;
  const a = on(), o = {
    ...process.env,
    UV_PROJECT_ENVIRONMENT: e,
    UV_PYTHON_INSTALL_DIR: a || nn("uv_python"),
    UV_TOOL_DIR: nn("uv_tool"),
    UV_HTTP_TIMEOUT: "300"
  }, r = Intl.DateTimeFormat().resolvedOptions().timeZone === "Asia/Shanghai" ? [
    "sync",
    "--no-dev",
    "--default-index",
    "https://mirrors.aliyun.com/pypi/simple/",
    "--index",
    "https://pypi.org/simple/"
  ] : ["sync", "--no-dev"];
  c.info(
    "[VENV] Starting background uv sync to install optional deps (e.g. yt_dlp); app will not wait."
  );
  const l = ce(n, r, {
    cwd: t,
    env: o,
    stdio: "ignore",
    detached: !0
  });
  l.unref(), l.on("error", (u) => {
    c.warn(`[VENV] Background uv sync error: ${u.message}`);
  }), l.on("exit", (u) => {
    u === 0 ? c.info("[VENV] Background uv sync completed") : c.warn(
      `[VENV] Background uv sync exited with code ${u} (optional deps may be missing)`
    );
  });
}
function Vm(e) {
  if (!S.isPackaged) return;
  const n = y.join(process.resourcesPath, "prebuilt"), t = y.join(n, "venv"), i = y.join(n, "uv_python");
  if (!x.existsSync(t) || !x.existsSync(y.join(t, "pyvenv.cfg")))
    return;
  const a = t, o = y.join(ne.homedir(), ".eigent", "venvs"), s = y.join(o, `backend-${e}`), r = y.join(s, "pyvenv.cfg"), l = y.join(o, Bm), u = y.join(ne.homedir(), ".eigent", "uv_python");
  if (!x.existsSync(u) && x.existsSync(i))
    try {
      x.mkdirSync(y.dirname(u), { recursive: !0 }), x.symlinkSync(i, u), c.info(`[VENV] Created uv_python symlink: ${u}`);
    } catch (p) {
      c.warn(`[VENV] Failed to create uv_python symlink: ${p}`);
    }
  if (x.existsSync(r) && (x.existsSync(l) ? x.readFileSync(l, "utf-8").trim() : null) === e) {
    c.info(
      `[VENV] Backend venv already at ${s} (v${e})`
    ), vo(s);
    return;
  }
  c.info(`[VENV] Copying prebuilt backend venv to ${s}...`);
  try {
    if (x.mkdirSync(o, { recursive: !0 }), x.existsSync(s) && x.rmSync(s, { recursive: !0, force: !0 }), x.cpSync(a, s, {
      recursive: !0,
      verbatimSymlinks: !0
    }), zt(r), Mt(s), Wt(s), process.platform === "darwin")
      try {
        No(`xattr -cr "${s}"`, { stdio: "ignore" });
      } catch {
      }
    x.writeFileSync(l, e, "utf-8"), c.info("[VENV] Backend venv copied successfully"), vo(s);
  } catch (p) {
    c.error(`[VENV] Failed to copy backend venv: ${p}`);
  }
}
function zm(e) {
  if (!S.isPackaged) return;
  const n = y.join(process.resourcesPath, "prebuilt"), t = y.join(n, "terminal_venv"), i = y.join(n, "uv_python");
  if (!x.existsSync(t)) return;
  const a = y.join(
    t,
    ".packages_installed"
  );
  if (!x.existsSync(a)) return;
  const o = y.join(ne.homedir(), ".eigent", "venvs"), s = y.join(o, `terminal_base-${e}`), r = y.join(s, ".packages_installed"), l = y.join(o, Um), u = y.join(ne.homedir(), ".eigent", "uv_python");
  if (!x.existsSync(u) && x.existsSync(i))
    try {
      x.mkdirSync(y.dirname(u), { recursive: !0 }), x.symlinkSync(i, u), c.info(`[VENV] Created uv_python symlink: ${u}`);
    } catch (p) {
      c.warn(`[VENV] Failed to create uv_python symlink: ${p}`);
    }
  if (x.existsSync(r) && (x.existsSync(l) ? x.readFileSync(l, "utf-8").trim() : null) === e) {
    c.info(
      `[VENV] Terminal venv already at ${s} (v${e})`
    );
    return;
  }
  c.info(`[VENV] Copying prebuilt terminal venv to ${s}...`);
  try {
    if (x.mkdirSync(o, { recursive: !0 }), x.existsSync(s) && x.rmSync(s, { recursive: !0, force: !0 }), x.cpSync(t, s, {
      recursive: !0,
      verbatimSymlinks: !0
    }), zt(y.join(s, "pyvenv.cfg")), Mt(s), Wt(s), process.platform === "darwin")
      try {
        No(`xattr -cr "${s}"`, { stdio: "ignore" });
      } catch {
      }
    x.writeFileSync(l, e, "utf-8"), c.info("[VENV] Terminal venv copied successfully");
  } catch (p) {
    c.error(`[VENV] Failed to copy terminal venv: ${p}`);
  }
}
function tr() {
  if (!S.isPackaged)
    return null;
  const e = y.join(
    process.resourcesPath,
    "prebuilt",
    "terminal_venv"
  );
  if (!x.existsSync(e))
    return null;
  const n = y.join(e, "pyvenv.cfg"), t = y.join(
    e,
    ".packages_installed"
  );
  if (!x.existsSync(n) || !x.existsSync(t))
    return null;
  const i = y.join(
    process.resourcesPath,
    "prebuilt",
    ".terminal_venv_fixed"
  ), a = S.getVersion();
  (!x.existsSync(i) || x.readFileSync(i, "utf-8").trim() !== a) && (zt(n), Wt(e), Mt(e), x.writeFileSync(i, a, "utf-8"));
  const s = Jn(e);
  if (x.existsSync(s))
    return e;
  const r = nr();
  if (r && x.existsSync(r))
    try {
      const l = y.join(
        e,
        process.platform === "win32" ? "Scripts" : "bin"
      );
      x.existsSync(l) || x.mkdirSync(l, { recursive: !0 }), x.existsSync(s) && x.unlinkSync(s);
      const u = y.relative(l, r);
      return x.symlinkSync(u, s), c.info(
        `[VENV] Fixed terminal venv Python symlink: ${s} -> ${r}`
      ), e;
    } catch (l) {
      c.warn(`[VENV] Failed to fix terminal venv Python symlink: ${l}`);
    }
  return c.warn(
    "[VENV] Prebuilt terminal venv Python missing, falling back to user venv"
  ), null;
}
function Jn(e) {
  return process.platform === "win32" ? y.join(e, "Scripts", "python.exe") : y.join(e, "bin", "python");
}
function Mm(e) {
  if (!S.isPackaged) {
    const s = y.join(
      ne.homedir(),
      ".eigent",
      "venvs",
      `backend-${e}`
    ), r = y.join(s, "pyvenv.cfg");
    return {
      exists: x.existsSync(r),
      path: s
    };
  }
  const n = y.join(process.resourcesPath, "prebuilt"), t = y.join(n, "venv"), i = y.join(t, "pyvenv.cfg");
  if (x.existsSync(t) && x.existsSync(i))
    return { exists: !0, path: t };
  const a = y.join(
    ne.homedir(),
    ".eigent",
    "venvs",
    `backend-${e}`
  ), o = y.join(a, "pyvenv.cfg");
  return {
    exists: x.existsSync(o),
    path: a
  };
}
function pa(e) {
  if (S.isPackaged) {
    Vm(e);
    const i = y.join(
      ne.homedir(),
      ".eigent",
      "venvs",
      `backend-${e}`
    ), a = y.join(i, "pyvenv.cfg");
    if (x.existsSync(a))
      return i;
    const o = Rm();
    if (o)
      return o;
  }
  const n = y.join(
    ne.homedir(),
    ".eigent",
    "venvs",
    `backend-${e}`
  ), t = y.dirname(n);
  return x.existsSync(t) || x.mkdirSync(t, { recursive: !0 }), n;
}
function Wm(e) {
  const n = Jn(e);
  if (!x.existsSync(n)) return null;
  const t = y.join(ne.homedir(), ".eigent", "bin");
  x.mkdirSync(t, { recursive: !0 });
  const i = `wrapper:${n}`, a = y.join(t, ".npm_wrapper_version"), o = x.existsSync(a) ? x.readFileSync(a, "utf-8").trim() : "", s = y.join(
    t,
    process.platform === "win32" ? "npm.cmd" : "npm"
  ), r = y.join(
    t,
    process.platform === "win32" ? "npx.cmd" : "npx"
  );
  if (o !== i || !x.existsSync(s) || !x.existsSync(r) || process.platform !== "win32" && x.existsSync(s) && !x.readFileSync(s, "utf-8").startsWith(`#!${n}`))
    try {
      if (process.platform === "win32") {
        const u = `@echo off
"${n.replace(/\//g, "\\")}" -c "import sys; from nodejs_wheel import npm; sys.exit(npm(sys.argv[1:]))" %*
`, p = `@echo off
"${n.replace(/\//g, "\\")}" -c "import sys; from nodejs_wheel import npx; sys.exit(npx(sys.argv[1:]))" %*
`;
        x.writeFileSync(s, u, "utf-8"), x.writeFileSync(r, p, "utf-8");
      } else {
        const u = `#!${n}
`, p = u + `import sys
from nodejs_wheel import npm
sys.exit(npm(sys.argv[1:]))
`, d = u + `import sys
from nodejs_wheel import npx
sys.exit(npx(sys.argv[1:]))
`;
        x.writeFileSync(s, p, "utf-8"), x.writeFileSync(r, d, "utf-8"), x.chmodSync(s, 493), x.chmodSync(r, 493);
      }
      x.writeFileSync(a, i, "utf-8"), c.info(`[VENV] Created npm/npx wrappers at ${t}`);
    } catch (u) {
      return c.warn(`[VENV] Failed to create npm wrappers: ${u}`), null;
    }
  return t;
}
function Hm(e) {
  const n = Wm(e);
  if (n) {
    const t = y.join(
      n,
      process.platform === "win32" ? "npm.cmd" : "npm"
    ), i = y.join(
      n,
      process.platform === "win32" ? "npx.cmd" : "npx"
    );
    if (x.existsSync(t) && x.existsSync(i))
      return n;
  }
  return ir(e);
}
function ir(e) {
  try {
    const n = y.join(e, "lib");
    if (!x.existsSync(n)) return null;
    const t = x.readdirSync(n).filter((i) => i.startsWith("python"));
    if (t.length === 0) return null;
    for (const i of t) {
      const a = y.join(n, i, "site-packages"), o = y.join(a, "nodejs_wheel", "bin"), s = y.join(
        o,
        process.platform === "win32" ? "node.exe" : "node"
      );
      if (x.existsSync(s))
        return o;
    }
  } catch {
  }
  return null;
}
function qm() {
  return y.join(ne.homedir(), ".eigent", "venvs");
}
const xo = [
  "pandas",
  "numpy",
  "matplotlib",
  "requests",
  "openpyxl",
  "beautifulsoup4",
  "pillow",
  "plotly"
];
function Gm(e) {
  if (S.isPackaged) {
    const i = tr();
    if (i)
      return i;
  }
  const n = y.join(
    ne.homedir(),
    ".eigent",
    "venvs",
    `terminal_base-${e}`
  ), t = y.dirname(n);
  return x.existsSync(t) || x.mkdirSync(t, { recursive: !0 }), n;
}
async function yo(e) {
  const n = qm();
  if (!x.existsSync(n))
    return;
  const t = [
    { prefix: "backend-", regex: /^backend-(.+)$/ },
    { prefix: "terminal_base-", regex: /^terminal_base-(.+)$/ }
  ];
  try {
    const i = x.readdirSync(n, { withFileTypes: !0 });
    for (const a of i)
      if (a.isDirectory()) {
        for (const o of t)
          if (a.name.startsWith(o.prefix)) {
            const s = a.name.match(o.regex);
            if (s && s[1] !== e) {
              const r = y.join(n, a.name);
              console.log(`Cleaning up old venv: ${r}`);
              try {
                x.rmSync(r, { recursive: !0, force: !0 }), console.log(`Successfully removed old venv: ${a.name}`);
              } catch (l) {
                console.error(`Failed to remove old venv ${a.name}:`, l);
              }
            }
            break;
          }
      }
  } catch (i) {
    console.error("Error during venv cleanup:", i);
  }
}
async function We(e) {
  const n = await Vt(e);
  return x.existsSync(n);
}
function on() {
  if (!S.isPackaged)
    return null;
  const e = y.join(
    process.resourcesPath,
    "prebuilt",
    "uv_python"
  );
  return x.existsSync(e) ? (c.info(`[VENV] Using prebuilt Python: ${e}`), e) : null;
}
function ua(e) {
  return {
    UV_PYTHON_INSTALL_DIR: on() || nn("uv_python"),
    UV_TOOL_DIR: nn("uv_tool"),
    UV_PROJECT_ENVIRONMENT: pa(e),
    UV_HTTP_TIMEOUT: "300"
  };
}
async function go(e) {
  const n = process.platform;
  try {
    n === "win32" ? await new Promise((t, i) => {
      const a = ce("taskkill", ["/F", "/IM", `${e}.exe`]);
      a.on("close", (o) => {
        o === 0 || o === 128 ? t() : i(new Error(`taskkill exited with code ${o}`));
      }), a.on("error", i);
    }) : await new Promise((t, i) => {
      const a = ce("pkill", ["-9", e]);
      a.on("close", (o) => {
        o === 0 || o === 1 ? t() : i(new Error(`pkill exited with code ${o}`));
      }), a.on("error", i);
    });
  } catch (t) {
    c.warn(`Failed to kill process ${e}:`, t);
  }
}
const Ve = Gr(oc), Jm = "https://dev.eigent.ai", vi = 5 * 60 * 1e3, bo = 1e3, Km = 1e3, Xm = 2e3;
function st(e, n) {
  try {
    if (!x.existsSync(e)) return;
    const a = x.readFileSync(e, "utf-8").split(/\r?\n/).find((r) => {
      let l = r.trim();
      return !l || l.startsWith("#") ? !1 : (l.startsWith("export ") && (l = l.slice(7).trim()), l.startsWith(`${n}=`));
    });
    if (!a) return;
    let o = a.trim();
    o.startsWith("export ") && (o = o.slice(7).trim());
    let s = o.slice(n.length + 1).trim();
    return (s.startsWith('"') && s.endsWith('"') || s.startsWith("'") && s.endsWith("'")) && (s = s.slice(1, -1)), s;
  } catch (t) {
    c.warn(`Failed to read ${n} from ${e}:`, t);
    return;
  }
}
function wo(e) {
  if (!e) return;
  const n = e.trim().replace(/\/+$/, "");
  if (n)
    return n.replace(/\/api\/v[12]$/i, "");
}
function Ym() {
  const e = tn.getAllWindows();
  return e.length > 0 ? e[0] : null;
}
async function ar() {
  return new Promise(async (e, n) => {
    if (!await We("uv")) {
      e({ success: !1, message: "uv doesn't exist" });
      return;
    }
    if (!await We("bun")) {
      e({ success: !1, message: "Bun doesn't exist" });
      return;
    }
    e({ success: !0, message: "Tools exist already" });
  });
}
async function Qm(e, n = {}) {
  console.log("start fastapi");
  const t = await Vt("uv"), i = Bt(), a = S.getPath("userData"), o = S.getVersion(), s = pa(o);
  console.log("userData", a), console.log("Using venv path:", s);
  let r;
  const l = y.join(a, "port.txt");
  x.existsSync(l) && (r = parseInt(x.readFileSync(l, "utf-8")), c.info(`Found port from file: ${r}`), await An(r));
  try {
    r = await jt(5001), x.writeFileSync(l, r.toString()), c.info(`Found available port: ${r}`);
  } catch (I) {
    c.error("Failed to find available port, attempting cleanup...", I);
    for (let T = 5001; T <= 5050; T++)
      await An(T);
    r = await jt(5001);
  }
  e && e(r);
  const u = y.join(s, ".npm-cache");
  x.existsSync(u) || x.mkdirSync(u, { recursive: !0 });
  const p = ua(o), d = y.join(ne.homedir(), ".eigent", ".env"), m = ca("HTTP_PROXY"), h = m ? {
    HTTP_PROXY: m,
    HTTPS_PROXY: m,
    http_proxy: m,
    https_proxy: m
  } : {};
  m && c.info(
    `[BACKEND] Proxy configured for backend: ${la(m)}`
  );
  const g = process.env.VITE_USE_LOCAL_PROXY === "true", _ = process.env.VITE_PROXY_URL;
  let w, k = "default";
  g && (w = wo(_), w ? k = "process.env VITE_*" : c.warn(
    "VITE_USE_LOCAL_PROXY is true but VITE_PROXY_URL is empty or invalid, ignoring"
  ));
  const E = y.join(S.getAppPath(), ".env.development");
  if (!w && x.existsSync(E)) {
    const I = st(E, "VITE_USE_LOCAL_PROXY") === "true", T = st(E, "VITE_PROXY_URL");
    I && (w = wo(T), w ? k = `dev env file (${E})` : c.warn(
      `VITE_USE_LOCAL_PROXY is true in ${E} but VITE_PROXY_URL is empty or invalid, ignoring`
    ));
  }
  if (!w && x.existsSync(E)) {
    const I = st(E, "SERVER_URL");
    I && (w = I, k = `dev env file SERVER_URL (${E})`);
  }
  if (!w && process.env.SERVER_URL && (w = process.env.SERVER_URL, k = "process.env SERVER_URL"), !w) {
    const I = st(d, "SERVER_URL");
    I && (w = I, k = `global env file (${d})`);
  }
  const C = w || Jm;
  c.info(
    `Backend SERVER_URL resolved to: ${C} (source: ${k})`
  ), zm(o);
  const R = Hm(s), W = ir(s), ve = process.env.PATH || "", Se = [];
  R && Se.push(R), W && W !== R && Se.push(W);
  const bn = Se.length > 0 ? Se.join(y.delimiter) + y.delimiter + ve : ve, j = {
    ...process.env,
    // CYNORA: F2.1 — the local runtime authenticates to the brain with the
    // desk's own session token (CynoraAuth's fallback credential), so the
    // renderer never has to forward one to localhost.
    ...Wc(),
    ...p,
    ...h,
    SERVER_URL: C,
    EIGENT_RUNTIME: "electron",
    PYTHONIOENCODING: "utf-8",
    PYTHONUNBUFFERED: "1",
    npm_config_cache: u,
    PATH: bn,
    ...n
  }, F = (I) => {
    if (!I) return;
    const T = I.toString().trimEnd();
    T.toLowerCase().includes("error") || T.toLowerCase().includes("traceback") ? c.error(`BACKEND: ${T}`) : T.toLowerCase().includes("warn") || (T.includes("DEBUG") ? c.debug(`BACKEND: ${T}`) : c.info(`BACKEND: ${T}`));
  }, O = Jn(s), Y = x.existsSync(y.join(s, "pyvenv.cfg")), J = S.isPackaged || Y;
  return new Promise(async (I, T) => {
    const z = J ? `${O} -m uvicorn main:api --port ${r} --loop asyncio` : `${t} run python -m uvicorn main:api --port ${r} --loop asyncio`;
    c.info(`Spawning backend process: ${z}`), c.info(`Backend working directory: ${i}`);
    try {
      const N = J ? `"${O}" -c "print('Python OK')"` : `"${t}" run python -c "print('Python OK')"`, { stdout: X } = await Ve(N, {
        cwd: i,
        env: j
      });
      c.info(`Python test output: ${X.trim()}`);
    } catch (N) {
      c.warn(`Pre-flight check failed, attempting repair: ${N}`);
      try {
        c.info("Attempting to repair environment..."), c.info("Cleaning up stale processes and locks..."), await go("uv"), await go("python");
        try {
          const xe = y.join(nn("uv_python"), ".lock");
          x.existsSync(xe) && x.unlinkSync(xe);
        } catch (xe) {
          c.warn(`Failed to remove lock file: ${xe}`);
        }
        const X = on();
        try {
          const xe = nn("uv_python");
          x.existsSync(xe) && xe !== X ? (c.info(
            `Removing potentially corrupted Python cache: ${xe}`
          ), x.rmSync(xe, { recursive: !0, force: !0 })) : X && c.info(`Preserving bundled Python at: ${X}`);
        } catch (xe) {
          c.warn(`Failed to remove Python cache: ${xe}`);
        }
        try {
          x.existsSync(s) && (c.info(`Removing potentially corrupted venv: ${s}`), x.rmSync(s, { recursive: !0, force: !0 }));
        } catch (xe) {
          c.warn(`Failed to remove venv: ${xe}`);
        }
        const Sn = Intl.DateTimeFormat().resolvedOptions().timeZone === "Asia/Shanghai" ? [
          "--default-index",
          "https://mirrors.aliyun.com/pypi/simple/",
          "--index",
          "https://pypi.org/simple/"
        ] : [];
        c.info("Step 1: Ensuring Python is installed..."), await Ve(`${t} python install 3.11`, {
          cwd: i,
          env: j
        }), c.info("Step 2: Syncing dependencies...");
        const kn = ["sync", "--no-dev", ...Sn];
        await Ve(`${t} ${kn.join(" ")}`, {
          cwd: i,
          env: j
        });
        const Rr = J ? `"${O}" -c "print('Python OK')"` : `"${t}" run python -c "print('Python OK')"`, { stdout: Ur } = await Ve(Rr, {
          cwd: i,
          env: j
        });
        c.info(`Python test output after repair: ${Ur.trim()}`);
      } catch (X) {
        c.error(`Repair failed: ${X}`), T(
          new Error(
            `Backend environment check failed: ${N}
Repair failed: ${X}`
          )
        );
        return;
      }
    }
    const $ = J ? ce(
      O,
      [
        "-m",
        "uvicorn",
        "main:api",
        "--port",
        r.toString(),
        "--loop",
        "asyncio"
      ],
      {
        cwd: i,
        env: j,
        detached: process.platform !== "win32",
        stdio: ["ignore", "ignore", "pipe"]
      }
    ) : ce(
      t,
      [
        "run",
        "python",
        "-m",
        "uvicorn",
        "main:api",
        "--port",
        r.toString(),
        "--loop",
        "asyncio"
      ],
      {
        cwd: i,
        env: j,
        detached: process.platform !== "win32",
        stdio: ["ignore", "ignore", "pipe"]
      }
    );
    c.info(`Backend process spawned with PID: ${$.pid}`), setTimeout(() => {
      $.killed ? c.error("Backend process was killed immediately after spawn") : $.pid ? c.info(
        `Backend process still running after 1s with PID ${$.pid}`
      ) : c.error("Backend process has no PID");
    }, 1e3);
    let U = !1, D = null;
    const Le = setTimeout(() => {
      U || (U = !0, D && clearInterval(D), wn($), T(
        new Error(
          `Backend failed to start within ${Math.round(
            vi / 1e3
          )} seconds`
        )
      ));
    }, vi), Jt = setTimeout(() => {
      U || (c.info("Starting backend health check polling..."), Fr());
    }, Xm), wn = (N) => {
      if (!(!N || !N.pid)) {
        c.info(`Killing backend process ${N.pid} and its children...`);
        try {
          if (process.platform === "win32")
            ce("taskkill", ["/pid", N.pid.toString(), "/T", "/F"]);
          else
            try {
              process.kill(-N.pid, "SIGTERM"), setTimeout(() => {
                try {
                  process.kill(-N.pid, "SIGKILL");
                } catch {
                }
              }, 1e3);
            } catch (X) {
              c.error(`Failed to kill process group: ${X}`), N.kill("SIGKILL");
            }
        } catch (X) {
          c.error(`Failed to kill backend process: ${X}`);
        }
      }
    }, Fr = () => {
      let N = 0;
      const X = Math.ceil(
        vi / bo
      );
      D = setInterval(() => {
        N++;
        const Kt = `http://127.0.0.1:${r}/health`;
        c.debug(
          `Health check attempt ${N}/${X}: ${Kt}`
        );
        const Sn = Jr.get(
          Kt,
          { timeout: Km },
          (kn) => {
            kn.statusCode === 200 ? (c.info(
              `Backend health check passed after ${N} attempts`
            ), U = !0, clearTimeout(Le), D && clearInterval(D), I($)) : N >= X && (c.error(
              `Backend health check failed after ${N} attempts with status ${kn.statusCode}`
            ), U = !0, clearTimeout(Le), D && clearInterval(D), wn($), T(
              new Error(
                `Backend health check failed: HTTP ${kn.statusCode}`
              )
            ));
          }
        );
        Sn.on("error", () => {
          N >= X && (c.error(
            `Backend health check failed after ${N} attempts: unable to connect`
          ), U = !0, clearTimeout(Le), D && clearInterval(D), wn($), T(new Error("Backend health check failed: unable to connect")));
        }), Sn.on("timeout", () => {
          Sn.destroy(), N >= X && (c.error(
            `Backend health check timed out after ${N} attempts`
          ), U = !0, clearTimeout(Le), D && clearInterval(D), wn($), T(new Error("Backend health check timed out")));
        });
      }, bo);
    };
    $.stderr.on("data", (N) => {
      F(N), (N.toString().includes("Address already in use") || N.toString().includes("bind() failed")) && (U || (U = !0, clearTimeout(Le), clearTimeout(Jt), D && clearInterval(D), wn($), T(new Error(`Port ${r} is already in use`))));
    }), $.on("error", (N) => {
      c.error(`Backend process error: ${N.message}`), U || (U = !0, clearTimeout(Le), clearTimeout(Jt), D && clearInterval(D), T(new Error(`Failed to spawn backend process: ${N.message}`)));
    }), $.on("close", async (N, X) => {
      c.info(`Backend process closed with code ${N}, signal ${X}`), clearTimeout(Le), clearTimeout(Jt), D && clearInterval(D), U || (c.info(`Backend exited before ready, cleaning up port ${r}...`), await An(r), T(new Error(`Backend exited prematurely with code ${N}`)));
    });
  });
}
function or(e) {
  return new Promise((n) => {
    const t = Sa.createServer(), i = setTimeout(() => {
      t.close(), n(!1);
    }, 1e3);
    t.once("error", (a) => {
      if (clearTimeout(i), a.code === "EADDRINUSE") {
        const o = new Sa.Socket();
        o.setTimeout(500), o.once("connect", () => {
          o.destroy(), n(!1);
        }), o.once("error", () => {
          o.destroy(), n(!1);
        }), o.once("timeout", () => {
          o.destroy(), n(!1);
        }), o.connect(e, "127.0.0.1");
      } else
        n(!1);
    }), t.once("listening", () => {
      clearTimeout(i), t.close(() => {
        console.log("try port", e), n(!0);
      });
    }), t.listen({ port: e, host: "127.0.0.1", exclusive: !0 });
  });
}
async function An(e) {
  try {
    const n = process.platform;
    if (n === "win32") {
      const { stdout: t } = await Ve(
        `netstat -ano | findstr LISTENING | findstr :${e}`
      ), i = t.trim().split(/\r?\n/).filter(Boolean);
      if (i.length === 0)
        return console.log(`no process listen on port ${e}`), !0;
      const a = i[0].trim().split(/\s+/).pop();
      if (!a || isNaN(Number(a)))
        return console.log(`Invalid PID extracted for port ${e}: ${a}`), !1;
      console.log(`Killing PID: ${a}`), await Ve(`taskkill /F /PID ${a}`);
    } else n === "darwin" ? await Ve(`lsof -ti:${e} | xargs kill -9 2>/dev/null || true`) : await Ve(`fuser -k ${e}/tcp 2>/dev/null || true`);
    return await new Promise((t) => setTimeout(t, 500)), await or(e);
  } catch (n) {
    return c.error(`Failed to kill process on port ${e}:`, n), !1;
  }
}
async function jt(e, n = 50) {
  const t = /* @__PURE__ */ new Set(), i = async (a) => t.has(a) ? null : (t.add(a), await or(a) || await An(a) ? a : null);
  for (let a = 0; a < n; a++) {
    const o = e + a, s = await i(o);
    if (s) return s;
  }
  throw new Error(
    `No available port found in range ${e} ~ ${e + n - 1}`
  );
}
function Q(e, n) {
  const t = Ym();
  return t && !t.isDestroyed() ? (t.webContents.send(e, n), !0) : (c.warn(
    `[WEBCONTENTS SEND] Cannot send message to main window: ${e}`,
    n
  ), !1);
}
const Zm = S.getPath("userData"), xi = f.join(Zm, "version.txt"), sr = async ({
  win: e,
  forceInstall: n = !1
}) => {
  const t = S.getVersion();
  let i = "";
  const a = () => {
    if (!S.isPackaged)
      return !1;
    const s = f.join(process.resourcesPath, "prebuilt", "bin"), r = f.join(process.resourcesPath, "prebuilt"), l = f.join(r, "venv"), u = f.join(
      s,
      process.platform === "win32" ? "uv.exe" : "uv"
    ), p = f.join(
      s,
      process.platform === "win32" ? "bun.exe" : "bun"
    ), d = f.join(l, "pyvenv.cfg"), m = v.existsSync(u) && v.existsSync(p), h = v.existsSync(d);
    return m && h ? (c.info(
      "[DEPS INSTALL] Prebuilt dependencies found, skipping installation"
    ), !0) : !1;
  }, o = {
    getSavedVersion: () => {
      const s = v.existsSync(xi);
      return s ? (c.info("[DEPS INSTALL] start check version", { currentVersion: t }), i = v.readFileSync(xi, "utf-8").trim(), c.info("[DEPS INSTALL] read saved version", { savedVersion: i })) : c.info("[DEPS INSTALL] version file not exist, will create new file"), s;
    },
    handleUpdateNotification: (s) => {
      e && !e.isDestroyed() ? e.webContents.send("update-notification", {
        type: "version-update",
        currentVersion: t,
        previousVersion: s ? i : "none",
        reason: s ? "version not match" : "version file not exist"
      }) : c.warn(
        "[DEPS INSTALL] Cannot send update notification - window not available"
      );
    },
    createVersionFile: () => {
      v.writeFileSync(xi, t), c.info("[DEPS INSTALL] version file updated", { currentVersion: t });
    }
  };
  return new Promise(async (s, r) => {
    try {
      if (a()) {
        c.info(
          "[DEPS INSTALL] Using prebuilt dependencies, creating version file"
        ), o.createVersionFile();
        const m = tr();
        if (m)
          c.info(
            "[DEPS INSTALL] Using prebuilt terminal venv:",
            m
          );
        else {
          c.info(
            "[DEPS INSTALL] Creating terminal base venv (not prebuilt)..."
          );
          try {
            Qe = await Vt("uv");
            const h = await Fi(t);
            h.success ? c.info(
              "[DEPS INSTALL] Terminal base venv created successfully"
            ) : c.warn(
              "[DEPS INSTALL] Terminal base venv installation failed, but continuing...",
              h.message
            );
          } catch (h) {
            c.warn(
              "[DEPS INSTALL] Failed to create terminal base venv:",
              h
            );
          }
        }
        s({ message: "Using prebuilt dependencies", success: !0 });
        return;
      }
      S.isPackaged && (c.info(
        "[CACHE CLEANUP] Production environment detected, cleaning cache before dependency check..."
      ), af());
      const l = o.getSavedVersion(), u = await We("uv"), p = await We("bun"), d = !u || !p;
      if (n || !l || i !== t || d) {
        d ? c.info(
          "[DEPS INSTALL] Command tools missing, starting installation...",
          {
            uvExists: u,
            bunExists: p
          }
        ) : c.info(
          "[DEPS INSTALL] version changed, prepare to reinstall uv dependencies...",
          {
            currentVersion: t,
            savedVersion: l ? i : "none",
            reason: l ? "version not match" : "version file not exist"
          }
        ), o.handleUpdateNotification(l);
        const m = await sf(t);
        if (!m.success) {
          c.error(" install dependencies failed"), s({
            message: `Install dependencies failed, msg ${m.message}`,
            success: !1
          });
          return;
        }
        o.createVersionFile(), s({
          message: "Dependencies installed successfully after update",
          success: !0
        }), c.info("[DEPS INSTALL] install dependencies complete");
        return;
      } else {
        c.info(
          "[DEPS INSTALL] version not changed and tools installed, skip install dependencies",
          { currentVersion: t }
        ), s({
          message: "Version not changed and tools installed, skipped installation",
          success: !0
        });
        return;
      }
    } catch (l) {
      c.error(" check version and install dependencies error:", l), s({ message: `Error checking version: ${l}`, success: !1 });
      return;
    }
  });
};
async function ef() {
  try {
    const e = async (i, a) => {
      if (await We(i))
        return { message: `${i} already installed`, success: !0 };
      console.log(`start install ${i}`);
      try {
        if (await Im(a), await We(i))
          return Q("install-dependencies-log", {
            type: "stdout",
            data: `${i} installed successfully`
          }), {
            message: `${i} installed successfully`,
            success: !0
          };
        {
          const s = `${i} installation failed: binary not found after installation`;
          return Q("install-dependencies-complete", {
            success: !1,
            code: 2,
            error: s
          }), {
            message: s,
            success: !1
          };
        }
      } catch (o) {
        const s = `${i} installation failed: ${o instanceof Error ? o.message : String(o)}`;
        return Q("install-dependencies-complete", {
          success: !1,
          code: 2,
          error: s
        }), {
          message: s,
          success: !1
        };
      }
    }, n = await e("uv", "install-uv.js");
    if (!n.success)
      return { message: n.message, success: !1 };
    const t = await e("bun", "install-bun.js");
    return t.success ? { message: "Command tools installed successfully", success: !0 } : { message: t.message, success: !1 };
  } catch (e) {
    const n = `Command tool installation failed: ${e}`;
    return c.error(
      "[DEPS INSTALL] Exception during command tool installation:",
      e
    ), Q("install-dependencies-complete", {
      success: !1,
      code: 2,
      error: n
    }), { message: n, success: !1 };
  }
}
let Qe;
const $e = Bt();
v.existsSync($e) || (c.info(`Creating backend directory: ${$e}`), v.mkdirSync($e, { recursive: !0 }));
const vt = f.join($e, "uv_installing.lock"), rr = f.join($e, "uv_installed.lock"), nf = [
  "--default-index",
  "https://mirrors.aliyun.com/pypi/simple/"
];
async function tf() {
  try {
    const e = v.existsSync(vt), n = v.existsSync(rr);
    return {
      isInstalling: e,
      hasLockFile: e || n,
      installedExists: n
    };
  } catch (e) {
    return console.error(
      "[getInstallationStatus] Error checking installation status:",
      e
    ), {
      isInstalling: !1,
      hasLockFile: !1,
      installedExists: !1
    };
  }
}
class xt {
  constructor(n, t) {
    ke(this, "node_process");
    ke(this, "version");
    console.log("start install dependencies", n, "version:", t), this.version = t, this.node_process = ce(
      Qe,
      [
        "sync",
        "--no-dev",
        "--cache-dir",
        nn("uv_cache"),
        ...n
      ],
      {
        cwd: $e,
        env: {
          ...process.env,
          ...ua(t)
        }
      }
    );
  }
  /**Display filtered logs based on severity */
  displayFilteredLogs(n) {
    if (!n) return;
    const t = n.toString().trimEnd();
    t.toLowerCase().includes("error") || t.toLowerCase().includes("traceback") ? (c.error(`BACKEND: [DEPS INSTALL] ${t}`), Q("install-dependencies-log", {
      type: "stderr",
      data: n.toString()
    })) : (c.info(`BACKEND: [DEPS INSTALL] ${t}`), Q("install-dependencies-log", {
      type: "stdout",
      data: n.toString()
    }));
  }
  /**Handle stdout data */
  onStdout() {
    this.node_process.stdout.on("data", (n) => {
      this.displayFilteredLogs(n);
    });
  }
  /**Handle stderr data */
  onStderr() {
    this.node_process.stderr.on("data", (n) => {
      this.displayFilteredLogs(n);
    });
  }
  /**Handle process close event */
  onClose(n) {
    this.node_process.on("close", n);
  }
  /**
   * Set installing Lock Path
   * Creates uv_installing.lock file to indicate installation in progress
   * Creates backend directory if not exists
   */
  static setLockPath() {
    v.existsSync($e) || v.mkdirSync($e, { recursive: !0 }), v.writeFileSync(vt, "");
  }
  /**Clean installing Lock Path */
  static cleanLockPath() {
    v.existsSync(vt) && v.unlinkSync(vt);
  }
}
function af() {
  try {
    const e = f.join(Z.homedir(), ".eigent", "cache");
    if (!v.existsSync(e)) {
      c.info(
        "[CACHE CLEANUP] Cache directory does not exist, nothing to clean"
      );
      return;
    }
    c.info("[CACHE CLEANUP] Cleaning cache directory:", e), v.rmSync(e, { recursive: !0, force: !0 }), c.info("[CACHE CLEANUP] Cache directory cleaned successfully"), v.mkdirSync(e, { recursive: !0 }), c.info("[CACHE CLEANUP] Empty cache directory recreated");
  } catch (e) {
    c.error("[CACHE CLEANUP] Failed to clean cache directory:", e);
  }
}
const yi = (e, n) => {
  const t = new xt(e, n);
  return new Promise((i, a) => {
    try {
      t.onStdout(), t.onStderr(), t.onClose((o) => {
        console.log("install dependencies end", o === 0), xt.cleanLockPath(), i({
          message: o === 0 ? "Installation completed successfully" : `Installation failed with code ${o}`,
          success: o === 0
        });
      });
    } catch (o) {
      c.error("run install failed", o), xt.cleanLockPath(), a({ message: `Installation failed: ${o}`, success: !1 });
    }
  });
};
function of() {
  const e = on();
  if (!e)
    return null;
  const n = [];
  n.push(
    f.join(e, "install", "bin", "python"),
    f.join(e, "install", "python.exe"),
    f.join(e, "bin", "python"),
    f.join(e, "python.exe")
  );
  try {
    if (v.existsSync(e)) {
      const t = v.readdirSync(e, {
        withFileTypes: !0
      });
      for (const i of t)
        if (i.isDirectory() && i.name.startsWith("cpython-")) {
          const a = f.join(e, i.name);
          n.push(
            f.join(a, "install", "bin", "python"),
            f.join(a, "install", "python.exe"),
            f.join(a, "bin", "python"),
            f.join(a, "python.exe")
          );
        }
    }
  } catch (t) {
    c.warn("[DEPS INSTALL] Error searching for prebuilt Python:", t);
  }
  for (const t of n)
    if (v.existsSync(t))
      return c.info(
        `[DEPS INSTALL] Found prebuilt Python executable: ${t}`
      ), t;
  return c.info(
    "[DEPS INSTALL] Prebuilt Python directory found but executable not found, will use UV_PYTHON_INSTALL_DIR"
  ), null;
}
async function Fi(e) {
  const n = Gm(e), t = process.platform === "win32" ? f.join(n, "Scripts", "python.exe") : f.join(n, "bin", "python"), i = f.join(n, ".packages_installed");
  if (v.existsSync(t) && v.existsSync(i))
    return c.info(
      "[DEPS INSTALL] Terminal base venv already exists with packages, skipping creation"
    ), { message: "Terminal base venv already exists", success: !0 };
  const a = v.existsSync(t) && !v.existsSync(i);
  a ? c.info(
    "[DEPS INSTALL] Terminal venv exists but packages not installed, installing packages..."
  ) : c.info("[DEPS INSTALL] Creating terminal base venv..."), Q("install-dependencies-log", {
    type: "stdout",
    data: a ? `Installing missing packages in terminal environment...
` : `Creating terminal base environment...
`
  });
  try {
    const o = ua(e);
    if (!a) {
      const s = of(), r = s ? ["venv", "--python", s, n] : ["venv", "--python", "3.11", n];
      await new Promise((l, u) => {
        const p = ce(Qe, r, {
          env: {
            ...process.env,
            ...o
          }
        });
        p.stdout.on("data", (d) => {
          c.info(`[DEPS INSTALL] terminal venv: ${d}`);
        }), p.stderr.on("data", (d) => {
          c.info(`[DEPS INSTALL] terminal venv: ${d}`);
        }), p.on("close", (d) => {
          d === 0 ? l() : u(
            new Error(`Failed to create terminal venv, exit code: ${d}`)
          );
        }), p.on("error", u);
      });
    }
    return c.info("[DEPS INSTALL] Installing terminal base packages..."), Q("install-dependencies-log", {
      type: "stdout",
      data: `Installing packages: ${xo.join(", ")}...
`
    }), await new Promise((s, r) => {
      const l = ce(
        Qe,
        ["pip", "install", "--python", t, ...xo],
        {
          env: {
            ...process.env,
            ...o
          }
        }
      );
      l.stdout.on("data", (u) => {
        c.info(`[DEPS INSTALL] terminal packages: ${u}`), Q("install-dependencies-log", {
          type: "stdout",
          data: u.toString()
        });
      }), l.stderr.on("data", (u) => {
        c.info(`[DEPS INSTALL] terminal packages: ${u}`), Q("install-dependencies-log", {
          type: "stdout",
          data: u.toString()
        });
      }), l.on("close", (u) => {
        u === 0 ? s() : r(
          new Error(`Failed to install terminal packages, exit code: ${u}`)
        );
      }), l.on("error", r);
    }), v.writeFileSync(i, (/* @__PURE__ */ new Date()).toISOString()), c.info("[DEPS INSTALL] Terminal base venv created successfully"), {
      message: "Terminal base venv created successfully",
      success: !0
    };
  } catch (o) {
    return c.error("[DEPS INSTALL] Failed to create terminal base venv:", o), {
      message: `Failed to create terminal base venv: ${o}`,
      success: !1
    };
  }
}
async function sf(e) {
  Qe = await Vt("uv");
  const n = pa(e), t = {
    spawnBabel: (i = "main") => {
      v.writeFileSync(rr, ""), c.info("[DEPS INSTALL] Script completed successfully"), console.log(
        `Install Dependencies completed ${i} for version ${e}`
      ), console.log(`Virtual environment path: ${n}`);
      const a = Jn(n);
      ce(
        a,
        ["-m", "babel.messages.frontend", "compile", "-d", "lang"],
        {
          cwd: $e,
          env: { ...process.env }
        }
      );
    },
    notifyInstallDependenciesPage: () => {
      const i = Q("install-dependencies-start");
      return i || c.warn(
        "[DEPS INSTALL] Main window not available, continuing installation without UI updates"
      ), i;
    },
    installHybridBrowserDependencies: async () => {
      try {
        let i = null;
        const a = f.join(n, "lib");
        if (v.existsSync(a)) {
          const k = v.readdirSync(a).find(
            (E) => E.startsWith("python")
          );
          k && (i = f.join(a, k, "site-packages"));
        }
        if (!i || !v.existsSync(i))
          return c.warn(
            "[DEPS INSTALL] site-packages directory not found in venv, skipping npm install"
          ), !0;
        const o = f.join(
          i,
          "camel",
          "toolkits",
          "hybrid_browser_toolkit",
          "ts"
        );
        if (!v.existsSync(o))
          return c.warn(
            "[DEPS INSTALL] hybrid_browser_toolkit ts directory not found at " + o + ", skipping npm install"
          ), !0;
        const s = f.join(
          o,
          ".npm_dependencies_installed"
        ), r = f.join(o, "node_modules"), l = f.join(o, "dist");
        if (v.existsSync(s) && v.existsSync(r) && v.existsSync(l))
          try {
            if (JSON.parse(
              v.readFileSync(s, "utf-8")
            ).version === e)
              return c.info(
                "[DEPS INSTALL] hybrid_browser_toolkit npm dependencies already installed for current version, skipping..."
              ), !0;
            c.info(
              "[DEPS INSTALL] npm dependencies installed for different version, will reinstall..."
            ), v.unlinkSync(s);
          } catch (w) {
            c.warn(
              "[DEPS INSTALL] Could not read npm marker file, will reinstall...",
              w
            );
          }
        c.info(
          "[DEPS INSTALL] Installing hybrid_browser_toolkit npm dependencies..."
        ), Q("install-dependencies-log", {
          type: "stdout",
          data: `Installing browser toolkit dependencies...
`
        });
        let u;
        const p = ce("npm", ["--version"], { shell: !0 });
        await new Promise((w) => {
          p.on("close", (k) => w(k === 0)), p.on("error", () => w(!1));
        }) ? (u = ["npm"], c.info("[DEPS INSTALL] Using system npm for installation")) : (u = [`"${Qe}"`, "run", "npm"], c.info("[DEPS INSTALL] Attempting to use uv run npm"));
        const m = f.join(n, ".npm-cache");
        v.existsSync(m) || v.mkdirSync(m, { recursive: !0 });
        const h = ce(
          u[0],
          [...u.slice(1), "install"],
          {
            cwd: o,
            env: {
              ...process.env,
              UV_PROJECT_ENVIRONMENT: n,
              npm_config_cache: m
            },
            shell: !0
            // Important for Windows
          }
        );
        await new Promise((w, k) => {
          h.stdout && h.stdout.on("data", (E) => {
            c.info(`[DEPS INSTALL] npm install: ${E}`), Q("install-dependencies-log", {
              type: "stdout",
              data: E.toString()
            });
          }), h.stderr && h.stderr.on("data", (E) => {
            c.warn(`[DEPS INSTALL] npm install stderr: ${E}`), Q("install-dependencies-log", {
              type: "stderr",
              data: E.toString()
            });
          }), h.on("close", (E) => {
            E === 0 ? (c.info("[DEPS INSTALL] npm install completed successfully"), w()) : (c.error(`[DEPS INSTALL] npm install failed with code ${E}`), k(new Error(`npm install failed with code ${E}`)));
          }), h.on("error", (E) => {
            c.error(`[DEPS INSTALL] npm install process error: ${E}`), k(E);
          });
        }), c.info(
          "[DEPS INSTALL] Building hybrid_browser_toolkit TypeScript..."
        ), Q("install-dependencies-log", {
          type: "stdout",
          data: `Building browser toolkit TypeScript...
`
        });
        const g = u[0] === "npm" ? ["run", "build"] : [...u.slice(1), "run", "build"], _ = ce(u[0], g, {
          cwd: o,
          env: {
            ...process.env,
            UV_PROJECT_ENVIRONMENT: n,
            npm_config_cache: m
          },
          shell: !0
          // Important for Windows
        });
        await new Promise((w, k) => {
          _.stdout && _.stdout.on("data", (E) => {
            c.info(`[DEPS INSTALL] npm build: ${E}`), Q("install-dependencies-log", {
              type: "stdout",
              data: E.toString()
            });
          }), _.stderr && _.stderr.on("data", (E) => {
            c.info(`[DEPS INSTALL] npm build output: ${E}`), Q("install-dependencies-log", {
              type: "stdout",
              data: E.toString()
            });
          }), _.on("close", (E) => {
            E === 0 ? (c.info(
              "[DEPS INSTALL] TypeScript build completed successfully"
            ), w()) : (c.error(
              `[DEPS INSTALL] TypeScript build failed with code ${E}`
            ), k(new Error(`TypeScript build failed with code ${E}`)));
          }), _.on("error", (E) => {
            c.error(`[DEPS INSTALL] npm build process error: ${E}`), k(E);
          });
        });
        try {
          c.info("[DEPS INSTALL] Installing Playwright browsers...");
          const w = u[0] === "npm" ? ["npx"] : [`"${Qe}"`, "run", "npx"], k = ce(
            w[0],
            [...w.slice(1), "playwright", "install"],
            {
              cwd: o,
              env: {
                ...process.env,
                UV_PROJECT_ENVIRONMENT: n
              },
              shell: !0
            }
          );
          await new Promise((E) => {
            k.on("close", (C) => {
              if (C === 0) {
                c.info(
                  "[DEPS INSTALL] Playwright browsers installed successfully"
                );
                const R = f.join(
                  o,
                  ".playwright_installed"
                );
                v.writeFileSync(R, "installed");
              } else
                c.warn(
                  "[DEPS INSTALL] Playwright installation failed, but continuing anyway"
                );
              E();
            }), k.on("error", (C) => {
              c.warn(
                "[DEPS INSTALL] Playwright installation process error:",
                C
              ), E();
            });
          });
        } catch (w) {
          c.warn(
            "[DEPS INSTALL] Failed to install Playwright browsers:",
            w
          );
        }
        return v.writeFileSync(
          s,
          JSON.stringify({
            installedAt: (/* @__PURE__ */ new Date()).toISOString(),
            version: e
          })
        ), c.info("[DEPS INSTALL] Created npm dependencies marker file"), c.info(
          "[DEPS INSTALL] hybrid_browser_toolkit dependencies installed successfully"
        ), !0;
      } catch (i) {
        return c.error(
          "[DEPS INSTALL] Failed to install hybrid_browser_toolkit dependencies:",
          i
        ), !1;
      }
    }
  };
  return new Promise(async (i, a) => {
    console.log("start install dependencies"), t.notifyInstallDependenciesPage() || c.info(
      "[DEPS INSTALL] Proceeding with installation without UI notifications"
    );
    const s = await ef();
    if (!s.success) {
      c.error(
        "[DEPS INSTALL] Command tool installation failed:",
        s.message
      ), Q("install-dependencies-complete", {
        success: !1,
        code: 2,
        error: s.message || "Command tool installation failed"
      }), i({ message: "Command tool installation failed", success: !1 });
      return;
    }
    xt.setLockPath();
    try {
      let p = null;
      const d = f.join(n, "lib");
      if (v.existsSync(d)) {
        const h = v.readdirSync(d).find((g) => g.startsWith("python"));
        h && (p = f.join(d, h, "site-packages"));
      }
      if (p) {
        const m = f.join(
          p,
          "camel",
          "toolkits",
          "hybrid_browser_toolkit",
          "ts",
          ".npm_dependencies_installed"
        );
        v.existsSync(m) && (v.unlinkSync(m), c.info(
          "[DEPS INSTALL] Removed npm dependencies marker for fresh installation"
        ));
      }
    } catch (p) {
      c.warn("[DEPS INSTALL] Could not clean npm marker file:", p);
    }
    if ((await yi([], e)).success) {
      c.info("[DEPS INSTALL] Installing terminal base venv...");
      const p = await Fi(e);
      p.success || c.warn(
        "[DEPS INSTALL] Terminal base venv installation failed, but continuing...",
        p.message
      ), c.info(
        "[DEPS INSTALL] Installing hybrid_browser_toolkit dependencies..."
      ), await t.installHybridBrowserDependencies(), t.spawnBabel(), c.info("[DEPS INSTALL] Cleaning up old virtual environments..."), await yo(e), c.info("[DEPS INSTALL] Old venvs cleanup completed"), i({
        message: "Dependencies installed successfully",
        success: !0
      });
      return;
    }
    const l = Intl.DateTimeFormat().resolvedOptions().timeZone;
    let u = {
      success: !1
    };
    if (u = l === "Asia/Shanghai" ? await yi(nf, e) : await yi([], e), u.success) {
      c.info("[DEPS INSTALL] Installing terminal base venv...");
      const p = await Fi(e);
      p.success || c.warn(
        "[DEPS INSTALL] Terminal base venv installation failed, but continuing...",
        p.message
      ), c.info(
        "[DEPS INSTALL] Installing hybrid_browser_toolkit dependencies..."
      ), await t.installHybridBrowserDependencies(), t.spawnBabel("mirror"), c.info("[DEPS INSTALL] Cleaning up old virtual environments..."), await yo(e), c.info("[DEPS INSTALL] Old venvs cleanup completed"), i({
        message: "Dependencies installed successfully with mirror",
        success: !0
      });
    } else
      c.error("Both default and mirror install failed"), Q("install-dependencies-complete", {
        success: !1,
        error: "Both default and mirror install failed"
      }), i({
        message: "Both default and mirror install failed",
        success: !1
      });
  });
}
let cr = () => {
};
if (ne.platform() === "darwin")
  try {
    const e = sc.load("libobjc.A.dylib"), n = "size_t", t = e.func("sel_registerName", n, ["string"]), i = e.func("objc_msgSend", n, [n, n]), a = e.func("objc_msgSend", n, [
      n,
      n,
      "bool"
    ]), o = e.func("objc_msgSend", n, [
      n,
      n,
      "double"
    ]);
    cr = (s, r = 20) => {
      try {
        const l = s.getNativeWindowHandle();
        if (!(l != null && l.length)) return;
        const u = l.readBigUInt64LE();
        if (!u) return;
        const p = t("layer"), d = t("setWantsLayer:"), m = t("setCornerRadius:"), h = t("setMasksToBounds:");
        a(u, d, !0);
        const g = i(u, p);
        if (!g) {
          c.error("[MacOS] Failed to get layer for rounded corners");
          return;
        }
        o(g, m, r), a(g, h, !0);
      } catch (l) {
        c.error("[MacOS] Error applying rounded corners:", l);
      }
    };
  } catch (e) {
    c.error(
      "[MacOS] Failed to load native libraries for rounded corners:",
      e
    );
  }
const rf = "CODEX_OAUTH_AUTH_URL", cf = "CODEX_OAUTH_TOKEN_URL", lf = "CODEX_OAUTH_CLIENT_ID", pf = "CODEX_OAUTH_SCOPES", uf = "CODEX_OAUTH_REDIRECT_URI", df = "CODEX_OAUTH_ORIGINATOR", mf = "https://auth.openai.com/oauth/authorize", ff = "https://auth.openai.com/oauth/token", hf = "app_EMoamEEZ73f0CkXaXp7hrann", vf = "openid profile email offline_access", Ct = "localhost", Tt = 1455, lr = "/auth/callback", xf = `http://${Ct}:${Tt}${lr}`, yf = "codex_cli_rs";
function gf() {
  var e;
  return ((e = process.env[rf]) == null ? void 0 : e.trim()) || mf;
}
function pr() {
  var e;
  return ((e = process.env[cf]) == null ? void 0 : e.trim()) || ff;
}
function da() {
  var e;
  return ((e = process.env[lf]) == null ? void 0 : e.trim()) || hf;
}
function ur() {
  var e;
  return ((e = process.env[pf]) == null ? void 0 : e.trim()) || vf;
}
function bf() {
  var e;
  return ((e = process.env[uf]) == null ? void 0 : e.trim()) || xf;
}
function wf() {
  var e;
  return ((e = process.env[df]) == null ? void 0 : e.trim()) || yf;
}
const Sf = "codex-auth.json", dr = 1;
function kf(e) {
  return e.split("@")[0].replace(/[\\/*?:"<>|\s]/g, "_").replace(".", "_");
}
function mr(e) {
  return f.join(Z.homedir(), ".eigent", kf(e));
}
function ma(e) {
  return f.join(mr(e), Sf);
}
function fr() {
  if (!se.isEncryptionAvailable())
    throw new Error(
      "OS-level encryption (safeStorage) is unavailable; refusing to persist Codex tokens in plaintext."
    );
}
function hr(e, n) {
  fr();
  const t = {
    access_token: n.access_token,
    refresh_token: n.refresh_token ?? null,
    token_type: n.token_type ?? null
  }, i = {
    expires_at: n.expires_at ?? null,
    account_label: n.account_label ?? null,
    external_account_id: n.external_account_id ?? null,
    scopes: n.scopes ?? null,
    status: n.status,
    last_error_code: n.last_error_code ?? null,
    last_error_message: n.last_error_message ?? null,
    updated_at: n.updated_at ?? null
  }, a = se.encryptString(JSON.stringify(t)).toString("base64"), o = { v: dr, enc: a, meta: i }, s = mr(e);
  v.mkdirSync(s, { recursive: !0 });
  const r = ma(e);
  v.writeFileSync(r, JSON.stringify(o), { mode: 384 });
  try {
    v.chmodSync(r, 384);
  } catch {
  }
}
function vr(e) {
  const n = ma(e);
  if (!v.existsSync(n)) return null;
  try {
    const t = JSON.parse(v.readFileSync(n, "utf-8"));
    return !t || t.v !== dr || !t.enc ? null : t;
  } catch {
    return null;
  }
}
function _f(e) {
  const n = vr(e);
  if (!n) return null;
  fr();
  let t;
  try {
    const i = se.decryptString(
      Buffer.from(n.enc, "base64")
    );
    t = JSON.parse(i);
  } catch {
    return null;
  }
  return { ...n.meta, ...t };
}
function Ef(e) {
  const n = vr(e);
  if (!n)
    return { connected: !1, status: "not_connected" };
  const { meta: t } = n;
  return {
    connected: t.status === "connected" || t.status === "connected_non_refreshable",
    status: t.status,
    account_label: t.account_label ?? null,
    expires_at: t.expires_at ?? null,
    last_error_code: t.last_error_code ?? null
  };
}
function Pf(e) {
  const n = ma(e);
  try {
    v.existsSync(n) && v.unlinkSync(n);
  } catch {
  }
}
function xr(e) {
  if (typeof e.expires_at == "string")
    return e.expires_at;
  const n = Number(e.expires_in);
  if (Number.isFinite(n) && n > 0)
    return new Date(Date.now() + n * 1e3).toISOString();
  const t = e.access_token;
  return typeof t == "string" ? jf(t) : null;
}
function yr(e) {
  const n = e.split(".")[1];
  if (!n) return null;
  try {
    return JSON.parse(Buffer.from(n, "base64url").toString("utf-8"));
  } catch {
    return null;
  }
}
function jf(e) {
  const n = yr(e), t = Number(n == null ? void 0 : n.exp);
  return !Number.isFinite(t) || t <= 0 ? null : new Date(t * 1e3).toISOString();
}
function So(e) {
  return e && typeof e == "object" && !Array.isArray(e) ? e : {};
}
function Cf(e) {
  const n = yr(e), t = So(n == null ? void 0 : n["https://api.openai.com/auth"]), a = So(n == null ? void 0 : n["https://api.openai.com/profile"]).email, o = t.chatgpt_account_id;
  return {
    account_label: typeof a == "string" && a ? a : null,
    external_account_id: typeof o == "string" && o ? o : null
  };
}
function fa(e) {
  return e.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function Tf() {
  return fa(Me.randomBytes(32));
}
function Df(e) {
  return fa(Me.createHash("sha256").update(e).digest());
}
function $f() {
  return fa(Me.randomBytes(24));
}
function Af() {
  const e = Tf();
  return {
    codeVerifier: e,
    codeChallenge: Df(e),
    codeChallengeMethod: "S256",
    state: $f()
  };
}
const Of = "x-eigent-resolver-secret", Lf = 6e4;
let En = null;
function Ce(e, n, t) {
  e.writeHead(n, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store"
  }), e.end(JSON.stringify(t));
}
function If(e) {
  return new Promise((n, t) => {
    let i = "";
    e.setEncoding("utf8"), e.on("data", (a) => {
      i += a, i.length > 32768 && (t(new Error("request_body_too_large")), e.destroy());
    }), e.on("end", () => {
      if (!i) {
        n({});
        return;
      }
      try {
        n(JSON.parse(i));
      } catch {
        t(new Error("invalid_json"));
      }
    }), e.on("error", t);
  });
}
function ko(e) {
  if (!e) return !1;
  const n = Date.parse(e);
  return Number.isFinite(n) ? n <= Date.now() + Lf : !0;
}
function Nf(e, n) {
  if (typeof e != "string") return !1;
  const t = Buffer.from(e), i = Buffer.from(n);
  return t.length !== i.length ? !1 : Me.timingSafeEqual(t, i);
}
async function Ff(e, n) {
  if (!n.refresh_token) return null;
  const t = pr(), i = da(), a = new URLSearchParams();
  a.set("grant_type", "refresh_token"), a.set("client_id", i), a.set("refresh_token", n.refresh_token);
  const o = await fetch(t, {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/x-www-form-urlencoded"
    },
    body: a
  });
  if (!o.ok) return null;
  const s = await o.json();
  if (typeof s.access_token != "string" || !s.access_token)
    return null;
  const r = {
    ...n,
    access_token: s.access_token,
    refresh_token: typeof s.refresh_token == "string" ? s.refresh_token : n.refresh_token,
    token_type: typeof s.token_type == "string" ? s.token_type : n.token_type || "Bearer",
    expires_at: xr(s),
    status: "connected",
    updated_at: (/* @__PURE__ */ new Date()).toISOString()
  };
  return hr(e, r), r;
}
async function Rf(e, n, t) {
  const i = e.headers[Of];
  if (!Nf(i, t)) {
    Ce(n, 401, { error_code: "unauthorized" });
    return;
  }
  let a;
  try {
    a = await If(e);
  } catch (r) {
    Ce(n, 400, { error_code: r.message || "invalid_request" });
    return;
  }
  const o = typeof a.email == "string" ? a.email : "", s = a.force_refresh === !0;
  if (!o) {
    Ce(n, 400, { error_code: "email_required" });
    return;
  }
  try {
    let r = _f(o);
    if (!(r != null && r.access_token)) {
      Ce(n, 404, { error_code: "not_connected" });
      return;
    }
    if ((s || ko(r.expires_at)) && (r = await Ff(o, r)), !r || ko(r.expires_at)) {
      Ce(n, 401, {
        error_code: s ? "token_refresh_failed" : "token_expired",
        status: "expired",
        expires_at: (r == null ? void 0 : r.expires_at) ?? null
      });
      return;
    }
    Ce(n, 200, {
      access_token: r.access_token,
      token_type: r.token_type || "Bearer",
      expires_at: r.expires_at ?? null,
      status: r.status,
      account_label: r.account_label ?? null
    });
  } catch (r) {
    c.warn("[CODEX RESOLVER] Failed to resolve local credential:", r), Ce(n, 500, { error_code: "credential_unavailable" });
  }
}
async function Uf() {
  if (En) return En;
  const e = Me.randomBytes(32).toString("base64url"), n = gn.createServer((i, a) => {
    if (new Oo(i.url || "/", "http://127.0.0.1").pathname !== "/codex/token") {
      Ce(a, 404, { error_code: "not_found" });
      return;
    }
    if (i.method !== "POST") {
      Ce(a, 405, { error_code: "method_not_allowed" });
      return;
    }
    Rf(i, a, e);
  }), t = await new Promise((i, a) => {
    n.once("error", a), n.listen(0, "127.0.0.1", () => {
      n.off("error", a);
      const o = n.address();
      if (!o || typeof o == "string") {
        a(new Error("invalid_resolver_address"));
        return;
      }
      i(o.port);
    });
  });
  return En = {
    url: `http://127.0.0.1:${t}`,
    secret: e,
    close: () => new Promise((i, a) => {
      n.close((o) => {
        if (o) {
          a(o);
          return;
        }
        En = null, i();
      });
    })
  }, c.info("[CODEX RESOLVER] Local resolver started", { port: t }), En;
}
async function Bf() {
  const e = await Uf();
  return {
    CODEX_RESOLVER_URL: e.url,
    CODEX_RESOLVER_SECRET: e.secret
  };
}
const gr = 10 * 60 * 1e3, Ae = /* @__PURE__ */ new Map();
let On = null, He = null, Fe = null;
const Vf = 30 * 1e3;
function gi(e) {
  return typeof e == "string" ? e.trim() : "";
}
function ha(e = Date.now()) {
  for (const [n, t] of Ae.entries())
    t.expiresAtMs <= e && Ae.delete(n);
}
function zf(e) {
  for (const n of tn.getAllWindows())
    n.isDestroyed() || n.webContents.send(
      "subscription-auth:codex-status-changed",
      e
    );
}
function Cn(e, n, t, i) {
  e.writeHead(n, {
    "content-type": "text/html; charset=utf-8",
    "cache-control": "no-store",
    // Close the socket after responding so the callback server can stop
    // promptly instead of lingering on a keep-alive connection.
    connection: "close"
  }), e.end(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${t}</title>
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 24px;
      color-scheme: light dark;
      background: Canvas;
      color: CanvasText;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      text-align: center;
    }
    main { max-width: 520px; }
    h1 { margin: 0 0 12px; font-size: 28px; }
    p { margin: 0; color: GrayText; line-height: 1.6; }
  </style>
</head>
<body>
  <main>
    <h1>${t}</h1>
    <p>${i}</p>
  </main>
</body>
</html>`);
}
async function Mf(e, n) {
  const t = new URL(
    e.url || "/",
    `http://${Ct}:${Tt}`
  );
  if (t.pathname !== lr) {
    Cn(
      n,
      404,
      "Authentication failed",
      "Callback route not found."
    );
    return;
  }
  const i = await Sr(t);
  if (!i.handled) {
    Cn(
      n,
      400,
      "Authentication failed",
      "Unexpected OAuth callback."
    );
    return;
  }
  if (zf(
    i.error_code ? { error_code: i.error_code } : void 0
  ), i.error_code) {
    Cn(
      n,
      400,
      "Authentication failed",
      "Return to Cynora and try signing in again."
    ), Ri();
    return;
  }
  Cn(
    n,
    200,
    "Authentication successful",
    "OpenAI Codex is connected. You can close this window."
  ), Ri();
}
function br() {
  Fe && (clearTimeout(Fe), Fe = null);
}
function wr() {
  br();
  const e = On;
  On = null, He = null, e && e.close((n) => {
    n ? c.warn("[CODEX AUTH] Failed to stop OAuth callback server:", n) : c.info("[CODEX AUTH] Local OAuth callback server stopped");
  });
}
function Ri() {
  Ae.size === 0 && wr();
}
function Ui() {
  var e;
  br(), Fe = setTimeout(() => {
    Fe = null, ha(), Ae.size === 0 ? wr() : Ui();
  }, gr + Vf), (e = Fe.unref) == null || e.call(Fe);
}
async function Wf() {
  if (On) {
    Ui();
    return;
  }
  return He || (He = new Promise((e, n) => {
    const t = gn.createServer((a, o) => {
      Mf(a, o).catch((s) => {
        c.warn("[CODEX AUTH] Local OAuth callback failed:", s), Cn(
          o,
          500,
          "Authentication failed",
          "Cynora could not complete the OAuth callback."
        );
      });
    }), i = (a) => {
      On = null, He = null, n(
        new Error(
          a.code === "EADDRINUSE" ? "oauth_callback_port_in_use" : "oauth_callback_unavailable"
        )
      );
    };
    t.once("error", i), t.listen(
      Tt,
      Ct,
      () => {
        t.off("error", i), t.on("error", (a) => {
          c.warn("[CODEX AUTH] OAuth callback server error:", a);
        }), On = t, He = null, Ui(), c.info("[CODEX AUTH] Local OAuth callback server started", {
          host: Ct,
          port: Tt
        }), e();
      }
    );
  }), He);
}
function Hf(e) {
  e.handle("subscription-auth:codex-status", (n, t) => {
    const i = gi(t);
    return i ? Ef(i) : {
      connected: !1,
      status: "not_connected",
      last_error_code: "email_required"
    };
  }), e.handle(
    "subscription-auth:codex-disconnect",
    (n, t) => {
      const i = gi(t);
      return i ? (Pf(i), { success: !0 }) : { success: !1, error_code: "email_required" };
    }
  ), e.handle(
    "subscription-auth:codex-login",
    async (n, t) => {
      const i = gi(t);
      if (!i)
        return { success: !1, error_code: "email_required" };
      try {
        await Wf();
      } catch (u) {
        return c.warn("[CODEX AUTH] Failed to start local OAuth callback:", u), { success: !1, error_code: (u == null ? void 0 : u.message) === "oauth_callback_port_in_use" ? "oauth_callback_port_in_use" : "oauth_callback_unavailable" };
      }
      ha();
      const a = Af(), o = bf();
      Ae.set(a.state, {
        email: i,
        codeVerifier: a.codeVerifier,
        redirectUri: o,
        expiresAtMs: Date.now() + gr
      });
      const s = gf(), r = da(), l = new URL(s);
      l.searchParams.set("response_type", "code"), l.searchParams.set("client_id", r), l.searchParams.set("redirect_uri", o), l.searchParams.set("state", a.state), l.searchParams.set("code_challenge", a.codeChallenge), l.searchParams.set("code_challenge_method", a.codeChallengeMethod), l.searchParams.set("scope", ur()), l.searchParams.set("id_token_add_organizations", "true"), l.searchParams.set("codex_cli_simplified_flow", "true"), l.searchParams.set("originator", wf());
      try {
        await be.openExternal(l.toString());
      } catch (u) {
        return Ae.delete(a.state), Ri(), c.warn("[CODEX AUTH] Failed to open OAuth URL:", u), { success: !1, error_code: "oauth_open_browser_failed" };
      }
      return { success: !0 };
    }
  );
}
async function qf(e, n) {
  const t = pr(), i = da(), a = new URLSearchParams();
  a.set("grant_type", "authorization_code"), a.set("client_id", i), a.set("code", e), a.set("redirect_uri", n.redirectUri), a.set("code_verifier", n.codeVerifier);
  const o = await fetch(t, {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/x-www-form-urlencoded"
    },
    body: a
  });
  if (!o.ok)
    throw new Error(`token_exchange_failed_${o.status}`);
  const s = await o.json(), r = s.access_token;
  if (typeof r != "string" || !r.trim())
    throw new Error("token_exchange_missing_access_token");
  return s;
}
async function Sr(e) {
  ha();
  const n = e.searchParams.get("state"), t = e.searchParams.get("provider"), i = n ? Ae.get(n) : void 0;
  if (!i && t !== "codex")
    return { handled: !1 };
  if (!n || !i)
    return c.warn("[CODEX AUTH] Ignoring OAuth callback without matching state"), { handled: !0, error_code: "oauth_state_mismatch" };
  if (i.expiresAtMs <= Date.now())
    return Ae.delete(n), c.warn("[CODEX AUTH] Ignoring expired OAuth callback state"), { handled: !0, error_code: "oauth_state_expired" };
  Ae.delete(n);
  const a = e.searchParams.get("error");
  if (a)
    return c.warn("[CODEX AUTH] OAuth callback returned an error:", a), { handled: !0, error_code: a };
  const o = e.searchParams.get("code");
  if (!o)
    return c.warn("[CODEX AUTH] OAuth callback did not include a code"), { handled: !0, error_code: "oauth_code_missing" };
  try {
    const s = await qf(o, i), r = Cf(
      s.access_token
    );
    hr(i.email, {
      access_token: s.access_token,
      refresh_token: typeof s.refresh_token == "string" ? s.refresh_token : null,
      token_type: typeof s.token_type == "string" ? s.token_type : "Bearer",
      expires_at: xr(s),
      account_label: typeof s.account_label == "string" ? s.account_label : r.account_label || i.email,
      external_account_id: typeof s.external_account_id == "string" ? s.external_account_id : r.external_account_id,
      scopes: typeof s.scope == "string" ? s.scope.split(/\s+/).filter(Boolean) : ur().split(/\s+/).filter(Boolean),
      status: typeof s.refresh_token == "string" ? "connected" : "connected_non_refreshable",
      updated_at: (/* @__PURE__ */ new Date()).toISOString()
    });
  } catch (s) {
    const r = typeof (s == null ? void 0 : s.message) == "string" ? s.message : "token_exchange_failed";
    return c.warn("[CODEX AUTH] Failed to complete OAuth callback:", r), { handled: !0, error_code: r };
  }
  return { handled: !0 };
}
const kr = Fo(import.meta.url), { GitHubProvider: lv } = kr("electron-updater/out/providers/GitHubProvider"), { resolveFiles: pv } = kr("electron-updater/out/providers/Provider");
function Gf(e, n) {
  return e === "darwin" ? n === "arm64" ? "latest-arm64" : "latest-x64" : "latest";
}
const { autoUpdater: H } = Fo(import.meta.url)("electron-updater");
function Jf(e) {
  var i;
  H.verifyUpdateCodeSignature = !1, H.autoDownload = !1, H.disableWebInstaller = !1, H.allowDowngrade = !1, H.forceDevUpdateConfig = !0, H.on("checking-for-update", function() {
  }), H.on("update-available", (a) => {
    e && !e.isDestroyed() && e.webContents.send("update-can-available", {
      update: !0,
      version: S.getVersion(),
      newVersion: a == null ? void 0 : a.version
    });
  }), H.on("update-not-available", (a) => {
    e && !e.isDestroyed() && e.webContents.send("update-can-available", {
      update: !1,
      version: S.getVersion(),
      newVersion: a == null ? void 0 : a.version
    });
  }), console.log("Current version:", H.currentVersion.version), console.log("Update config path:", (i = H.getUpdateConfigPath) == null ? void 0 : i.call(H)), console.log("User data path (where config lives):", S.getPath("userData"));
  const n = Gf(process.platform, process.arch), t = {
    provider: "github",
    owner: process.env.CYNORA_UPDATER_GITHUB_OWNER || "phi-intelligence",
    repo: process.env.CYNORA_UPDATER_GITHUB_REPO || "GendocX",
    releaseType: "release",
    channel: n,
    private: !0
  };
  H.setFeedURL(t), console.log("[AutoUpdater] GitHub feed configured:", t), S.isPackaged && H.checkForUpdatesAndNotify().catch((a) => {
    console.log("[AutoUpdater] Initial update check failed:", a.message);
  }), S.isPackaged || H.checkForUpdates().catch((a) => {
    console.log(
      "[DEV] Update check failed (expected in dev environment):",
      a.message
    );
  }), H.on("error", (a) => {
    console.error("[AutoUpdater] Update error:", a.message);
  });
}
function Kf() {
  if (P.handle("check-update", async () => {
    try {
      return await H.checkForUpdatesAndNotify();
    } catch (e) {
      return console.log(
        "[AutoUpdater] Update check failed:",
        e.message
      ), null;
    }
  }), P.handle("start-download", (e) => {
    Xf(
      (n, t) => {
        n ? e.sender.isDestroyed() || e.sender.send("update-error", {
          message: n.message,
          error: n
        }) : e.sender.isDestroyed() || e.sender.send("download-progress", t);
      },
      () => {
        e.sender.isDestroyed() || e.sender.send("update-downloaded");
      }
    );
  }), P.handle("quit-and-install", () => {
    H.quitAndInstall(!1, !0);
  }), !S.isPackaged) {
    const e = [
      "update-can-available",
      "download-progress",
      "update-downloaded",
      "update-error"
    ];
    P.handle(
      "debug-update-event",
      (n, t, i) => e.includes(t) ? (n.sender.send(t, i), !0) : !1
    );
  }
}
function Xf(e, n) {
  const t = process.platform === "darwin" ? H.nativeUpdater ?? null : null;
  H.on(
    "download-progress",
    (i) => e(null, i)
  ), H.on("error", (i) => e(i, null)), t ? t.once(
    "update-downloaded",
    () => n({})
  ) : H.on("update-downloaded", n), H.downloadUpdate();
}
const Bi = y.join(ne.homedir(), ".eigent"), Vi = y.join(Bi, "mcp.json");
function rt() {
  return { mcpServers: {} };
}
function Ht() {
  try {
    if (!x.existsSync(Vi))
      return qt(rt()), rt();
    const e = x.readFileSync(Vi, "utf-8"), n = JSON.parse(e);
    return !n.mcpServers || typeof n.mcpServers != "object" ? rt() : (Object.keys(n.mcpServers).forEach((t) => {
      const i = n.mcpServers[t];
      if (i.args) {
        const a = i.args;
        if (typeof a == "string")
          try {
            i.args = JSON.parse(a);
          } catch {
            i.args = a.split(",").map((s) => s.trim()).filter((s) => s !== "");
          }
        Array.isArray(i.args) && (i.args = i.args.map((o) => String(o)));
      }
    }), n);
  } catch {
    return rt();
  }
}
function qt(e) {
  x.existsSync(Bi) || x.mkdirSync(Bi, { recursive: !0 }), x.writeFileSync(Vi, JSON.stringify(e, null, 2), "utf-8");
}
function Yf(e, n) {
  const t = Ht();
  if (!t.mcpServers[e]) {
    const i = { ...n };
    if ("args" in i && i.args) {
      const a = i.args;
      if (typeof a == "string")
        try {
          i.args = JSON.parse(a);
        } catch {
          i.args = a.split(",").map((s) => s.trim()).filter((s) => s !== "");
        }
      Array.isArray(i.args) && (i.args = i.args.map((o) => String(o)));
    }
    t.mcpServers[e] = i, qt(t);
  }
}
function Qf(e) {
  const n = Ht();
  console.log("removeMcp", e), n.mcpServers[e] && (delete n.mcpServers[e], qt(n));
}
function Zf(e, n) {
  const t = Ht(), i = { ...n };
  if ("args" in i && i.args) {
    const a = i.args;
    if (typeof a == "string")
      try {
        i.args = JSON.parse(a);
      } catch {
        i.args = a.split(",").map((s) => s.trim()).filter((s) => s !== "");
      }
    Array.isArray(i.args) && (i.args = i.args.map((o) => String(o)));
  }
  t.mcpServers[e] = i, qt(t);
}
class eh {
  constructor(n) {
    ke(this, "webViews", /* @__PURE__ */ new Map());
    ke(this, "win", null);
    ke(this, "size", { x: 0, y: 0, width: 0, height: 0 });
    ke(this, "maxInactiveWebviews", 5);
    ke(this, "lastCleanupTime", Date.now());
    this.win = n;
  }
  getHiddenBounds(n, t = 100, i = 100) {
    const a = Number(n), o = Number.isFinite(a) ? a % 20 * 20 : 0, s = Math.max(t, 100), r = Math.max(i, 100);
    return {
      x: -1e4 - s - o,
      y: -1e4 - r - o,
      width: s,
      height: r
    };
  }
  // Remove automatic IPC handler registration from constructor
  // IPC handlers should be registered once in the main process
  async captureWebview(n) {
    const t = this.webViews.get(n);
    if (!t) return null;
    const i = t.view.webContents;
    if (!i || i.isDestroyed())
      return null;
    const a = i.debugger;
    let o = !1;
    try {
      a.isAttached() || (a.attach("1.3"), o = !0);
      const l = await a.sendCommand("Page.captureScreenshot", {
        format: "jpeg",
        quality: 60,
        fromSurface: !0
      });
      if (l != null && l.data)
        return "data:image/jpeg;base64," + l.data;
    } catch (l) {
      console.warn(
        `CDP screenshot failed for webview ${n}, falling back to capturePage:`,
        l
      );
    } finally {
      if (o && a.isAttached())
        try {
          a.detach();
        } catch (l) {
          console.warn(
            `Failed to detach debugger for webview ${n}:`,
            l
          );
        }
    }
    return "data:image/jpeg;base64," + (await i.capturePage()).toJPEG(60).toString("base64");
  }
  setSize(n) {
    this.size = n, this.webViews.forEach((t) => {
      t.isActive && t.isShow && this.changeViewSize(t.id, n);
    });
  }
  getActiveWebview() {
    return Array.from(this.webViews.values()).filter(
      (t) => t.isActive
    ).map((t) => t.id);
  }
  async createWebview(n = "1", t = "about:blank?use=0") {
    var i;
    try {
      if (this.webViews.has(n))
        return {
          success: !1,
          error: `Webview with id ${n} already exists`
        };
      const a = new Mr({
        webPreferences: {
          // Use a separate session partition for webviews to isolate storage from main window
          // This ensures clearing webview storage won't affect main window's auth data
          partition: "persist:user_login",
          nodeIntegration: !1,
          contextIsolation: !0,
          backgroundThrottling: !0,
          offscreen: !1,
          sandbox: !0,
          disableBlinkFeatures: "Accelerated2dCanvas,AutomationControlled",
          enableBlinkFeatures: "IdleDetection",
          autoplayPolicy: "document-user-activation-required"
        }
      });
      a.webContents.on("did-finish-load", () => {
        a.webContents.executeJavaScript(`
          // Save original values before overriding to maintain consistency
          const originalLanguages = navigator.languages ? [...navigator.languages] : ['en-US', 'en'];
          const originalHardwareConcurrency = navigator.hardwareConcurrency || 8;
          const originalDeviceMemory = navigator.deviceMemory || 8;

          // Hide webdriver property
          Object.defineProperty(navigator, 'webdriver', {
            get: () => undefined,
            configurable: true
          });

          // Override plugins with proper PluginArray-like behavior
          Object.defineProperty(navigator, 'plugins', {
            get: () => {
              const plugins = {
                length: 3,
                0: { name: 'Chrome PDF Plugin', description: 'Portable Document Format', filename: 'internal-pdf-viewer' },
                1: { name: 'Chrome PDF Viewer', description: '', filename: 'mhjfbmdgcfjbbpaeojofohoefgiehjai' },
                2: { name: 'Native Client', description: '', filename: 'internal-nacl-plugin' },
                item: function(index) { return this[index] || null; },
                namedItem: function(name) {
                  for (let i = 0; i < this.length; i++) {
                    if (this[i].name === name) return this[i];
                  }
                  return null;
                },
                refresh: function() {},
                [Symbol.iterator]: function* () {
                  for (let i = 0; i < this.length; i++) {
                    yield this[i];
                  }
                }
              };
              return plugins;
            },
            configurable: true
          });

          // Use original system languages for consistency with other browser data
          Object.defineProperty(navigator, 'languages', {
            get: () => originalLanguages,
            configurable: true
          });

          // Use original hardwareConcurrency, clamped to common range (4-16) to avoid extreme fingerprints
          Object.defineProperty(navigator, 'hardwareConcurrency', {
            get: () => Math.min(Math.max(originalHardwareConcurrency, 4), 16),
            configurable: true
          });

          // Use original deviceMemory, clamped to common range (4-16) to avoid extreme fingerprints
          Object.defineProperty(navigator, 'deviceMemory', {
            get: () => Math.min(Math.max(originalDeviceMemory, 4), 16),
            configurable: true
          });

          // Fix WebGL vendor/renderer for both WebGL and WebGL2
          const getParameter = WebGLRenderingContext.prototype.getParameter;
          WebGLRenderingContext.prototype.getParameter = function(parameter) {
            if (parameter === 37445) return 'Intel Inc.';
            if (parameter === 37446) return 'Intel(R) Iris(TM) Graphics 6100';
            return getParameter.call(this, parameter);
          };

          // Also patch WebGL2RenderingContext
          if (typeof WebGL2RenderingContext !== 'undefined') {
            const getParameter2 = WebGL2RenderingContext.prototype.getParameter;
            WebGL2RenderingContext.prototype.getParameter = function(parameter) {
              if (parameter === 37445) return 'Intel Inc.';
              if (parameter === 37446) return 'Intel(R) Iris(TM) Graphics 6100';
              return getParameter2.call(this, parameter);
            };
          }

          // Override chrome runtime - real Chrome has window.chrome but runtime is undefined
          if (!window.chrome) {
            window.chrome = {};
          }
          // In real Chrome, runtime exists but is undefined outside extensions
          // Don't set it to an object, that's detectable

          // Hide automation variables
          const automationVars = ['__webdriver_evaluate', '__selenium_evaluate', '__webdriver_script_fn',
            '__driver_evaluate', '__fxdriver_evaluate', '__driver_unwrapped', 'domAutomation', 'domAutomationController'];
          automationVars.forEach(v => {
            Object.defineProperty(window, v, {
              get: () => undefined,
              set: () => {},
              configurable: true,
              enumerable: false
            });
          });

          // Mouse event handler
          window.addEventListener('mousedown', (e) => {
            if (!(e.target instanceof HTMLButtonElement || e.target instanceof HTMLInputElement)) {
              e.preventDefault();
            }
          }, true);
        `);
      }), a.webContents.audioMuted = !0, a.setBounds(this.getHiddenBounds(n)), a.setBorderRadius(16), await a.webContents.loadURL(t);
      const o = {
        id: n,
        view: a,
        initialUrl: t,
        currentUrl: t,
        isActive: !1,
        isShow: !1
      };
      return a.webContents.on("did-navigate-in-page", (s, r) => {
        var l;
        if (o.isActive && o.isShow && r !== "about:blank?use=0" && r !== "about:blank") {
          console.log("did-navigate-in-page", n, r), (l = this.win) == null || l.webContents.send("url-updated", r);
          return;
        }
      }), a.webContents.on("did-navigate", (s, r) => {
        var d;
        if (o.currentUrl = r, r !== o.initialUrl && (o.isActive = !0), console.log(`Webview ${n} navigated to: ${r}`), o.isActive && o.isShow && r !== "about:blank?use=0" && r !== "about:blank") {
          console.log("did-navigate", n, r), (d = this.win) == null || d.webContents.send("url-updated", r);
          return;
        }
        o.view.setBounds(this.getHiddenBounds(n, 1920, 1080));
        const l = this.getActiveWebview().length, p = Array.from(this.webViews.values()).length - l;
        if (p > this.maxInactiveWebviews && Date.now() - this.lastCleanupTime > 3e4 && (this.cleanupInactiveWebviews(), this.lastCleanupTime = Date.now()), p <= 2) {
          const m = Array.from(this.webViews.keys()).map(Number).filter((_) => !isNaN(_)), g = (m.length > 0 ? Math.max(...m) : 0) + 1;
          for (let _ = 0; _ < 2; _++) {
            const w = (g + _).toString();
            this.createWebview(w, "about:blank?use=0");
          }
        }
        this.win && !this.win.isDestroyed() && this.win.webContents.send("webview-navigated", n, r);
      }), a.webContents.setWindowOpenHandler(({ url: s }) => (a.webContents.loadURL(s), { action: "deny" })), this.webViews.set(n, o), (i = this.win) == null || i.contentView.addChildView(a), { success: !0, id: n, hidden: !0 };
    } catch (a) {
      return console.error(`Failed to create hidden webview ${n}:`, a), { success: !1, error: a.message };
    }
  }
  changeViewSize(n, t) {
    try {
      const i = this.webViews.get(n);
      if (!i)
        return { success: !1, error: `Webview with id ${n} not found` };
      const { x: a, y: o, width: s, height: r } = t;
      return i.isActive && i.isShow ? i.view.setBounds({
        x: a,
        y: o,
        width: Math.max(s, 100),
        height: Math.max(r, 100)
      }) : i.view.setBounds(this.getHiddenBounds(n, s, r)), { success: !0 };
    } catch (i) {
      return console.error("Failed to resize all webviews:", i), { success: !1, error: i.message };
    }
  }
  hideWebview(n) {
    const t = this.webViews.get(n);
    return t ? (t.view.setBounds(this.getHiddenBounds(n)), t.isShow = !1, t.view.webContents && !t.view.webContents.isDestroyed() && t.view.webContents.setBackgroundThrottling(!0), { success: !0 }) : { success: !1, error: `Webview with id ${n} not found` };
  }
  hideAllWebview() {
    this.webViews.forEach((n) => {
      n.view.setBounds(this.getHiddenBounds(n.id)), n.isShow = !1, n.view.webContents && !n.view.webContents.isDestroyed() && n.view.webContents.setBackgroundThrottling(!0);
    });
  }
  async showWebview(n) {
    var a;
    let t = this.webViews.get(n);
    if (!t) {
      if (console.log(`Webview ${n} not found, creating new one`), !(await this.createWebview(n, "about:blank?use=0")).success)
        return { success: !1, error: `Failed to create webview ${n}` };
      t = this.webViews.get(n);
    }
    const i = t.view.webContents.getURL();
    return (a = this.win) == null || a.webContents.send("url-updated", i), t.isShow = !0, this.changeViewSize(n, this.size), console.log("showWebview", n, this.size), t.view.webContents && !t.view.webContents.isDestroyed() && t.view.webContents.setBackgroundThrottling(!1), this.win && !this.win.isDestroyed() && this.win.webContents.send("webview-show", n), { success: !0 };
  }
  getShowWebview() {
    return JSON.parse(
      JSON.stringify(
        Array.from(this.webViews.values()).filter((n) => n.isShow).map((n) => n.id)
      )
    );
  }
  destroyWebview(n) {
    var t;
    try {
      const i = this.webViews.get(n);
      return i ? (i.view.webContents.isDestroyed() || (i.view.webContents.removeAllListeners(), i.view.webContents.session.clearCache()), (t = this.win) != null && t.contentView && this.win.contentView.removeChildView(i.view), i.view.webContents.close(), this.webViews.delete(n), console.log(`Webview ${n} destroyed successfully`), { success: !0 }) : { success: !1, error: `Webview with id ${n} not found` };
    } catch (i) {
      return console.error(`Failed to destroy webview ${n}:`, i), { success: !1, error: i.message };
    }
  }
  destroy() {
    Array.from(this.webViews.keys()).forEach((n) => {
      this.destroyWebview(n);
    }), this.webViews.clear();
  }
  cleanupInactiveWebviews() {
    Array.from(this.webViews.entries()).filter(
      ([i, a]) => !a.isActive && !a.isShow && a.currentUrl === "about:blank?use=0"
    ).sort((i, a) => parseInt(i[0]) - parseInt(a[0])).slice(this.maxInactiveWebviews).forEach(([i, a]) => {
      console.log(`Cleaning up inactive webview: ${i}`), this.destroyWebview(i);
    });
  }
}
const _o = S.getPath("userData"), _r = f.dirname(ec(import.meta.url)), Gt = f.join(_r, "../.."), Er = f.join(Gt, "dist"), _e = process.env.VITE_DEV_SERVER_URL, Pr = _e ? f.join(Gt, "public") : Er;
let b = null, Pn = null, Oe = null, ue = null, ee = null, ln = 5001, Ge = null, Ze = 9222, ct = !1, en = null;
const Eo = "persist:session-preview", yt = (e) => {
  if (typeof e != "string") return !1;
  try {
    const n = new URL(e);
    return n.protocol === "http:" || n.protocol === "https:";
  } catch {
    return !1;
  }
};
let M = [], hn = 9223, Je = null;
const zi = f.join(Z.homedir(), ".eigent", "cdp-browsers.json");
function jr(e) {
  return e instanceof Error ? e.message : String(e);
}
function nh(e) {
  return typeof e == "object" && e !== null && "code" in e && (e.code === "EPIPE" || e.code === "ERR_STREAM_DESTROYED");
}
function th() {
  c.transports.console.level !== !1 && (c.transports.console.level = !1);
}
function Cr(e) {
  if (nh(e)) {
    th();
    return;
  }
  setImmediate(() => {
    throw e;
  });
}
process.stdout.on("error", Cr);
process.stderr.on("error", Cr);
function ih() {
  return !!(ee && !ee.killed && ee.exitCode === null && ee.signalCode === null);
}
function Tn(e) {
  !b || b.isDestroyed() || b.webContents.send(
    "backend-ready",
    e.success ? {
      success: !0,
      port: e.port
    } : {
      success: !1,
      error: e.error
    }
  );
}
function ah(e) {
  return !Number.isInteger(e) || e <= 0 || e > 65535 ? Promise.resolve(!1) : new Promise((n) => {
    const t = gn.get(
      `http://127.0.0.1:${e}/health`,
      { timeout: 1e3 },
      (i) => {
        i.resume(), n(i.statusCode === 200);
      }
    );
    t.on("error", () => n(!1)), t.on("timeout", () => {
      t.destroy(), n(!1);
    });
  });
}
function gt() {
  try {
    v.writeFileSync(zi, JSON.stringify(M, null, 2));
  } catch (e) {
    c.error(`[CDP POOL] Failed to save pool: ${e}`);
  }
}
function oh() {
  try {
    v.existsSync(zi) && (M = JSON.parse(v.readFileSync(zi, "utf-8")).map((n) => ({
      ...n,
      isExternal: !0
    })), hn = M.reduce(
      (n, t) => Math.max(n, t.port),
      hn
    ), c.info(
      `[CDP POOL] Loaded ${M.length} browser(s) from disk, lastAssignedPort=${hn}`
    ));
  } catch (e) {
    c.error(`[CDP POOL] Failed to load pool: ${e}`), M = [];
  }
}
function bt() {
  b && !b.isDestroyed() ? (c.info(
    `[CDP POOL] Pushing pool update to frontend (size=${M.length})`
  ), b.webContents.send("cdp-pool-changed", M)) : c.warn("[CDP POOL] Cannot notify: win is null or destroyed");
}
async function Mi(e) {
  try {
    return (await kt.get(`http://localhost:${e}/json/version`, {
      timeout: 1500
    })).status === 200;
  } catch {
    return !1;
  }
}
async function Po() {
  if (M.length === 0) return;
  const e = [...M], n = await Promise.all(
    e.map((s) => Mi(s.port))
  ), t = e.filter((s, r) => !n[r]).map((s) => s.id);
  if (t.length === 0) return;
  const i = new Set(t), a = M.filter((s) => i.has(s.id));
  if (a.length === 0) return;
  M = M.filter((s) => !i.has(s.id));
  const o = a.map((s) => s.port);
  o.length > 0 && (c.info(
    `[CDP POOL] Health-check removed dead ports: ${o.join(", ")}. pool_size=${M.length}`
  ), gt(), bt());
}
function sh() {
  Je && (clearInterval(Je), Je = null), c.info("[CDP POOL] Starting health check (interval=3s)"), Po(), Je = setInterval(Po, 3e3);
}
function Tr() {
  Je && (clearInterval(Je), Je = null);
}
async function rh(e) {
  var n;
  if (e === Ze) {
    c.warn(
      `[CDP CLOSE] Refusing to close port ${e} (Electron app's own CDP port)`
    );
    return;
  }
  try {
    const i = (n = (await kt.get(`http://localhost:${e}/json/version`, {
      timeout: 2e3
    })).data) == null ? void 0 : n.webSocketDebuggerUrl;
    if (!i) {
      c.warn(`[CDP CLOSE] No webSocketDebuggerUrl for port ${e}`);
      return;
    }
    const a = new URL(i), o = Me.randomBytes(16).toString("base64");
    await new Promise((s) => {
      let r = !1;
      const l = () => {
        r || (r = !0, s());
      }, u = gn.request(
        {
          hostname: a.hostname,
          port: a.port,
          path: a.pathname,
          method: "GET",
          headers: {
            Connection: "Upgrade",
            Upgrade: "websocket",
            "Sec-WebSocket-Version": "13",
            "Sec-WebSocket-Key": o
          }
        },
        () => l()
      ), p = setTimeout(() => {
        u.destroy(), l();
      }, 3e3);
      u.on("upgrade", (d, m) => {
        m.on("error", () => {
        });
        const h = Buffer.from(
          JSON.stringify({ id: 1, method: "Browser.close" })
        ), g = Me.randomBytes(4), _ = Buffer.alloc(6);
        _[0] = 129, _[1] = 128 | h.length, g.copy(_, 2);
        const w = Buffer.alloc(h.length);
        for (let k = 0; k < h.length; k++)
          w[k] = h[k] ^ g[k & 3];
        m.write(Buffer.concat([_, w])), c.info(`[CDP CLOSE] Sent Browser.close to port ${e}`), setTimeout(() => {
          clearTimeout(p), m.destroy(), l();
        }, 500);
      }), u.on("error", (d) => {
        c.warn(`[CDP CLOSE] Request error for port ${e}: ${d.message}`), clearTimeout(p), l();
      }), u.end();
    }), c.info(`[CDP CLOSE] Successfully closed browser on port ${e}`);
  } catch (t) {
    c.warn(`[CDP CLOSE] Best-effort close failed for port ${e}: ${t}`);
  }
}
let Ke = [], Kn = !1;
const Dr = f.join(_r, "../preload/index.mjs"), wt = f.join(Er, "index.html"), lt = c.transports.file.getFile().path;
let $r;
$r = jt(Ze).then(async (e) => {
  Ze = e, S.commandLine.appendSwitch("remote-debugging-port", e + "");
  const n = f.join(
    Z.homedir(),
    ".eigent",
    "browser_profiles"
  ), t = f.join(n, `cdp_profile_${e}`);
  try {
    await V.mkdir(t, { recursive: !0 }), c.info(`[CDP BROWSER] Created CDP profile directory at ${t}`);
  } catch (i) {
    c.error(`[CDP BROWSER] Failed to create directory: ${i}`);
  }
  S.commandLine.appendSwitch("user-data-dir", t), c.info(`[CDP BROWSER] Chrome DevTools Protocol enabled on port ${e}`), c.info(`[CDP BROWSER] CDP profile directory: ${t}`), c.info(`[STORAGE] Main app userData: ${S.getPath("userData")}`);
});
S.commandLine.appendSwitch("js-flags", "--max-old-space-size=4096");
S.commandLine.appendSwitch("force-gpu-mem-available-mb", "512");
S.commandLine.appendSwitch("max_old_space_size", "4096");
S.commandLine.appendSwitch("enable-features", "MemoryPressureReduction");
S.commandLine.appendSwitch("renderer-process-limit", "8");
S.commandLine.appendSwitch("disable-features", "Fontations");
en = ca("HTTP_PROXY");
en ? (c.info(`[PROXY] Applying proxy configuration: ${la(en)}`), S.commandLine.appendSwitch("proxy-server", en)) : c.info("[PROXY] No proxy configured");
S.commandLine.appendSwitch("disable-blink-features", "AutomationControlled");
const ch = () => {
  const e = process.versions.chrome || "131.0.0.0";
  switch (process.platform) {
    case "darwin":
      return `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${e} Safari/537.36`;
    case "win32":
      return `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${e} Safari/537.36`;
    case "linux":
      return `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${e} Safari/537.36`;
    default:
      return `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${e} Safari/537.36`;
  }
}, St = ch();
S.userAgentFallback = St;
Ao.registerSchemesAsPrivileged([
  {
    scheme: "localfile",
    privileges: {
      standard: !0,
      secure: !0,
      supportFetchAPI: !0,
      corsEnabled: !1,
      bypassCSP: !1
    }
  }
]);
process.env.APP_ROOT = Gt;
process.env.VITE_PUBLIC = Pr;
Ei.themeSource = "system";
c.transports.console.level = "info";
c.transports.file.level = "info";
c.transports.console.format = "[{level}]{text}";
c.transports.file.format = "[{level}]{text}";
Z.release().startsWith("6.1") && S.disableHardwareAcceleration();
process.platform === "win32" && S.setAppUserModelId(S.getName());
S.requestSingleInstanceLock() || (S.quit(), process.exit(0));
const lh = () => {
  process.env.NODE_ENV === "development" ? S.isDefaultProtocolClient("cynora", process.execPath, [
    f.resolve(process.argv[1])
  ]) || S.setAsDefaultProtocolClient("cynora", process.execPath, [
    f.resolve(process.argv[1])
  ]) : S.setAsDefaultProtocolClient("cynora");
};
function jo(e) {
  if (c.info("enter handleProtocolUrl"), !Kn || !b || b.isDestroyed()) {
    c.info("Window not ready, queuing protocol URL"), Ke.push(e);
    return;
  }
  Ar(e);
}
async function Ar(e) {
  const n = new URL(e);
  if (await qc(e, (s, r) => {
    b && !b.isDestroyed() && b.webContents.send(s, r);
  })) return;
  const i = n.searchParams.get("code"), a = n.searchParams.get("token"), o = n.searchParams.get("share_token");
  if (c.info("urlObj", {
    protocol: n.protocol,
    host: n.host,
    pathname: n.pathname
  }), c.info("code present", !!i), c.info("token present", !!a), c.info("share_token present", !!o), b && !b.isDestroyed()) {
    if (c.info("urlObj.pathname", n.pathname), n.pathname === "/oauth") {
      c.info("oauth");
      const s = n.searchParams.get("provider"), r = n.searchParams.get("code"), l = await Sr(n);
      if (l.handled) {
        b.webContents.send(
          "subscription-auth:codex-status-changed",
          l.error_code ? { error_code: l.error_code } : void 0
        );
        return;
      }
      c.info("protocol oauth", s, !!r), b.webContents.send("oauth-authorized", { provider: s, code: r });
      return;
    }
    if (a) {
      c.info("protocol token received"), b.webContents.send("auth-token-received", a);
      return;
    }
    i && (c.info("protocol code received"), b.webContents.send("auth-code-received", i)), o && b.webContents.send("auth-share-token-received", o);
  } else
    c.error("window not available");
}
function ph() {
  if (Ke.length > 0) {
    if (c.info("Processing queued protocol URLs:", Ke.length), !b || b.isDestroyed() || !Kn) {
      c.warn(
        "Window not ready for processing queued URLs, keeping URLs in queue"
      );
      return;
    }
    const e = [...Ke];
    Ke = [], e.forEach((n) => {
      Ar(n);
    });
  }
}
let bi = null, Co = null;
async function uh() {
  if (bi) return Co;
  const e = await jt(19836, 19900);
  return bi = gn.createServer((n, t) => {
    const i = new URL(n.url || "", `http://localhost:${e}`);
    if (i.pathname === "/auth/callback") {
      const a = i.searchParams.get("token");
      c.info("Auth callback URL:", n.url), c.info("Auth callback token present:", !!a), c.info("Auth callback win available:", !!b && !b.isDestroyed()), t.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }), t.end(`
        <!DOCTYPE html>
        <html><head><title>Login Successful</title>
        <style>
          body { font-family: -apple-system, system-ui, sans-serif; display: flex; justify-content: center; align-items: center; min-height: 100vh; margin: 0; background: #f4f4f9; color: #333; }
          .container { padding: 40px; background: white; border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.1); text-align: center; }
        </style></head>
        <body><div class="container">
          <h1>Login Successful</h1>
          <p>You can close this tab and return to Cynora.</p>
        </div></body></html>
      `), a && b && !b.isDestroyed() && (c.info("Auth callback received token"), b.webContents.send("auth-token-received", a), b.show(), b.focus());
    } else
      t.writeHead(404), t.end("Not Found");
  }), bi.listen(e), Co = e, c.info(`Auth callback server started on port ${e}`), e;
}
const dh = () => {
  S.on("second-instance", (e, n) => {
    c.info("second-instance", n);
    const t = n.find((i) => i.startsWith("cynora://"));
    t && jo(t), b && b.show();
  }), S.on("open-url", (e, n) => {
    c.info("open-url"), e.preventDefault(), jo(n);
  });
}, mh = () => {
  lh(), dh();
}, To = () => {
  const e = S.getPath("userData");
  return f.join(e, "logs", "main.log");
}, fh = {
  win32: {
    chrome: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    edge: "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    firefox: "C:\\Program Files\\Mozilla Firefox\\firefox.exe",
    qq: "C:\\Program Files\\Tencent\\QQBrowser\\QQBrowser.exe",
    360: f.join(
      Re(),
      "AppData\\Local\\360Chrome\\Chrome\\Application\\360chrome.exe"
    ),
    arc: f.join(Re(), "AppData\\Local\\Arc\\User Data\\Arc.exe"),
    dia: f.join(Re(), "AppData\\Local\\Dia\\Application\\dia.exe"),
    fellou: f.join(
      Re(),
      "AppData\\Local\\Fellou\\Application\\fellou.exe"
    )
  },
  darwin: {
    chrome: "/Applications/Google Chrome.app",
    edge: "/Applications/Microsoft Edge.app",
    firefox: "/Applications/Firefox.app",
    safari: "/Applications/Safari.app",
    arc: "/Applications/Arc.app",
    dia: "/Applications/Dia.app",
    fellou: "/Applications/Fellou.app"
  }
}, hh = async () => S.getLocale() === "zh-CN" ? "zh-cn" : "en", ye = (e, n) => {
  if (!e)
    throw new Error(`${n} not initialized`);
  return e;
};
function vh() {
  Hf(P), P.handle("get-auth-callback-url", async () => `http://localhost:${await uh()}/auth/callback`), P.handle("get-browser-port", () => (c.info("Getting browser port"), Ze)), P.handle(
    "set-browser-port",
    (t, i, a = !1) => (c.info(`Setting browser port to ${i}, external: ${a}`), Ze = i, ct = a, { success: !0, port: Ze, use_external_cdp: ct })
  ), P.handle("get-use-external-cdp", () => (c.info(`Getting use_external_cdp: ${ct}`), ct)), P.handle("get-cdp-browsers", () => (c.debug(`[CDP POOL] GET pool (size=${M.length})`), M)), P.handle(
    "add-cdp-browser",
    (t, i, a, o) => {
      const s = M.find((l) => l.port === i);
      if (s)
        return c.warn(
          `[CDP POOL] ADD rejected: port ${i} already exists (id=${s.id})`
        ), {
          success: !1,
          error: "Browser with this port already exists"
        };
      const r = {
        id: `cdp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        port: i,
        isExternal: a,
        name: o,
        addedAt: Date.now()
      };
      return M.push(r), gt(), bt(), c.info(
        `[CDP POOL] ADD: port=${i}, isExternal=${a}, id=${r.id}, pool_size=${M.length}`
      ), { success: !0, browser: r };
    }
  ), P.handle(
    "remove-cdp-browser",
    async (t, i, a = !0) => {
      const o = M.findIndex((r) => r.id === i);
      if (o === -1)
        return c.warn(`[CDP POOL] REMOVE: browser not found: ${i}`), { success: !1, error: "Browser not found" };
      const s = M.splice(o, 1)[0];
      return a && await rh(s.port), gt(), bt(), c.info(
        `[CDP POOL] REMOVE: port=${s.port}, id=${s.id}, closed=${a}, pool_size=${M.length}`
      ), { success: !0, browser: s };
    }
  ), P.handle("launch-cdp-browser", async () => {
    try {
      let t = null;
      for (let h = hn + 1; h < 9300; h++)
        if (!await Mi(h)) {
          t = h;
          break;
        }
      if (t === null) {
        for (let h = 9224; h <= hn && h < 9300; h++)
          if (!M.some((g) => g.port === h) && !await Mi(h)) {
            t = h;
            break;
          }
      }
      if (t === null)
        return { success: !1, error: "No available port in 9224-9299" };
      const i = process.platform;
      let a;
      if (i === "darwin")
        a = f.join(Re(), "Library/Caches/ms-playwright");
      else if (i === "linux")
        a = f.join(Re(), ".cache/ms-playwright");
      else if (i === "win32")
        a = f.join(Re(), "AppData/Local/ms-playwright");
      else
        return { success: !1, error: `Unsupported platform: ${i}` };
      if (!me(a))
        return {
          success: !1,
          error: "Playwright Chromium not found. Please run: npx playwright install chromium"
        };
      const o = v.readdirSync(a).filter((h) => h.startsWith("chromium-")).sort().reverse();
      if (o.length === 0)
        return {
          success: !1,
          error: "No Playwright Chromium found. Run: npx playwright install chromium"
        };
      const s = {
        darwin: (h) => [
          f.join(
            h,
            "chrome-mac-arm64/Chromium.app/Contents/MacOS/Chromium"
          ),
          f.join(
            h,
            "chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing"
          ),
          f.join(h, "chrome-mac/Chromium.app/Contents/MacOS/Chromium"),
          f.join(
            h,
            "chrome-mac/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing"
          )
        ],
        linux: (h) => [f.join(h, "chrome-linux/chrome")],
        win32: (h) => [
          f.join(h, "chrome-win64/chrome.exe"),
          f.join(h, "chrome-win/chrome.exe")
        ]
      };
      let r = null;
      for (const h of o) {
        const g = f.join(a, h), w = s[i](g).find((k) => me(k));
        if (w) {
          r = w;
          break;
        }
      }
      if (!r)
        return { success: !1, error: "Chromium executable not found" };
      const l = f.join(
        S.getPath("userData"),
        `cdp_browser_profile_${t}`
      );
      me(l) || await V.mkdir(l, { recursive: !0 });
      const u = ga(
        r,
        [
          `--remote-debugging-port=${t}`,
          `--user-data-dir=${l}`,
          "--no-first-run",
          "--no-default-browser-check",
          "--disable-blink-features=AutomationControlled",
          "about:blank"
        ],
        { detached: !1, stdio: "ignore" }
      );
      u.on(
        "error",
        (h) => c.error(`[CDP LAUNCH] Process error port=${t}: ${h}`)
      );
      let p = null;
      const d = Date.now();
      for (; Date.now() - d < 5e3; ) {
        try {
          const h = await kt.get(
            `http://localhost:${t}/json/version`,
            { timeout: 1e3 }
          );
          if (h.status === 200) {
            p = h.data;
            break;
          }
        } catch {
        }
        await new Promise((h) => setTimeout(h, 300));
      }
      if (!p)
        return u.kill(), {
          success: !1,
          error: `Browser not responding on port ${t} after 5s`
        };
      const m = {
        id: `cdp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        port: t,
        isExternal: !1,
        name: `Launched Browser (${t})`,
        addedAt: Date.now()
      };
      return M.push(m), hn = t, gt(), bt(), c.info(
        `[CDP LAUNCH] Success: port=${t}, id=${m.id}, pool_size=${M.length}`
      ), { success: !0, port: t, data: p };
    } catch (t) {
      return c.error(`[CDP LAUNCH] Failed: ${t}`), { success: !1, error: t.message };
    }
  }), P.handle("get-app-version", () => S.getVersion()), P.handle("get-backend-port", () => ln), P.handle("restart-app", async () => {
    c.info("[RESTART] Restarting app to apply user profile changes"), await ya(), setTimeout(() => {
      S.relaunch(), S.quit();
    }, 100);
  }), P.handle("restart-backend", async () => {
    try {
      const t = await jh();
      return t.success && c.info("Backend restart completed successfully"), t;
    } catch (t) {
      return c.error("Failed to restart backend:", t), { success: !1, error: jr(t) };
    }
  }), P.handle("get-system-language", hh), P.handle("is-fullscreen", () => (b == null ? void 0 : b.isFullScreen()) || !1), P.handle("get-home-dir", () => process.platform === "win32" ? process.env.USERPROFILE : process.env.HOME), P.handle("get-email-folder-path", async (t, i) => _n(i)), P.handle(
    "execute-command",
    async (t, i, a) => {
      c.info("execute-command", i);
      const { MCP_REMOTE_CONFIG_DIR: o } = _n(a);
      try {
        const { spawn: s } = await import("child_process"), r = i;
        c.info(" start execute command:", r);
        const [l, ...u] = r.split(" ");
        return c.info("start execute command:", r.split(" ")), console.log(l, u), new Promise((p) => {
          const d = s(l, u, {
            cwd: process.cwd(),
            env: { ...process.env, MCP_REMOTE_CONFIG_DIR: o },
            stdio: ["pipe", "pipe", "pipe"]
          });
          let m = "", h = "";
          d.stdout.on("data", (g) => {
            const _ = g.toString();
            m += _, c.info("Real-time output:", _.trim());
          }), d.stderr.on("data", (g) => {
            const _ = g.toString();
            if (h += _, _.includes("OAuth callback server running at")) {
              const w = _.split("OAuth callback server running at")[1].trim();
              if (c.info("detect OAuth callback URL:", w), b && !b.isDestroyed()) {
                const k = w.match(/^https?:\/\/[^:\n]+:\d+/), E = k ? k[0] : null;
                c.info("cleanedUrl", E), b.webContents.send("oauth-callback-url", {
                  url: E,
                  provider: "notion"
                  // TODO: can be set dynamically according to actual situation
                });
              }
            }
            _.includes("Press Ctrl+C to exit") && d.kill(), c.info(" real-time error output:", _.trim());
          }), d.on("close", (g) => {
            c.info(` command execute complete, exit code: ${g}`), p({ success: g === null, stdout: m, stderr: h });
          }), d.on("error", (g) => {
            c.error(" command execute error:", g), p({ success: !1, error: g.message });
          });
        });
      } catch (s) {
        return c.error(" command execute failed:", s), { success: !1, error: s.message };
      }
    }
  ), P.handle("read-file-dataurl", async (t, i) => {
    try {
      const a = v.readFileSync(i);
      return `data:${Zr.getType(f.extname(i)) || "application/octet-stream"};base64,${a.toString("base64")}`;
    } catch (a) {
      throw c.error("Failed to read file as data URL:", i, a), new Error(`Failed to read file: ${a.message}`);
    }
  }), P.handle("export-log", async () => {
    try {
      let t = lt;
      if (!v.existsSync(t)) {
        const m = To();
        if (v.existsSync(m))
          t = m;
        else
          return { success: !1, error: "no log file" };
      }
      if (await V.access(t, v.constants.R_OK), (await V.stat(t)).size === 0)
        return { success: !0, data: "log file is empty" };
      const a = await V.readFile(t, "utf-8"), o = S.getVersion(), s = process.platform, r = process.arch, l = `${s}-${r}`, u = `cynora-${o}-${l}-${Date.now()}.log`, { canceled: p, filePath: d } = await Xn.showSaveDialog({
        title: "save log file",
        defaultPath: u,
        filters: [{ name: "log file", extensions: ["log", "txt"] }]
      });
      return p || !d ? { success: !1, error: "" } : (await V.writeFile(d, a, "utf-8"), { success: !0, savedPath: d });
    } catch (t) {
      return { success: !1, error: t.message };
    }
  }), P.handle(
    "export-camel-log",
    async (t, i, a, o, s) => {
      try {
        if (typeof i != "string" || !i)
          return { success: !1, error: "Missing email" };
        const l = ye(ue, "FileReader").getCamelLogEntries(
          i,
          a,
          o,
          s
        );
        if (l.length === 0)
          return { success: !1, error: "no log file" };
        const p = `cynora-camel-logs-${S.getVersion()}-${Date.now()}.zip`, { canceled: d, filePath: m } = await Xn.showSaveDialog({
          title: "Save Camel logs",
          defaultPath: p,
          filters: [{ name: "ZIP archive", extensions: ["zip"] }]
        });
        return d || !m ? { success: !1, error: "" } : (await Cm(m, l), { success: !0, savedPath: m });
      } catch (r) {
        return c.error("export-camel-log failed:", r), { success: !1, error: r.message };
      }
    }
  ), P.handle("get-diagnostics-info", async () => ({
    version: S.getVersion(),
    platform: process.platform,
    arch: process.arch
  })), P.handle(
    "export-diagnostics-zip",
    async (t, i) => {
      try {
        const a = typeof (i == null ? void 0 : i.description) == "string" ? i.description.trim() : "";
        if (!a)
          return { success: !1, error: "Description is required" };
        const o = typeof (i == null ? void 0 : i.steps) == "string" ? i.steps.trim() : "", s = [];
        v.existsSync(lt) && s.push({ src: lt, destName: "electron-main.log" });
        const r = To();
        if (v.existsSync(r) && f.resolve(r) !== f.resolve(lt) && s.push({
          src: r,
          destName: "electron-userdata-logs.log"
        }), s.length === 0)
          return { success: !1, error: "no log file" };
        const l = S.getVersion(), u = process.platform, p = process.arch, d = [
          "Cynora bug report",
          "=================",
          "",
          `App version: ${l}`,
          `OS: ${u} (${p})`,
          "",
          "Description",
          "-----------",
          a,
          "",
          ...o ? ["Steps to reproduce", "-------------------", o, ""] : []
        ].join(`
`), m = `cynora-diagnostics-${l}-${Date.now()}.zip`, { canceled: h, filePath: g } = await Xn.showSaveDialog({
          title: "Save diagnostics",
          defaultPath: m,
          filters: [{ name: "ZIP archive", extensions: ["zip"] }]
        });
        return h || !g ? { success: !1, error: "" } : (await Dm(g, d, s), { success: !0, savedPath: g });
      } catch (a) {
        return c.error("export-diagnostics-zip failed:", a), { success: !1, error: a.message };
      }
    }
  ), P.handle("open-mailto", async (t, i) => {
    try {
      return typeof i != "string" || !i.startsWith("mailto:") ? { success: !1, error: "Invalid mailto URL" } : (await be.openExternal(i), { success: !0 });
    } catch (a) {
      return { success: !1, error: a.message };
    }
  }), P.handle("open-external", async (t, i) => {
    try {
      return yt(i) ? (await be.openExternal(i), { success: !0 }) : { success: !1, error: "Invalid external URL" };
    } catch (a) {
      return { success: !1, error: a.message };
    }
  }), P.handle(
    "upload-log",
    async (t, i, a, o, s) => {
      let r = null;
      try {
        if (!i || !a || !o || !s)
          return { success: !1, error: "Missing required parameters" };
        const l = a.replace(/[^a-zA-Z0-9_-]/g, "");
        if (!l)
          return { success: !1, error: "Invalid task ID" };
        const { MCP_REMOTE_CONFIG_DIR: u } = _n(i), p = `task_${l}`, d = f.join(u, p);
        if (!v.existsSync(d))
          return { success: !1, error: "Log folder not found" };
        r = f.join(u, `${p}.zip`), await Qs(d, r);
        const m = new Xp(), h = v.createReadStream(r);
        m.append("file", h), m.append("task_id", l);
        const g = await kt.post(
          o + "/api/chat/logs",
          m,
          {
            headers: {
              "Content-Type": "multipart/form-data",
              Authorization: `Bearer ${s}`
            },
            timeout: 6e4,
            // 60 second timeout
            maxContentLength: 1 / 0,
            maxBodyLength: 1 / 0
          }
        );
        return h.destroy(), g.status === 200 ? { success: !0, data: g.data } : { success: !1, error: g.data };
      } catch (l) {
        return c.error("Failed to upload log:", l), { success: !1, error: l.message || "Upload failed" };
      } finally {
        if (r && v.existsSync(r))
          try {
            v.unlinkSync(r);
          } catch (l) {
            c.error("Failed to clean up zip file:", l);
          }
      }
    }
  ), P.handle("mcp-install", async (t, i, a) => {
    if (a.args && typeof a.args == "string")
      try {
        a.args = JSON.parse(a.args);
      } catch {
        a.args = a.args.split(",").map((s) => s.trim()).filter((s) => s !== "");
      }
    return Yf(i, a), { success: !0 };
  }), P.handle("mcp-remove", async (t, i) => (Qf(i), { success: !0 })), P.handle("mcp-update", async (t, i, a) => {
    if (a.args && typeof a.args == "string")
      try {
        a.args = JSON.parse(a.args);
      } catch {
        a.args = a.args.split(",").map((s) => s.trim()).filter((s) => s !== "");
      }
    return Zf(i, a), { success: !0 };
  }), P.handle("mcp-list", async () => Ht()), P.handle("check-install-browser", async () => {
    try {
      const t = process.platform, i = {}, a = fh[t];
      if (!a)
        return c.warn(`not support current platform: ${t}`), {};
      for (const [o, s] of Object.entries(a))
        i[o] = me(s);
      return i;
    } catch (t) {
      return c.error("Failed to check browser installation:", t), {};
    }
  }), P.handle("start-browser-import", async (t, i) => {
    const a = process.platform === "win32", o = process.env.LOCALAPPDATA || "", s = process.env.APPDATA || "", r = Z.homedir(), l = {
      chrome: a ? `${o}\\Google\\Chrome\\User Data\\Default` : `${r}/Library/Application Support/Google/Chrome/Default`,
      edge: a ? `${o}\\Microsoft\\Edge\\User Data\\Default` : `${r}/Library/Application Support/Microsoft Edge/Default`,
      firefox: a ? `${s}\\Mozilla\\Firefox\\Profiles` : `${r}/Library/Application Support/Firefox/Profiles`,
      qq: `${o}\\Tencent\\QQBrowser\\User Data\\Default`,
      360: `${o}\\360Chrome\\Chrome\\User Data\\Default`,
      arc: a ? `${o}\\Arc\\User Data\\Default` : `${r}/Library/Application Support/Arc/Default`,
      dia: `${o}\\Dia\\User Data\\Default`,
      fellou: `${o}\\Fellou\\User Data\\Default`,
      safari: `${r}/Library/Safari`
    };
    Object.keys(l).forEach((d) => {
      const m = i.find((h) => h.browserId === d);
      (!m || !m.checked) && delete l[d];
    });
    const u = {};
    for (const [d, m] of Object.entries(l))
      u[d] = v.existsSync(m) ? m : null;
    const p = S.getPath("userData");
    for (const [d, m] of Object.entries(u))
      m && await Pm(d, m, p);
    return { success: !0 };
  }), P.on("window-close", (t, i) => {
    var a;
    return i.isForceQuit ? (a = S) == null ? void 0 : a.quit() : b == null ? void 0 : b.close();
  }), P.on("window-minimize", () => b == null ? void 0 : b.minimize()), P.on("window-toggle-maximize", () => {
    b != null && b.isMaximized() ? b == null || b.unmaximize() : b == null || b.maximize();
  }), P.handle("select-file", async (t, i = {}) => {
    const a = await Xn.showOpenDialog(b, {
      properties: ["openFile", "multiSelections"],
      ...i
    });
    if (!a.canceled && a.filePaths.length > 0) {
      const o = a.filePaths.map((s) => ({
        filePath: s,
        fileName: s.split(/[/\\]/).pop() || ""
      }));
      return {
        success: !0,
        files: o,
        fileCount: o.length
      };
    }
    return {
      success: !1,
      canceled: a.canceled
    };
  }), P.handle(
    "process-dropped-files",
    async (t, i) => {
      try {
        const a = i.filter((o) => o.path).map((o) => ({
          filePath: v.realpathSync(o.path),
          fileName: o.name
        }));
        return a.length === 0 ? {
          success: !1,
          error: "No valid file paths found"
        } : {
          success: !0,
          files: a
        };
      } catch (a) {
        return c.error("Failed to process dropped files:", a), {
          success: !1,
          error: a.message
        };
      }
    }
  ), P.handle(
    "save-pasted-file",
    async (t, i, a) => {
      try {
        const o = f.join(S.getPath("temp"), "eigent-pasted");
        await V.mkdir(o, { recursive: !0 });
        const s = (/* @__PURE__ */ new Date()).toISOString().replace(/[-:]/g, "").replace(/\..+/, "").replace("T", "-"), r = (i || "pasted-file").replace(/[^\w.-]+/g, "_"), l = Me.randomUUID(), u = f.join(o, `${s}-${l}-${r}`);
        return await V.writeFile(u, Buffer.from(new Uint8Array(a))), { success: !0, filePath: u, fileName: r };
      } catch (o) {
        return c.error("Failed to save pasted file:", o), { success: !1, error: o.message };
      }
    }
  ), P.handle("reveal-in-folder", async (t, i) => {
    try {
      const a = await v.promises.stat(i.replace(/\/$/, "")).catch(() => null);
      a && a.isDirectory() ? be.openPath(i) : be.showItemInFolder(i);
    } catch (a) {
      c.error("reveal in folder failed", a);
    }
  }), P.handle("read-file", async (t, i) => {
    try {
      if (c.info("Reading file:", i), !v.existsSync(i))
        return c.error("File does not exist:", i), { success: !1, error: "File does not exist" };
      if ((await V.stat(i)).isDirectory())
        return c.error("Path is a directory, not a file:", i), { success: !1, error: "Path is a directory, not a file" };
      const o = await V.readFile(i);
      return {
        success: !0,
        data: o,
        size: o.length
      };
    } catch (a) {
      return c.error("Failed to read file:", i, a), {
        success: !1,
        error: a.message || "Failed to read file"
      };
    }
  }), P.handle("delete-folder", async (t, i) => {
    const { MCP_REMOTE_CONFIG_DIR: a } = _n(i);
    try {
      return c.info("Deleting folder:", a), v.existsSync(a) ? (await V.stat(a)).isDirectory() ? (await V.rm(a, { recursive: !0, force: !0 }), c.info("Folder deleted successfully:", a), {
        success: !0,
        message: "Folder deleted successfully"
      }) : (c.error("Path is not a directory:", a), { success: !1, error: "Path is not a directory" }) : (c.error("Folder does not exist:", a), { success: !1, error: "Folder does not exist" });
    } catch (o) {
      return c.error("Failed to delete folder:", a, o), {
        success: !1,
        error: o.message || "Failed to delete folder"
      };
    }
  }), P.handle("get-mcp-config-path", async (t, i) => {
    try {
      const { MCP_REMOTE_CONFIG_DIR: a, tempEmail: o } = _n(i);
      return c.info("Getting MCP config path for email:", i), c.info("MCP config path:", a), {
        success: a,
        path: a,
        tempEmail: o
      };
    } catch (a) {
      return c.error("Failed to get MCP config path:", a), {
        success: !1,
        error: a.message || "Failed to get MCP config path"
      };
    }
  }), P.handle(
    "get-project-folder-path",
    async (t, i, a, o) => ye(ue, "FileReader").createProjectStructure(i, a, o).path
  ), P.handle(
    "open-in-ide",
    async (t, i, a) => {
      const s = (() => {
        const r = process.platform, l = Re();
        if (a === "vscode") {
          if (r === "darwin") {
            const u = [
              "/Applications/Visual Studio Code.app/Contents/Resources/app/bin/code",
              "/usr/local/bin/code"
            ];
            for (const p of u)
              if (me(p)) return p;
            return c.warn(
              "[IDE] VS Code not found on macOS, using system file manager"
            ), "";
          } else if (r === "win32") {
            const u = [
              f.join(
                l,
                "AppData",
                "Local",
                "Programs",
                "Microsoft VS Code",
                "bin",
                "code.cmd"
              ),
              f.join(
                l,
                "AppData",
                "Local",
                "Programs",
                "Microsoft VS Code",
                "Code.exe"
              ),
              "C:\\Program Files\\Microsoft VS Code\\bin\\code.cmd",
              "C:\\Program Files\\Microsoft VS Code\\Code.exe"
            ];
            for (const p of u)
              if (me(p)) return p;
            return c.warn(
              "[IDE] VS Code not found on Windows, using system file manager"
            ), "";
          }
          return "code";
        } else if (a === "cursor") {
          if (r === "darwin") {
            const u = [
              "/Applications/Cursor.app/Contents/Resources/app/bin/cursor",
              "/usr/local/bin/cursor"
            ];
            for (const p of u)
              if (me(p)) return p;
            return c.warn(
              "[IDE] Cursor not found on macOS, using system file manager"
            ), "";
          } else if (r === "win32") {
            const u = [
              f.join(
                l,
                "AppData",
                "Local",
                "Programs",
                "Cursor",
                "resources",
                "app",
                "bin",
                "cursor.cmd"
              ),
              f.join(
                l,
                "AppData",
                "Local",
                "Programs",
                "Cursor",
                "Cursor.exe"
              ),
              f.join(l, "AppData", "Local", "Cursor", "Cursor.exe")
            ];
            for (const p of u)
              if (me(p)) return p;
            return c.warn(
              "[IDE] Cursor not found on Windows, using system file manager"
            ), "";
          }
          return "cursor";
        }
        return "";
      })();
      if (!s) {
        const r = await be.openPath(i);
        return r ? (c.error("[IDE] shell.openPath error:", r), { success: !1, error: r }) : { success: !0 };
      }
      return new Promise((r) => {
        const l = ga(s, [i], {
          shell: !0,
          stdio: "ignore",
          detached: !0
        });
        l.unref(), l.on("error", (u) => {
          c.warn(
            `[IDE] ${s} not found, falling back to system file manager:`,
            u.message
          ), be.openPath(i).then((p) => {
            r(
              p ? { success: !1, error: p } : { success: !0 }
            );
          });
        }), l.on("spawn", () => {
          r({ success: !0 });
        });
      });
    }
  ), P.handle("get-env-path", async (t, i) => ot(i)), P.handle("get-env-has-key", async (t, i, a) => {
    const o = ot(i);
    let s = "";
    try {
      s = v.existsSync(o) ? v.readFileSync(o, "utf-8") : "";
    } catch (l) {
      c.error("env-remove error:", l);
    }
    return { success: s.split(/\r?\n/).some((l) => l.startsWith(a + "=")) };
  }), P.handle("env-write", async (t, i, { key: a, value: o }) => {
    const s = ot(i);
    let r = "";
    try {
      r = v.existsSync(s) ? v.readFileSync(s, "utf-8") : "";
    } catch (m) {
      c.error("env-write error:", m);
    }
    let l = r.split(/\r?\n/);
    l = mo(l, { [a]: o }), v.writeFileSync(s, l.join(`
`), "utf-8");
    const u = f.join(Z.homedir(), ".eigent", ".env");
    let p = "";
    try {
      p = v.existsSync(u) ? v.readFileSync(u, "utf-8") : "";
    } catch (m) {
      c.error("global env-write read error:", m);
    }
    let d = p.split(/\r?\n/);
    d = mo(d, { [a]: o });
    try {
      v.writeFileSync(u, d.join(`
`), "utf-8"), c.info(`env-write: wrote ${a} to both user and global .env files`);
    } catch (m) {
      c.error("global env-write error:", m);
    }
    return { success: !0 };
  }), P.handle("env-remove", async (t, i, a) => {
    c.info("env-remove", a);
    const o = ot(i);
    let s = "";
    try {
      s = v.existsSync(o) ? v.readFileSync(o, "utf-8") : "";
    } catch (u) {
      c.error("env-remove error:", u);
    }
    let r = s.split(/\r?\n/);
    r = fo(r, a), v.writeFileSync(o, r.join(`
`), "utf-8"), c.info("env-remove success", o);
    const l = f.join(Z.homedir(), ".eigent", ".env");
    try {
      let p = (v.existsSync(l) ? v.readFileSync(l, "utf-8") : "").split(/\r?\n/);
      p = fo(p, a), v.writeFileSync(l, p.join(`
`), "utf-8"), c.info(
        `env-remove: removed ${a} from both user and global .env files`
      );
    } catch (u) {
      c.error("global env-remove error:", u);
    }
    return { success: !0 };
  });
  const e = /* @__PURE__ */ new Set(["HTTP_PROXY", "HTTPS_PROXY"]);
  P.handle("read-global-env", async (t, i) => e.has(i) ? { value: ca(i) } : (c.warn(`[ENV] Blocked read of disallowed global env key: ${i}`), { value: null })), P.handle("open-win", (t, i) => {
    const a = new tn({
      webPreferences: {
        preload: Dr,
        nodeIntegration: !0,
        contextIsolation: !1
      }
    });
    _e ? a.loadURL(`${_e}#${i}`) : a.loadFile(wt, { hash: i });
  }), P.handle(
    "open-file",
    async (t, i, a, o) => ye(ue, "FileReader").openFile(i, a, o)
  ), P.handle("download-file", async (t, i) => {
    try {
      const a = await import("https"), o = await import("http"), r = new URL(i).pathname.split("/").pop() || "download", l = f.join(S.getPath("downloads"), r), u = v.createWriteStream(l), p = i.startsWith("https:") ? a : o;
      return new Promise((d, m) => {
        p.get(i, (g) => {
          if (g.statusCode !== 200) {
            m(new Error(`HTTP ${g.statusCode}`));
            return;
          }
          g.pipe(u), u.on("finish", () => {
            u.close(), be.showItemInFolder(l), d({ success: !0, path: l });
          }), u.on("error", (_) => {
            m(_);
          });
        }).on("error", (g) => {
          m(g);
        });
      });
    } catch (a) {
      return c.error("Download file error:", a), { success: !1, error: a.message };
    }
  }), P.handle(
    "get-file-list",
    async (t, i, a, o, s) => ye(ue, "FileReader").getFileList(i, a, o, s)
  ), P.handle(
    "delete-task-files",
    async (t, i, a, o) => ye(ue, "FileReader").deleteTaskFiles(i, a, o)
  ), P.handle(
    "create-project-structure",
    async (t, i, a, o) => ye(ue, "FileReader").createProjectStructure(i, a, o)
  ), P.handle("get-project-list", async (t, i) => ye(ue, "FileReader").getProjectList(i)), P.handle(
    "get-tasks-in-project",
    async (t, i, a) => ye(ue, "FileReader").getTasksInProject(i, a)
  ), P.handle(
    "move-task-to-project",
    async (t, i, a, o) => ye(ue, "FileReader").moveTaskToProject(i, a, o)
  ), P.handle(
    "get-project-file-list",
    async (t, i, a, o) => ye(ue, "FileReader").getProjectFileList(i, a, o)
  ), P.handle("get-log-folder", async (t, i) => ye(ue, "FileReader").getLogFolder(i)), [
    { name: "capture-webview", method: "captureWebview" },
    { name: "create-webview", method: "createWebview" },
    { name: "hide-webview", method: "hideWebview" },
    { name: "show-webview", method: "showWebview" },
    { name: "change-view-size", method: "changeViewSize" },
    { name: "hide-all-webview", method: "hideAllWebview" },
    { name: "get-active-webview", method: "getActiveWebview" },
    { name: "set-size", method: "setSize" },
    { name: "get-show-webview", method: "getShowWebview" },
    { name: "webview-destroy", method: "destroyWebview" }
  ].forEach(({ name: t, method: i }) => {
    P.handle(t, async (a, ...o) => ye(Oe, "WebViewManager")[i](...o));
  }), P.handle("install-dependencies", async () => {
    try {
      if (b === null) throw new Error("Window is null");
      if (ki)
        return c.info("[DEPS INSTALL] Installation already in progress, waiting..."), await _i, {
          success: !0,
          message: "Installation completed by another process"
        };
      c.info("[DEPS INSTALL] Manual installation/retry triggered"), ki = !0, _i = sr({
        win: b,
        forceInstall: !0
      }).finally(() => {
        ki = !1;
      });
      const t = await _i;
      return t.success ? (c.info("[DEPS INSTALL] Manual installation succeeded"), b.isDestroyed() || (b.webContents.send("install-dependencies-complete", {
        success: !0,
        code: 0
      }), c.info(
        "[DEPS INSTALL] Sent install-dependencies-complete event after retry"
      )), await Ir(), { success: !0, isInstalled: t.success }) : (c.error("[DEPS INSTALL] Manual installation failed:", t.message), { success: !1, error: t.message });
    } catch (t) {
      return c.error("[DEPS INSTALL] Manual installation error:", t), { success: !1, error: t.message };
    }
  }), P.handle("check-tool-installed", async () => {
    try {
      return { success: !0, isInstalled: (await ar()).success };
    } catch (t) {
      return { success: !1, error: t.message };
    }
  }), P.handle("get-installation-status", async () => {
    try {
      const { isInstalling: t, hasLockFile: i } = await tf();
      return {
        success: !0,
        isInstalling: t,
        hasLockFile: i,
        timestamp: Date.now()
      };
    } catch (t) {
      return { success: !1, error: t.message };
    }
  }), Kf();
}
const xh = () => {
  const e = f.join(Z.homedir(), ".eigent"), n = [
    e,
    f.join(e, "bin"),
    f.join(e, "cache"),
    f.join(e, "venvs"),
    f.join(e, "runtime"),
    f.join(e, "skills")
  ];
  for (const t of n)
    v.existsSync(t) || (c.info(`Creating directory: ${t}`), v.mkdirSync(t, { recursive: !0 }));
  c.info(".eigent directory structure ensured");
}, wi = f.join(Z.homedir(), ".eigent", "skills"), Or = "SKILL.md", va = ".eigent-example-skill", Lr = () => {
  if (S.isPackaged)
    return f.join(process.resourcesPath, "example-skills");
  const e = f.join(Gt, "resources", "example-skills");
  return me(e) ? e : f.join(S.getAppPath(), "resources", "example-skills");
};
async function Wi(e, n) {
  await V.mkdir(n, { recursive: !0 });
  const t = await V.readdir(e, { withFileTypes: !0 });
  for (const i of t) {
    if (i.isSymbolicLink()) continue;
    const a = f.join(e, i.name), o = f.join(n, i.name);
    i.isDirectory() ? await Wi(a, o) : await V.copyFile(a, o);
  }
}
function yh(e) {
  var t;
  const n = e.match(/^\s*name\s*:\s*(.+)$/m);
  return ((t = n == null ? void 0 : n[1]) == null ? void 0 : t.trim().replace(/^['"]|['"]$/g, "")) || null;
}
async function Do(e) {
  try {
    const n = await V.readFile(
      f.join(e, Or),
      "utf-8"
    );
    return yh(n);
  } catch {
    return null;
  }
}
async function gh(e, n) {
  if (me(f.join(e, va))) return !0;
  const [t, i] = await Promise.all([
    Do(e),
    Do(n)
  ]);
  return !!t && t === i;
}
async function Si(e, n) {
  await V.writeFile(
    f.join(e, va),
    `source=${n}
`,
    "utf-8"
  );
}
async function $o(e, n = /* @__PURE__ */ new Set()) {
  const t = /* @__PURE__ */ new Map(), i = async (a) => {
    const o = await V.readdir(a, { withFileTypes: !0 });
    for (const s of o) {
      if (s.isSymbolicLink() || n.has(s.name)) continue;
      const r = f.join(a, s.name);
      s.isDirectory() ? await i(r) : s.isFile() && t.set(f.relative(e, r), r);
    }
  };
  return await i(e), t;
}
async function bh(e, n) {
  const [t, i] = await Promise.all([
    $o(e),
    $o(n, /* @__PURE__ */ new Set([va]))
  ]);
  if (t.size !== i.size) return !1;
  for (const [a, o] of t) {
    const s = i.get(a);
    if (!s) return !1;
    const [r, l] = await Promise.all([
      V.readFile(o),
      V.readFile(s)
    ]);
    if (!r.equals(l)) return !1;
  }
  return !0;
}
async function wh() {
  me(wi) || await V.mkdir(wi, { recursive: !0 });
  const e = Lr();
  if (!me(e)) {
    c.warn("Example skills source dir missing:", e);
    return;
  }
  const n = await V.readdir(e, { withFileTypes: !0 });
  let t = 0, i = 0;
  for (const a of n) {
    if (!a.isDirectory() || a.name.startsWith(".")) continue;
    const o = f.join(e, a.name, Or);
    if (!me(o)) continue;
    const s = f.join(wi, a.name), r = f.join(e, a.name);
    if (!me(s)) {
      await Wi(r, s), await Si(s, a.name), t++;
      continue;
    }
    const l = await V.stat(s).catch(() => null);
    if (l != null && l.isDirectory()) {
      if (!await gh(s, r)) {
        c.warn("Skipping default skill sync due to local conflict:", s);
        continue;
      }
      if (await bh(r, s)) {
        await Si(s, a.name);
        continue;
      }
      await V.rm(s, { recursive: !0, force: !0 }), await Wi(r, s), await Si(s, a.name), i++;
    }
  }
  (t > 0 || i > 0) && c.info(
    `Synced default skill(s) to ~/.eigent/skills: copied=${t} updated=${i} from`,
    e
  );
}
async function Sh() {
  await wh();
}
const Ir = async () => {
  c.info("[DEPS INSTALL] Starting backend..."), await new Promise((e) => setTimeout(e, 500)), await xa();
};
let ki = !1, _i = Promise.resolve({
  message: "No installation needed",
  success: !0
});
async function Nr() {
  const e = b && !b.isDestroyed() ? b : tn.getAllWindows()[0];
  if (e && !e.isDestroyed()) {
    b = e, b.focus();
    return;
  }
  if (Pn) {
    await Pn, b && !b.isDestroyed() && b.focus();
    return;
  }
  return Pn = kh().finally(() => {
    Pn = null;
  }), Pn;
}
async function kh() {
  const e = process.platform === "darwin", n = process.platform === "win32";
  xh(), await Sh(), oh(), c.info(
    `[PROJECT BROWSER WINDOW] Creating BrowserWindow which will start Chrome with CDP on port ${Ze}`
  ), c.info(
    `[PROJECT BROWSER WINDOW] Current user data path: ${S.getPath(
      "userData"
    )}`
  ), c.info(
    `[PROJECT BROWSER WINDOW] Command line switch user-data-dir: ${S.commandLine.getSwitchValue(
      "user-data-dir"
    )}`
  ), b = new tn({
    title: "Cynora",
    width: 1280,
    height: 960,
    minWidth: 1100,
    minHeight: 700,
    // Use native frame on Windows for better native integration
    frame: !!n,
    show: !1,
    // Don't show until content is ready to avoid white screen
    // Only use transparency on macOS and Linux (not supported well on Windows)
    transparent: !n,
    // Solid on Windows; macOS solid without vibrancy; Linux unchanged semi-transparent tint
    backgroundColor: n ? Ei.shouldUseDarkColors ? "#1e1e1e" : "#ffffff" : e ? Ei.shouldUseDarkColors ? "#1e1e1e" : "#f5f5f5" : "#f5f5f580",
    // macOS-specific title bar styling
    titleBarStyle: e ? "hidden" : void 0,
    trafficLightPosition: e ? { x: 10, y: 12 } : void 0,
    icon: f.join(Pr, "favicon.ico"),
    // Rounded corners on macOS and Linux (as original)
    roundedCorners: !n,
    // Windows-specific options
    ...n && {
      autoHideMenuBar: !0
      // Hide menu bar on Windows for cleaner look
    },
    webPreferences: {
      // Use a dedicated partition for main window to isolate from webviews
      // This ensures main window's auth data (localStorage) is stored separately and persists across restarts
      partition: "persist:main_window",
      webSecurity: !1,
      preload: Dr,
      nodeIntegration: !0,
      contextIsolation: !0,
      webviewTag: !0,
      spellcheck: !1
    }
  }), b.webContents.on("will-attach-webview", (w, k, E) => {
    delete k.preload, k.nodeIntegration = !1, k.contextIsolation = !0, k.webSecurity = !0, k.partition = Eo, (E.partition !== Eo || !yt(E.src)) && w.preventDefault();
  }), b.webContents.on("did-attach-webview", (w, k) => {
    const E = (R, W) => {
      yt(W) || R.preventDefault();
    }, C = k;
    C.on("will-navigate", E), C.on("will-frame-navigate", E), C.on("will-redirect", E), k.setWindowOpenHandler(({ url: R }) => (yt(R) && k.loadURL(R), { action: "deny" }));
  }), process.platform === "darwin" && b.once("ready-to-show", () => {
    if (b && !b.isDestroyed())
      try {
        cr(b, 20);
      } catch (w) {
        c.error("[MacOS] Failed to apply rounded corners:", w);
      }
  }), b.webContents.on("render-process-gone", (w, k) => {
    c.error("[RENDERER] Process gone:", k.reason, k.exitCode), b && !b.isDestroyed() && setTimeout(() => {
      b && !b.isDestroyed() && (c.info("[RENDERER] Attempting to reload after crash..."), _e ? b.loadURL(_e) : b.loadFile(wt));
    }, 1e3);
  }), b.webContents.on(
    "did-fail-load",
    (w, k, E, C) => {
      c.error(
        `[RENDERER] Failed to load: ${k} - ${E} - ${C}`
      ), k !== -3 && setTimeout(() => {
        b && !b.isDestroyed() && (c.info("[RENDERER] Retrying load after failure..."), _e ? b.loadURL(_e) : b.loadFile(wt));
      }, 2e3);
    }
  );
  try {
    const w = f.join(
      Z.homedir(),
      ".eigent",
      "browser_profiles"
    ), k = f.join(
      w,
      "profile_user_login"
    ), E = f.join(
      k,
      "Partitions",
      "user_login"
    );
    if (v.existsSync(E)) {
      c.info(
        "[COOKIE SYNC] Found tool_controller partition, copying to WebView partition..."
      );
      const C = f.join(
        S.getPath("userData"),
        "Partitions",
        "user_login"
      );
      c.info("[COOKIE SYNC] From:", E), c.info("[COOKIE SYNC] To:", C), v.existsSync(f.dirname(C)) || v.mkdirSync(f.dirname(C), { recursive: !0 }), v.cpSync(E, C, {
        recursive: !0,
        force: !0
      }), c.info("[COOKIE SYNC] Successfully copied partition data to WebView");
      const R = f.join(C, "Cookies");
      if (v.existsSync(R)) {
        const W = v.statSync(R);
        c.info(`[COOKIE SYNC] Cookies file size: ${W.size} bytes`);
      }
    } else
      c.info(
        "[COOKIE SYNC] No tool_controller partition found, WebView will start fresh"
      );
  } catch (w) {
    c.error("[COOKIE SYNC] Failed to sync partition data:", w);
  }
  ue = new Om(b), Oe = new eh(b), c.info(
    "[PROJECT BROWSER] Creating WebViews with partition: persist:user_login"
  );
  for (let w = 1; w <= 8; w++)
    Oe.createWebview(w === 1 ? void 0 : w.toString());
  c.info("[PROJECT BROWSER] WebViewManager initialized with webviews"), _h(), Eh(), Ph(), Ch(), sh(), Jf(b), c.info("Pre-checking if dependencies need to be installed...");
  let t = !1;
  if (S.isPackaged) {
    const w = f.join(process.resourcesPath, "prebuilt", "bin"), k = f.join(process.resourcesPath, "prebuilt"), E = f.join(k, "venv"), C = f.join(
      w,
      process.platform === "win32" ? "uv.exe" : "uv"
    ), R = f.join(
      w,
      process.platform === "win32" ? "bun.exe" : "bun"
    ), W = f.join(E, "pyvenv.cfg"), ve = v.existsSync(W);
    t = v.existsSync(C) && v.existsSync(R) && ve, t && c.info(
      "[PRE-CHECK] Prebuilt dependencies found, skipping installation check"
    );
  }
  const i = S.getVersion(), a = f.join(S.getPath("userData"), "version.txt"), o = v.existsSync(a);
  let s = "";
  o && (s = v.readFileSync(a, "utf-8").trim());
  const r = await We("uv"), l = await We("bun"), u = Bt(), p = f.join(u, "uv_installed.lock"), d = v.existsSync(p), { exists: m, path: h } = Mm(i), g = t ? !1 : !o || s !== i || !r || !l || !d || !m;
  c.info("Installation check result:", {
    needsInstallation: g,
    versionExists: o,
    versionMatch: s === i,
    uvExists: r,
    bunExists: l,
    installationCompleted: d,
    venvExists: m,
    venvPath: h
  }), g ? (c.info(
    "Installation needed - resetting initState to carousel while preserving auth data"
  ), b.webContents.once("dom-ready", () => {
    if (!b || b.isDestroyed()) {
      c.warn(
        "Window destroyed before DOM ready - skipping localStorage injection"
      );
      return;
    }
    c.info(
      "DOM ready - updating initState to carousel while preserving auth data"
    ), b.webContents.executeJavaScript(
      `
        (function() {
          try {
            const authStorage = localStorage.getItem('auth-storage');
            if (authStorage) {
              // Preserve existing auth data, only update initState
              const parsed = JSON.parse(authStorage);
              const updatedStorage = {
                ...parsed,
                state: {
                  ...parsed.state,
                  initState: 'carousel'
                }
              };
              localStorage.setItem('auth-storage', JSON.stringify(updatedStorage));
              console.log('[ELECTRON PRE-INJECT] Updated initState to carousel, preserved auth data');
            } else {
              // No existing storage, create new one with carousel state
              const newAuthStorage = {
                state: {
                  token: null,
                  username: null,
                  email: null,
                  user_id: null,
                  appearance: 'light',
                  language: 'system',
                  isFirstLaunch: true,
                  modelType: 'cloud',
                  cloud_model_type: 'gpt-5.4',
                  initState: 'carousel',
                  share_token: null,
                  workerListData: {}
                },
                version: 0
              };
              localStorage.setItem('auth-storage', JSON.stringify(newAuthStorage));
              console.log('[ELECTRON PRE-INJECT] Created fresh auth-storage with carousel state');
            }
          } catch (e) {
            console.error('[ELECTRON PRE-INJECT] Failed to update storage:', e);
          }
        })();
      `
    ).catch((w) => {
      c.error("Failed to inject script:", w);
    });
  })) : c.info(
    "Installation already complete - letting useInstallationSetup handle state transitions"
  ), _e ? (b.loadURL(_e), b.webContents.openDevTools()) : b.loadFile(wt), await new Promise((w) => {
    const k = setTimeout(() => {
      c.warn("Window content load timeout (10s), showing window anyway..."), w();
    }, 1e4);
    b.webContents.once("did-finish-load", () => {
      clearTimeout(k), c.info(
        "Window content loaded, starting dependency check immediately..."
      ), w();
    });
  }), b && !b.isDestroyed() && (b.show(), c.info("Window shown after content loaded")), Kn = !0, c.info("Window is ready, processing queued protocol URLs..."), ph(), await new Promise((w) => setTimeout(w, 500));
  let _ = await sr({ win: b });
  if (!_.success) {
    c.info("[DEPS INSTALL] Dependency Error: ", _.message);
    return;
  }
  c.info("[DEPS INSTALL] Dependency Success: ", _.message), await new Promise((w) => setTimeout(w, 500)), b.isDestroyed() || (b.webContents.send("install-dependencies-complete", {
    success: !0,
    code: 0
  }), c.info(
    "[DEPS INSTALL] Sent install-dependencies-complete event to frontend"
  )), await Ir();
}
const _h = () => {
  b && Wr.setApplicationMenu(null);
}, Eh = () => {
  if (!b || S.isPackaged) return;
  const e = () => b == null ? void 0 : b.webContents.toggleDevTools();
  b.webContents.on("before-input-event", (n, t) => {
    t.key === "F12" && t.type === "keyDown" && e(), t.control && t.shift && t.key.toLowerCase() === "i" && t.type === "keyDown" && e(), t.meta && t.shift && t.key.toLowerCase() === "i" && t.type === "keyDown" && e();
  });
}, Ph = () => {
  if (!b) return;
  const e = (n) => {
    try {
      const t = new URL(n);
      return t.hostname === "localhost" || t.hostname === "127.0.0.1" || n.startsWith("#") || n.startsWith("/#") ? !1 : t.protocol === "http:" || t.protocol === "https:";
    } catch {
      return !1;
    }
  };
  b.webContents.setWindowOpenHandler(({ url: n }) => e(n) ? (be.openExternal(n), { action: "deny" }) : { action: "deny" }), b.webContents.on("will-navigate", (n, t) => {
    e(t) && (n.preventDefault(), be.openExternal(t));
  });
};
async function jh() {
  return Ge && (c.info(
    "Backend startup already in progress, waiting before forced restart..."
  ), await Ge), c.info("Restarting backend service..."), xa({ forceRestart: !0 });
}
const xa = async (e = {}) => Ge ? (c.info("Backend startup already in progress, waiting..."), Ge) : (Ge = (async () => {
  c.info("Checking and starting backend service...");
  try {
    if (ih()) {
      if (e.forceRestart)
        c.info("Cleaning up existing backend process before restart...");
      else {
        if (await ah(ln)) {
          c.info("Backend service is already running", {
            port: ln
          });
          const i = {
            success: !0,
            port: ln
          };
          return Tn(i), i;
        }
        c.warn(
          "Backend process is running but health check failed; restarting..."
        );
      }
      await ya();
    } else ee && (ee = null);
    if ((await ar()).success) {
      c.info("Tool installed, starting backend service...");
      const t = await Bf(), i = Lr();
      ee = await Qm(
        (o) => {
          ln = o, c.info("Backend service started successfully", { port: o });
        },
        {
          ...t,
          EIGENT_EXAMPLE_SKILLS_DIR: i
        }
      ), c.info("Backend is ready, notifying frontend...");
      const a = {
        success: !0,
        port: ln
      };
      return Tn(a), ee == null || ee.on("exit", (o, s) => {
        c.info("Python process exited", { code: o, signal: s });
      }), a;
    } else {
      c.warn("Tool not installed, cannot start backend service");
      const t = {
        success: !1,
        error: "Tools not installed"
      };
      return Tn(t), t;
    }
  } catch (n) {
    c.error("Failed to start backend:", n);
    const t = {
      success: !1,
      error: jr(n)
    };
    return Tn(t), t;
  }
})().finally(() => {
  Ge = null;
}), Ge), ya = async () => {
  try {
    if (ee != null && ee.pid) {
      const n = ee.pid;
      c.info("Cleaning up Python process and all children", { pid: n }), ee.removeAllListeners(), await new Promise((t) => {
        Xt(n, "SIGTERM", (i) => {
          i ? (c.error("Failed to clean up process tree with SIGTERM:", i), Xt(n, "SIGKILL", (a) => {
            a && c.error("Failed to force kill process tree:", a), t();
          })) : (c.info("Successfully sent SIGTERM to process tree"), setTimeout(() => {
            Xt(n, "SIGKILL", () => {
              c.info("Sent SIGKILL to ensure cleanup"), t();
            });
          }, 1e3));
        });
      });
    }
    const e = f.join(_o, "port.txt");
    if (v.existsSync(e))
      try {
        const n = parseInt(v.readFileSync(e, "utf-8").trim(), 10);
        !isNaN(n) && n > 0 && n < 65536 && (c.info(`Attempting to kill process on port: ${n}`), await An(n)), v.unlinkSync(e);
      } catch (n) {
        c.error("Error handling port file:", n);
      }
    try {
      const n = ["backend.lock", "uv_installing.lock"];
      for (const t of n) {
        const i = f.join(_o, t);
        v.existsSync(i) && v.unlinkSync(i);
      }
    } catch (n) {
      c.error("Error cleaning up temp files:", n);
    }
    ee = null;
  } catch (e) {
    c.error("Error occurred while cleaning up process:", e);
  }
}, Ch = () => {
  let e = !1;
  S.on("before-quit", () => {
    e = !0;
  }), b == null || b.on("close", (n) => {
    e || (n.preventDefault(), b == null || b.webContents.send("before-close"));
  });
};
S.whenReady().then(async () => {
  c.info("[MAIN] Waiting for profile initialization...");
  try {
    await $r, c.info("[MAIN] Profile initialization completed");
  } catch (t) {
    c.error("[MAIN] Profile initialization failed:", t);
  }
  if (_e)
    try {
      c.info("[DEVTOOLS] Installing React DevTools extension...");
      const { default: t, REACT_DEVELOPER_TOOLS: i } = await import("./index-DRCAMcTk.js").then((o) => o.i), a = await t(i, {
        loadExtensionOptions: { allowFileAccess: !0 }
      });
      c.info(`[DEVTOOLS] Successfully installed extension: ${a}`);
    } catch (t) {
      c.error("[DEVTOOLS] Failed to install React DevTools:", t);
    }
  if (Ie.defaultSession.setUserAgent(St), Ie.fromPartition("persist:user_login").setUserAgent(St), Ie.fromPartition("persist:main_window").setUserAgent(St), c.info("[ANTI-FINGERPRINT] User Agent set for all sessions"), en) {
    const t = { proxyRules: en };
    await Ie.defaultSession.setProxy(t), await Ie.fromPartition("persist:user_login").setProxy(t), await Ie.fromPartition("persist:main_window").setProxy(t), c.info(
      `[PROXY] Applied proxy to all sessions: ${la(en)}`
    );
  }
  Ie.defaultSession.on("will-download", (t, i, a) => {
    i.once("done", (o, s) => {
      be.showItemInFolder(i.getURL().replace("localfile://", ""));
    });
  });
  const e = async (t) => {
    const a = decodeURIComponent(t.url.replace("localfile://", "")).replace(/^\/([A-Za-z]:[\\/])/, "$1"), o = f.resolve(f.normalize(a));
    if (c.info(`[PROTOCOL] Handling localfile request: ${t.url}`), c.info(`[PROTOCOL] Resolved path: ${o}`), ![
      Z.homedir(),
      S.getPath("userData"),
      S.getPath("temp")
    ].some((l) => {
      const u = f.resolve(l);
      return o === u || o.startsWith(u + f.sep);
    }))
      return c.error(
        `[PROTOCOL] Security: Blocked access to path outside allowed directories: ${o}`
      ), new Response("Forbidden", { status: 403 });
    try {
      if (!await V.access(o).then(() => !0).catch(() => !1))
        return c.error(`[PROTOCOL] File not found: ${o}`), new Response("File Not Found", { status: 404 });
      const u = await V.readFile(o);
      c.info(`[PROTOCOL] Successfully read file, size: ${u.length} bytes`);
      const p = f.extname(o).toLowerCase();
      let d = "application/octet-stream";
      switch (p) {
        case ".pdf":
          d = "application/pdf";
          break;
        case ".html":
        case ".htm":
          d = "text/html";
          break;
        case ".png":
          d = "image/png";
          break;
        case ".jpg":
        case ".jpeg":
          d = "image/jpeg";
          break;
        case ".gif":
          d = "image/gif";
          break;
        case ".svg":
          d = "image/svg+xml";
          break;
        case ".webp":
          d = "image/webp";
          break;
      }
      return c.info(`[PROTOCOL] Returning file with Content-Type: ${d}`), new Response(new Uint8Array(u), {
        headers: {
          "Content-Type": d,
          "Content-Length": u.length.toString()
        }
      });
    } catch (l) {
      return c.error(`[PROTOCOL] Error reading file: ${l}`), new Response("Internal Server Error", { status: 500 });
    }
  };
  Ao.handle("localfile", e), Ie.fromPartition("persist:main_window").protocol.handle("localfile", e), c.info(
    "[PROTOCOL] Registered localfile protocol on both default and main_window sessions"
  ), mh(), vh(), await Hc({
    sendToRenderer: (t, i) => {
      for (const a of tn.getAllWindows())
        a.webContents.send(t, i);
    },
    defaultServerUrl: process.env.CYNORA_BRAIN_URL || ""
  }), Nr();
});
S.on("window-all-closed", () => {
  c.info("window-all-closed"), Gc(), Tr(), Oe && (Oe.destroy(), Oe = null), b = null, Kn = !1, Ke = [], process.platform !== "darwin" && S.quit();
});
S.on("activate", async () => {
  const e = tn.getAllWindows();
  if (c.info("activate", e.length), e.length)
    e[0].focus();
  else {
    const n = xa();
    await Nr();
    const t = await n;
    t.success ? Tn(t) : c.warn("Backend start during app activation failed:", t.error);
  }
});
S.on("before-quit", async (e) => {
  c.info("before-quit"), c.info("quit python_process.pid: " + (ee == null ? void 0 : ee.pid)), Tr(), e.preventDefault();
  try {
    Oe && (Oe.destroy(), Oe = null), b && !b.isDestroyed() && (b.destroy(), b = null), await ya(), ue && (ue = null), global.gc && global.gc(), Kn = !1, Ke = [], c.info("All cleanup completed, exiting...");
  } catch (n) {
    c.error("Error during cleanup:", n);
  } finally {
    S.exit(0);
  }
});
export {
  Di as c
};
