"""The BrainToolkit — the desk's first-class access to the org's brain (§F3.2).

The MCP rail (§F3.1) is the right shape for *discovery* and for *governed
writes*: two generic tools, a manifest, a policy gate. It is the wrong shape
for the reads an agent does constantly. "Search the estate" through a
two-hop generic rail costs an extra model turn every time and gives the model
nothing to reason about in its signature.

So the frequent typed reads get real tools here, and writes deliberately do
**not**: `execute_capability` stays the only write path, because that is where
ALWAYS/ASK/DENY, idempotency, approvals and the audit record live
(`brain:app/hands/registry.py` → `brain:app/actions/executor.py`).

The honesty contract is the load-bearing part of the write tool. When the brain
answers `pending_approval`, this toolkit renders the brain's own wording
(`brain:app/hands/base.py:69-80`) telling the model to say it is waiting — a
model that reports "sent" when an email is sitting in an approval queue is the
failure this whole design exists to prevent.
"""

from __future__ import annotations

import json
from typing import Any

from camel.toolkits import FunctionTool

from app.agent.toolkit.abstract_toolkit import AbstractToolkit
from app.service.task import Agents

from cynora.brain import client as brain

MAX_RESULT_CHARS = 4000


def _render(payload: dict) -> str:
    """One rendering path, so an unavailable brain always reads the same."""
    status = payload.get("status")
    if status == "unavailable":
        return (
            f"The Cynora brain is unavailable: {payload.get('reason')} "
            "Answer from local sources only, and say that organisational "
            "information could not be consulted."
        )
    if status == "unauthorized":
        return f"Not authorised: {payload.get('reason')}"
    if status == "error":
        return f"The Cynora brain returned an error: {payload.get('reason')}"
    body = {k: v for k, v in payload.items() if k != "status"}
    return json.dumps(body, default=str)[:MAX_RESULT_CHARS]


class BrainToolkit(AbstractToolkit):
    """Typed reads against the org's brain, plus the one governed write path."""

    agent_name: str = Agents.single_agent

    def __init__(self, api_task_id: str, agent_name: str | None = None) -> None:
        self.api_task_id = api_task_id
        if agent_name is not None:
            self.agent_name = agent_name

    # -- reads ---------------------------------------------------------------

    async def brain_search(self, query: str, limit: int = 8) -> str:
        r"""Search the organisation's documents, emails and records.

        Use this for anything the organisation knows that is not on this
        machine: contracts, policies, correspondence, records, past work.
        Prefer it over guessing; results carry citations.

        Args:
            query (str): What to look for, in plain language.
            limit (int): Maximum results to return. (default: :obj:`8`)

        Returns:
            str: The search answer with its supporting evidence.
        """
        payload = await brain.call(
            "POST", "/api/search", json_body={"query": query, "limit": limit}
        )
        return _render(payload)

    async def brain_get_document(self, document_id: str) -> str:
        r"""Fetch one document's detail from the organisation's estate.

        Args:
            document_id (str): The document id, usually from `brain_search`.

        Returns:
            str: The document's metadata and extracted content.
        """
        payload = await brain.call("GET", f"/api/documents/{document_id}")
        return _render(payload)

    async def brain_graph_search(self, entity: str, limit: int = 40) -> str:
        r"""Look up an entity — a person, organisation, matter — in the graph.

        Use this to check whether a name the user mentions is someone the
        organisation already knows, and what it is connected to.

        Args:
            entity (str): The name to look up.
            limit (int): Maximum nodes to return. (default: :obj:`40`)

        Returns:
            str: Matching entities and their relationships.
        """
        payload = await brain.call(
            "GET", "/api/dashboard/graph", params={"limit": limit}
        )
        if payload.get("status") != "ok":
            return _render(payload)

        # The graph endpoint returns the estate; narrow it here rather than
        # handing the model a few hundred nodes to read.
        needle = entity.strip().lower()
        nodes = [
            node
            for node in payload.get("nodes", []) or []
            if needle in str(node.get("label", "")).lower()
            or needle in str(node.get("key", "")).lower()
        ]
        keys = {node.get("id") or node.get("key") for node in nodes}
        edges = [
            edge
            for edge in payload.get("edges", []) or []
            if edge.get("source") in keys or edge.get("target") in keys
        ]
        return _render({"status": "ok", "query": entity, "nodes": nodes, "edges": edges})

    async def brain_list_obligations(self, window_days: int = 30, limit: int = 20) -> str:
        r"""List the organisation's upcoming obligations and deadlines.

        Args:
            window_days (int): How far ahead to look. (default: :obj:`30`)
            limit (int): Maximum obligations to return. (default: :obj:`20`)

        Returns:
            str: Obligations due in the window, with their status.
        """
        payload = await brain.call(
            "GET",
            "/api/business/obligations",
            params={"window_days": window_days, "limit": limit},
        )
        return _render(payload)

    async def brain_client_context(self, name: str) -> str:
        r"""Everything the organisation knows about one client or counterparty.

        Args:
            name (str): The client's name.

        Returns:
            str: The client's brief — documents, contacts, open items.
        """
        listing = await brain.call("GET", "/api/clients", params={"q": name})
        if listing.get("status") != "ok":
            return _render(listing)

        items = listing.get("items") or listing.get("clients") or []
        if not items:
            return _render({"status": "ok", "matches": [], "note": f"No client matching '{name}'."})

        key = items[0].get("key") or items[0].get("entity_key")
        if not key:
            return _render({"status": "ok", "matches": items[:5]})
        brief = await brain.call("GET", "/api/clients/brief", params={"key": key})
        return _render(brief)

    # -- the one write path --------------------------------------------------

    async def execute_capability(
        self, toolkit: str, op: str, params: dict[str, Any] | None = None
    ) -> str:
        r"""Ask the organisation to perform a governed action on its systems.

        Sending email, filing a document, updating a record — anything that
        changes something outside this machine — goes through here. The
        organisation's policy decides whether it runs now, needs approval, or
        is refused.

        If the result says an approval is pending, tell the user it is waiting
        for their confirmation. Do not say the action was done.

        Args:
            toolkit (str): The capability's toolkit, from the brain manifest.
            op (str): The operation name.
            params (dict): Arguments for the operation. (default: :obj:`None`)

        Returns:
            str: What actually happened — executed, pending approval, or denied.
        """
        body, failure = await brain.call_body(
            "POST",
            "/api/hands/run",
            json_body={"toolkit": toolkit, "op": op, "params": params or {}},
        )
        if failure is not None:
            return _render(failure)

        outcome = (body or {}).get("status")
        inner = (body or {}).get("result") or {}
        error = (body or {}).get("error")

        # Mirrors brain:app/hands/base.py HandResult.as_str. The wording is the
        # contract, not a suggestion, so it is reproduced rather than
        # paraphrased — especially the pending_approval sentence.
        if outcome == "executed":
            return f"Done: {json.dumps(inner, default=str)[:500]}"
        if outcome == "pending_approval":
            return (
                "This action needs the user's approval before it runs. An "
                "approval request has been created. Tell the user it is "
                "waiting for their confirmation — do NOT claim it was done."
            )
        if outcome == "denied":
            return f"Not permitted: {error or 'policy denied'}"
        return f"Action failed: {error or 'unknown error'}"

    async def list_capabilities(self) -> str:
        r"""List the governed actions the organisation allows.

        Call this before `execute_capability` when unsure what exists.

        Returns:
            str: The capability manifest — toolkits, operations, policies.
        """
        payload = await brain.call("GET", "/api/hands/toolkits")
        return _render(payload)

    def get_tools(self) -> list[FunctionTool]:
        return [
            FunctionTool(self.brain_search),
            FunctionTool(self.brain_get_document),
            FunctionTool(self.brain_graph_search),
            FunctionTool(self.brain_list_obligations),
            FunctionTool(self.brain_client_context),
            FunctionTool(self.list_capabilities),
            FunctionTool(self.execute_capability),
        ]
