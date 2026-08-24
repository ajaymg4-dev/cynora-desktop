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

"""CynoraAuth: validation, caching, and fail-closed behaviour (plan §F2.1).

Run from the fork root with the provisioned runtime:

    resources/prebuilt/venv/bin/python -m pytest cynora/auth/test_cynora_auth.py
"""
from __future__ import annotations

import sys
from pathlib import Path

import httpx
import pytest

_ROOT = Path(__file__).resolve().parents[2]
for path in (_ROOT, _ROOT / "backend"):
    if str(path) not in sys.path:
        sys.path.insert(0, str(path))

from cynora.auth.cynora_auth import CynoraAuth, CynoraAuthError  # noqa: E402

anyio = pytest.mark.asyncio

ME = {
    "id": "665d6fba-7edb-49a5-b1ff-3e9908766ab9",
    "email": "ward.admin@hospital.example",
    "organization_id": "8e39efba-3443-4be3-985a-220dce622d5d",
}


def _client(handler) -> httpx.AsyncClient:
    return httpx.AsyncClient(transport=httpx.MockTransport(handler))


def _ok(calls: list | None = None):
    def handler(request: httpx.Request) -> httpx.Response:
        if calls is not None:
            calls.append(dict(request.headers))
        return httpx.Response(200, json=ME)

    return handler


def _scope(token: str | None = "jwt-1", device: str | None = None) -> dict:
    headers = {}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    if device:
        headers["X-Cynora-Device"] = device
    return {"headers": headers}


@anyio
async def test_a_valid_token_resolves_user_and_org():
    auth = CynoraAuth("http://brain", client=_client(_ok()))
    identity = await auth.authenticate(_scope())
    assert identity["user_id"] == ME["id"]
    assert identity["tenant_id"] == ME["organization_id"]
    assert identity["email"] == ME["email"]


@anyio
async def test_the_device_header_is_carried_into_the_identity():
    auth = CynoraAuth("http://brain", client=_client(_ok()))
    identity = await auth.authenticate(_scope(device="desk-A"))
    assert identity["device_id"] == "desk-A"


@anyio
async def test_the_bearer_token_is_forwarded_to_the_brain():
    calls: list = []
    auth = CynoraAuth("http://brain", client=_client(_ok(calls)))
    await auth.authenticate(_scope(token="jwt-abc"))
    assert calls[0]["authorization"] == "Bearer jwt-abc"


@anyio
async def test_a_second_call_is_served_from_cache():
    calls: list = []
    auth = CynoraAuth("http://brain", client=_client(_ok(calls)))
    await auth.authenticate(_scope())
    await auth.authenticate(_scope())
    assert len(calls) == 1


@anyio
async def test_different_tokens_do_not_share_a_cache_entry():
    calls: list = []
    auth = CynoraAuth("http://brain", client=_client(_ok(calls)))
    await auth.authenticate(_scope(token="jwt-1"))
    await auth.authenticate(_scope(token="jwt-2"))
    assert len(calls) == 2


@anyio
async def test_a_rejected_token_raises_and_is_evicted():
    def handler(_request):
        return httpx.Response(401, json={"detail": "expired"})

    auth = CynoraAuth("http://brain", client=_client(handler))
    with pytest.raises(CynoraAuthError) as exc:
        await auth.authenticate(_scope())
    assert "Sign in again" in str(exc.value)
    assert auth._cache == {}


@anyio
async def test_a_revoked_device_stops_authenticating():
    """The brain answers 403 once the device is revoked (§F2b)."""

    def handler(_request):
        return httpx.Response(403, json={"detail": "This device has been revoked."})

    auth = CynoraAuth("http://brain", client=_client(handler))
    with pytest.raises(CynoraAuthError):
        await auth.authenticate(_scope())


@anyio
async def test_no_token_fails_closed():
    auth = CynoraAuth("http://brain", client=_client(_ok()))
    with pytest.raises(CynoraAuthError) as exc:
        await auth.authenticate(_scope(token=None))
    assert "Sign in" in str(exc.value)


@anyio
async def test_no_brain_url_fails_closed():
    auth = CynoraAuth("", client=_client(_ok()))
    with pytest.raises(CynoraAuthError) as exc:
        await auth.authenticate(_scope())
    assert "brain URL" in str(exc.value)


@anyio
async def test_an_unreachable_brain_with_no_cache_fails_closed():
    def handler(_request):
        raise httpx.ConnectError("no route to host")

    auth = CynoraAuth("http://brain", client=_client(handler))
    with pytest.raises(CynoraAuthError) as exc:
        await auth.authenticate(_scope())
    assert "Cannot reach" in str(exc.value)


@anyio
async def test_an_unreachable_brain_reuses_a_stale_entry():
    """One dropped packet must not sign a working desk out."""
    state = {"fail": False}

    def handler(_request):
        if state["fail"]:
            raise httpx.ConnectError("network down")
        return httpx.Response(200, json=ME)

    auth = CynoraAuth("http://brain", client=_client(handler))
    await auth.authenticate(_scope())
    auth._cache["jwt-1"] = auth._cache["jwt-1"].__class__(
        **{**auth._cache["jwt-1"].__dict__, "fetched_at": -10_000.0}
    )
    state["fail"] = True
    identity = await auth.authenticate(_scope())
    assert identity["user_id"] == ME["id"]


@anyio
async def test_an_identity_without_an_org_is_refused():
    def handler(_request):
        return httpx.Response(200, json={"id": "u1"})

    auth = CynoraAuth("http://brain", client=_client(handler))
    with pytest.raises(CynoraAuthError) as exc:
        await auth.authenticate(_scope())
    assert "no user or org" in str(exc.value)


@anyio
async def test_forget_clears_the_session_on_sign_out():
    calls: list = []
    auth = CynoraAuth("http://brain", client=_client(_ok(calls)))
    await auth.authenticate(_scope())
    auth.forget()
    await auth.authenticate(_scope())
    assert len(calls) == 2


@anyio
async def test_headers_are_matched_case_insensitively():
    auth = CynoraAuth("http://brain", client=_client(_ok()))
    identity = await auth.authenticate(
        {"headers": {"authorization": "Bearer jwt-1", "x-cynora-device": "desk-Z"}}
    )
    assert identity["device_id"] == "desk-Z"


@anyio
async def test_the_env_token_is_used_when_a_call_carries_no_headers():
    auth = CynoraAuth("http://brain", client=_client(_ok()), fallback_token="jwt-env")
    identity = await auth.authenticate({"headers": {}})
    assert identity["user_id"] == ME["id"]


def test_it_implements_the_upstream_interface():
    from app.auth.interface import IAuthProvider

    assert issubclass(CynoraAuth, IAuthProvider)
