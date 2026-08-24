"""HTTP client for the Cynora brain, used by the desk's agents (plan §F3).

Two rules shape this module.

**Connectivity is reported, never invented.** Every call returns a typed dict.
When the brain is unreachable the answer is
``{"status": "unavailable", "reason": ...}`` — §F3.5's contract — because an
agent that receives an exception tends to narrate a guess, while an agent that
receives a typed refusal says the brain is down.

**The desk holds no provider key and no signing secret.** Its credential is the
user's Cynora JWT, taken from the environment the Electron main process
prepared (``CYNORA_TOKEN``), so the same token that signed the desk in is the
one the brain sees, bound to this device.
"""

from __future__ import annotations

import json
import logging
import os
from typing import Any

import httpx

logger = logging.getLogger(__name__)

DEFAULT_TIMEOUT = 30.0


class BrainUnavailable(Exception):
    """The brain could not be reached. Callers turn this into a typed result."""


def brain_url() -> str:
    return (os.environ.get("CYNORA_BRAIN_URL") or "").rstrip("/")


def brain_token() -> str:
    return os.environ.get("CYNORA_TOKEN") or ""


def device_id() -> str:
    return os.environ.get("CYNORA_DEVICE_ID") or ""


def unavailable(reason: str) -> dict:
    """The typed 'no brain' answer every brain tool returns (§F3.5)."""
    return {"status": "unavailable", "reason": reason}


def _headers() -> dict[str, str]:
    headers = {"Content-Type": "application/json"}
    token = brain_token()
    if token:
        headers["Authorization"] = f"Bearer {token}"
    if device_id():
        headers["X-Cynora-Device"] = device_id()
    return headers


async def call_body(
    method: str,
    path: str,
    *,
    params: dict | None = None,
    json_body: dict | None = None,
    timeout: float = DEFAULT_TIMEOUT,
) -> tuple[Any, dict | None]:
    """One brain call, returning ``(body, failure)``.

    Exactly one of the two is set. ``failure`` is the typed refusal callers
    surface to the model; ``body`` is the brain's own payload, untouched —
    which matters for endpoints whose body has its own ``status`` field
    (``/api/hands/run`` returns ``pending_approval`` there, and a wrapper that
    merged over it would erase the one word the user must hear).

    A 401/403 is *not* an outage: it means this desk's session is no longer
    good, and saying "unauthorised" is more useful than "unreachable".
    """
    base = brain_url()
    if not base:
        return None, unavailable("This desk is not connected to a Cynora server.")
    if not brain_token():
        return None, unavailable("This desk is not signed in.")

    url = f"{base}{path if path.startswith('/') else '/' + path}"
    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            response = await client.request(
                method, url, params=params, json=json_body, headers=_headers()
            )
    except (httpx.HTTPError, OSError) as exc:
        logger.warning("brain call %s %s failed: %s", method, path, exc)
        return None, unavailable(
            f"The Cynora server could not be reached ({exc.__class__.__name__})."
        )

    if response.status_code in (401, 403):
        return None, {
            "status": "unauthorized",
            "reason": "This desk's session was rejected by the Cynora server. Sign in again.",
        }
    if response.status_code >= 400:
        return None, {
            "status": "error",
            "reason": _detail(response) or f"The Cynora server returned {response.status_code}.",
            "status_code": response.status_code,
        }

    try:
        return response.json(), None
    except (ValueError, json.JSONDecodeError):
        return None, {
            "status": "error",
            "reason": "The Cynora server returned a non-JSON body.",
        }


async def call(
    method: str,
    path: str,
    *,
    params: dict | None = None,
    json_body: dict | None = None,
    timeout: float = DEFAULT_TIMEOUT,
) -> dict:
    """``call_body`` flattened into one dict, for read tools.

    Read endpoints carry no ``status`` of their own, so merging is safe here
    and gives every tool result the same shape.
    """
    body, failure = await call_body(
        method, path, params=params, json_body=json_body, timeout=timeout
    )
    if failure is not None:
        return failure
    if isinstance(body, list):
        return {"status": "ok", "items": body}
    if isinstance(body, dict):
        return {"status": "ok", **body}
    return {"status": "ok", "value": body}


def _detail(response: httpx.Response) -> str:
    try:
        payload: Any = response.json()
    except ValueError:
        return response.text[:300]
    if isinstance(payload, dict):
        detail = payload.get("detail")
        if isinstance(detail, str):
            return detail
        if isinstance(detail, list) and detail and isinstance(detail[0], dict):
            return str(detail[0].get("msg", ""))[:300]
    return str(payload)[:300]
