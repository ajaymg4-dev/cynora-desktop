"""Tests for the BrainToolkit and its client (plan §F3.2/§F3.3/§F3.5).

Run with a scratch 3.11 venv plus the fork runtime's site-packages:

    PYTHONPATH=$PWD:~/.eigent/venvs/backend-1.0.2/lib/python3.11/site-packages \
      pytest cynora/brain/test_brain_toolkit.py

The claims under test are the ones a wrong answer would hurt: a pending
approval is never rendered as done, an unreachable brain is reported rather
than guessed at, and a desk with no brain grows no brain tools.
"""

from __future__ import annotations

import json

import httpx
import pytest

from cynora.brain import client as brain
from cynora.brain.brain_toolkit import BrainToolkit
from cynora.brain.prompting import append_brain_notice
from cynora.brain.rail import RAIL_SERVER_NAME, rail_entry


@pytest.fixture
def desk(monkeypatch):
    monkeypatch.setenv("CYNORA_BRAIN_URL", "http://brain.local")
    monkeypatch.setenv("CYNORA_TOKEN", "jwt-123")
    monkeypatch.setenv("CYNORA_DEVICE_ID", "device-abc")
    return BrainToolkit("task-1")


def mock_transport(monkeypatch, handler):
    """Route every brain call through an httpx MockTransport."""
    calls: list[httpx.Request] = []
    real_client = httpx.AsyncClient

    def factory(*args, **kwargs):
        def wrapped(request: httpx.Request) -> httpx.Response:
            calls.append(request)
            return handler(request)

        return real_client(transport=httpx.MockTransport(wrapped))

    monkeypatch.setattr(brain.httpx, "AsyncClient", factory)
    return calls


# -- the honesty contract ----------------------------------------------------


@pytest.mark.asyncio
async def test_pending_approval_is_never_rendered_as_done(desk, monkeypatch):
    mock_transport(
        monkeypatch,
        lambda request: httpx.Response(
            200, json={"status": "pending_approval", "result": {"approval_id": "a1"}, "error": None}
        ),
    )
    answer = await desk.execute_capability("email", "send", {"to": "ward@nhs"})
    assert "approval" in answer.lower()
    assert "do NOT claim it was done" in answer
    assert not answer.startswith("Done")


@pytest.mark.asyncio
async def test_executed_reads_as_done(desk, monkeypatch):
    mock_transport(
        monkeypatch,
        lambda request: httpx.Response(
            200, json={"status": "executed", "result": {"message_id": "m1"}, "error": None}
        ),
    )
    answer = await desk.execute_capability("email", "send", {})
    assert answer.startswith("Done:")
    assert "m1" in answer


@pytest.mark.asyncio
async def test_denied_is_reported_as_not_permitted(desk, monkeypatch):
    mock_transport(
        monkeypatch,
        lambda request: httpx.Response(
            200, json={"status": "denied", "result": {}, "error": "policy denied this op"}
        ),
    )
    answer = await desk.execute_capability("email", "send", {})
    assert answer.startswith("Not permitted:")
    assert "policy denied this op" in answer


# -- connectivity (§F3.5) ----------------------------------------------------


@pytest.mark.asyncio
async def test_unreachable_brain_is_reported_not_guessed(desk, monkeypatch):
    def boom(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("connection refused", request=request)

    mock_transport(monkeypatch, boom)
    answer = await desk.brain_search("outstanding consent forms")
    assert "unavailable" in answer.lower()
    assert "local sources only" in answer


@pytest.mark.asyncio
async def test_a_write_against_a_down_brain_does_not_read_as_done(desk, monkeypatch):
    def boom(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("connection refused", request=request)

    mock_transport(monkeypatch, boom)
    answer = await desk.execute_capability("email", "send", {})
    assert "unavailable" in answer.lower()
    assert not answer.startswith("Done")


@pytest.mark.asyncio
async def test_a_rejected_session_says_so_rather_than_blaming_the_network(desk, monkeypatch):
    mock_transport(monkeypatch, lambda request: httpx.Response(403, json={"detail": "revoked"}))
    answer = await desk.brain_search("anything")
    assert "Not authorised" in answer
    assert "unreachable" not in answer.lower()


@pytest.mark.asyncio
async def test_no_brain_configured_is_a_typed_refusal(monkeypatch):
    monkeypatch.delenv("CYNORA_BRAIN_URL", raising=False)
    monkeypatch.setenv("CYNORA_TOKEN", "jwt-123")
    answer = await BrainToolkit("task-1").brain_search("x")
    assert "not connected to a Cynora server" in answer


@pytest.mark.asyncio
async def test_a_signed_out_desk_says_so(monkeypatch):
    monkeypatch.setenv("CYNORA_BRAIN_URL", "http://brain.local")
    monkeypatch.delenv("CYNORA_TOKEN", raising=False)
    answer = await BrainToolkit("task-1").brain_search("x")
    assert "not signed in" in answer


# -- request shape -----------------------------------------------------------


@pytest.mark.asyncio
async def test_calls_carry_the_desk_token_and_device_id(desk, monkeypatch):
    calls = mock_transport(monkeypatch, lambda request: httpx.Response(200, json={"answer": "ok"}))
    await desk.brain_search("consent forms", limit=3)
    request = calls[0]
    assert request.headers["authorization"] == "Bearer jwt-123"
    assert request.headers["x-cynora-device"] == "device-abc"
    assert json.loads(request.content) == {"query": "consent forms", "limit": 3}
    assert request.url.path == "/api/search"


@pytest.mark.asyncio
async def test_graph_search_narrows_the_estate_to_the_entity(desk, monkeypatch):
    graph = {
        "nodes": [
            {"id": "n1", "label": "Dr Okafor", "key": "person:okafor"},
            {"id": "n2", "label": "Ward B rota", "key": "doc:rota"},
        ],
        "edges": [
            {"source": "n1", "target": "n2"},
            {"source": "n2", "target": "n3"},
        ],
    }
    mock_transport(monkeypatch, lambda request: httpx.Response(200, json=graph))
    answer = await desk.brain_graph_search("okafor")
    payload = json.loads(answer)
    assert [n["id"] for n in payload["nodes"]] == ["n1"]
    assert payload["edges"] == [{"source": "n1", "target": "n2"}]


@pytest.mark.asyncio
async def test_client_context_resolves_a_name_to_a_brief(desk, monkeypatch):
    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.path == "/api/clients":
            return httpx.Response(200, json=[{"key": "org:acme", "name": "Acme"}])
        assert request.url.path == "/api/clients/brief"
        assert request.url.params["key"] == "org:acme"
        return httpx.Response(200, json={"summary": "Acme, 3 open matters"})

    mock_transport(monkeypatch, handler)
    answer = await desk.brain_client_context("Acme")
    assert "3 open matters" in answer


@pytest.mark.asyncio
async def test_an_unknown_client_says_so_instead_of_inventing_one(desk, monkeypatch):
    mock_transport(monkeypatch, lambda request: httpx.Response(200, json=[]))
    answer = await desk.brain_client_context("Nobody Ltd")
    assert "No client matching" in answer


# -- surface -----------------------------------------------------------------


def test_the_toolkit_exposes_reads_plus_exactly_one_write(desk):
    names = {tool.get_function_name() for tool in desk.get_tools()}
    assert names == {
        "brain_search",
        "brain_get_document",
        "brain_graph_search",
        "brain_list_obligations",
        "brain_client_context",
        "list_capabilities",
        "execute_capability",
    }


def test_the_rail_entry_is_streamable_http_with_the_desk_token():
    entry = rail_entry("http://brain.local/", "jwt-123")
    assert entry["url"] == "http://brain.local/api/mcp/rail"
    assert entry["headers"]["Authorization"] == "Bearer jwt-123"
    assert "command" not in entry, "the rail is HTTP; a stdio shim would be a regression"
    assert RAIL_SERVER_NAME == "cynora-brain"


def test_the_brain_notice_is_omitted_when_there_is_no_brain():
    assert append_brain_notice("base", brain_available=False) == "base"
    with_brain = append_brain_notice("base", brain_available=True)
    assert "organisational_brain" in with_brain
    assert "Never describe a pending action as done." in with_brain
