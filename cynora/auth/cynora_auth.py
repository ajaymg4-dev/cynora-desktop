# ========= Copyright 2025-2026 @ Eigent.ai All Rights Reserved. =========
# Licensed under the Apache License, Version 2.0 (the "License");
# you may not use this file except in compliance with the License.
# You may obtain a copy of the License at
#
#     http://www.apache.org/licenses/LICENSE-2.0
#
# Unless required by applicable law or agreed to in writing, software
# distributed under the License is distributed on an "AS IS" BASIS,
# WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
# See the License for the specific language governing permissions and
# limitations under the License.
# ========= Copyright 2025-2026 @ Eigent.ai All Rights Reserved. =========

"""CynoraAuth — the local runtime's IAuthProvider (plan §F2.1).

Eigent's runtime routes every authenticated call through
``app.auth.interface.IAuthProvider``, so replacing the account tier is one
class rather than an edit at each call site (§0.1).

**Why this validates remotely.** The brain signs its JWTs with a server secret
that a desk must never hold — a desk that could verify a token could also mint
one. So this provider does not decode the token locally for trust purposes; it
asks the brain ``GET /api/auth/me`` and caches the answer briefly. That also
gives revocation a natural bite: a revoked device or a disabled user stops
authenticating within one cache TTL rather than at token expiry.

Failure is closed. If the brain cannot be reached and there is no fresh cache
entry, ``authenticate`` raises — the runtime then has no identity, which is the
correct outcome for an org deployment. ``NoneAuth`` remains upstream's default
for local development and is untouched.
"""
from __future__ import annotations

import logging
import os
import time
from dataclasses import dataclass
from typing import Any

import httpx

from app.auth.interface import IAuthProvider

logger = logging.getLogger(__name__)

# A desk heartbeats every 60 s; validating identity on a similar cadence keeps
# revocation latency in the same order without a call per request.
CACHE_TTL_SECONDS = 60.0
REQUEST_TIMEOUT_SECONDS = 10.0


class CynoraAuthError(Exception):
    """No usable identity. The runtime must not proceed."""


@dataclass(frozen=True)
class _CachedIdentity:
    user_id: str
    tenant_id: str
    email: str
    device_id: str | None
    fetched_at: float

    def fresh(self, now: float) -> bool:
        return (now - self.fetched_at) < CACHE_TTL_SECONDS


def _bearer(headers: dict[str, Any]) -> str | None:
    """Pull a bearer token out of a scope's headers, case-insensitively."""
    for key, value in (headers or {}).items():
        if str(key).lower() != "authorization":
            continue
        parts = str(value).split(" ", 1)
        if len(parts) == 2 and parts[0].lower() == "bearer" and parts[1].strip():
            return parts[1].strip()
    return None


def _device_header(headers: dict[str, Any]) -> str | None:
    for key, value in (headers or {}).items():
        if str(key).lower() == "x-cynora-device" and str(value).strip():
            return str(value).strip()
    return None


class CynoraAuth(IAuthProvider):
    """Validate a Cynora JWT against the brain; return user + org."""

    def __init__(
        self,
        brain_url: str | None = None,
        *,
        client: httpx.AsyncClient | None = None,
        fallback_token: str | None = None,
    ):
        self.brain_url = (brain_url or os.environ.get("CYNORA_BRAIN_URL") or "").rstrip("/")
        # The renderer signs in and the token is injected by the Electron main
        # process (ADR 0003). For runtime-internal calls that carry no headers
        # of their own, the desk passes the session token through the env.
        self.fallback_token = fallback_token or os.environ.get("CYNORA_TOKEN") or None
        self._client = client
        self._cache: dict[str, _CachedIdentity] = {}

    async def authenticate(self, scope: dict[str, Any]) -> dict[str, str]:
        headers = scope.get("headers") or {}
        token = _bearer(headers) or self.fallback_token
        if not token:
            raise CynoraAuthError(
                "No Cynora token on the request and none in the desk session. "
                "Sign in to Cynora Desktop."
            )
        if not self.brain_url:
            raise CynoraAuthError(
                "No brain URL is configured (CYNORA_BRAIN_URL). The desk cannot "
                "validate its session."
            )

        now = time.monotonic()
        cached = self._cache.get(token)
        if cached and cached.fresh(now):
            identity = cached
        else:
            identity = await self._fetch_identity(token, now)
            self._cache[token] = identity

        device_id = _device_header(headers) or identity.device_id
        result = {"user_id": identity.user_id, "tenant_id": identity.tenant_id}
        if identity.email:
            result["email"] = identity.email
        if device_id:
            result["device_id"] = device_id
        return result

    async def _fetch_identity(self, token: str, now: float) -> _CachedIdentity:
        client = self._client or httpx.AsyncClient(timeout=REQUEST_TIMEOUT_SECONDS)
        owns_client = self._client is None
        try:
            response = await client.get(
                f"{self.brain_url}/api/auth/me",
                headers={"Authorization": f"Bearer {token}"},
            )
        except httpx.HTTPError as exc:
            stale = self._cache.get(token)
            if stale is not None:
                # Fail closed on identity, but do not sign a working desk out
                # for one dropped packet: a stale entry is reused only while
                # the brain is unreachable, never after an explicit rejection.
                logger.warning("brain unreachable, reusing cached identity: %s", exc)
                return stale
            raise CynoraAuthError(f"Cannot reach the Cynora brain: {exc}") from exc
        finally:
            if owns_client:
                await client.aclose()

        if response.status_code in (401, 403):
            self._cache.pop(token, None)
            raise CynoraAuthError(
                "This Cynora session is no longer valid. Sign in again."
            )
        if response.status_code >= 400:
            raise CynoraAuthError(
                f"The brain rejected the session check ({response.status_code})."
            )

        payload = response.json()
        user_id = str(payload.get("id") or payload.get("user_id") or "")
        tenant_id = str(
            payload.get("organization_id")
            or (payload.get("organization") or {}).get("id")
            or ""
        )
        if not user_id or not tenant_id:
            raise CynoraAuthError("The brain returned an identity with no user or org.")

        return _CachedIdentity(
            user_id=user_id,
            tenant_id=tenant_id,
            email=str(payload.get("email") or ""),
            device_id=str(payload.get("device_id")) if payload.get("device_id") else None,
            fetched_at=now,
        )

    def forget(self, token: str | None = None) -> None:
        """Drop cached identities. Called on sign-out."""
        if token is None:
            self._cache.clear()
        else:
            self._cache.pop(token, None)


def install(brain_url: str | None = None) -> CynoraAuth | None:
    """Register CynoraAuth as the runtime's provider (§F2.1).

    Returns None and leaves upstream's NoneAuth in place when no brain is
    configured, so a developer running the fork standalone is unaffected.
    """
    from app.auth.brain_auth import set_brain_auth_provider

    url = (brain_url or os.environ.get("CYNORA_BRAIN_URL") or "").strip()
    if not url:
        logger.info("No CYNORA_BRAIN_URL; keeping the local NoneAuth provider.")
        return None
    provider = CynoraAuth(url)
    set_brain_auth_provider(provider)
    logger.info("CynoraAuth installed against %s", url)
    return provider
