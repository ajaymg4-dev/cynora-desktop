"""The DocGen bridge (plan §F5.4) — the brain generates, the desk receives.

The division of labour is the whole point, and it is not arbitrary. Document
*generation* is the brain's: the skills engine, the DocContent renderers and
the brand kit all live there, and they are what make a generated document look
like the organisation's rather than like a word processor's defaults. The desk
does not reimplement any of it. It asks, and it puts the answer where the user
can open it.

So this module is deliberately thin, and its two interesting properties are at
the edges:

* **The file lands through the F4 gate.** A generated DOCX is still a write to
  the user's disk, so `check_path` decides where it may go. "The brain sent it"
  is not an argument the gate accepts.
* **A failure is reported, never narrated.** The brain client returns typed
  refusals; an unreachable brain produces "the server was unreachable", not a
  model-authored summary of a document that does not exist.
"""

from __future__ import annotations

import json
import os
import re
from pathlib import Path

import httpx
from camel.toolkits import FunctionTool

from app.agent.toolkit.abstract_toolkit import AbstractToolkit
from app.service.task import Agents

from cynora.brain import client
from cynora.local.workspace import AccessDenied, check_path, implicit_roots, load_roots

DOWNLOAD_TIMEOUT = 120.0
MAX_DOCUMENT_BYTES = 50 * 1024 * 1024


def default_output_dir() -> Path:
    """Where a generated document goes when the user did not say.

    The first granted root, or the app's own workspace when nothing is granted
    — never the home directory, and never a path the gate would refuse.
    """
    roots = load_roots()
    if roots:
        return roots[0]
    implicit = implicit_roots()
    if implicit:
        return implicit[0]
    raise AccessDenied(
        "This desk has no granted folders yet, so there is nowhere to save the "
        "document. Grant one in Settings first."
    )


def safe_filename(name: str, fallback: str = "document.docx") -> str:
    """Strip anything that could make a filename traverse or hide.

    The gate would catch a traversal anyway; this exists so the *reason* the
    user sees is "we renamed your file", not "access denied on a path you never
    typed".
    """
    base = os.path.basename(str(name or "").strip().replace("\\", "/"))
    base = re.sub(r"[\x00-\x1f]", "", base).lstrip(".")
    base = re.sub(r'[<>:"|?*]', "_", base)
    return base or fallback


async def download_to(url: str, destination: Path) -> int:
    """Fetch the generated file and write it inside the gate. Returns bytes written."""
    resolved = check_path(destination)
    async with httpx.AsyncClient(timeout=DOWNLOAD_TIMEOUT, follow_redirects=True) as http:
        response = await http.get(url)
        response.raise_for_status()
        payload = response.content
    if len(payload) > MAX_DOCUMENT_BYTES:
        raise ValueError(
            f"The generated document is {len(payload) // 1024 // 1024} MB, larger "
            "than this desk accepts."
        )
    resolved.parent.mkdir(parents=True, exist_ok=True)
    resolved.write_bytes(payload)
    return len(payload)


async def generate(
    brief: str,
    *,
    template_id: str | None = None,
    filename: str | None = None,
    folder: str | None = None,
) -> dict:
    """Ask the brain for a document and land it locally. Returns a typed result."""
    body: dict = {"brief": brief, "ingest": True, "allow_incomplete": False}
    if template_id:
        body["template_id"] = template_id
    if filename:
        body["output_filename"] = safe_filename(filename)

    payload, failure = await client.call_body(
        "POST", "/api/generation/generate/ai", json_body=body, timeout=180.0
    )
    if failure is not None:
        # Includes the 422 the brain returns when required values are unknown —
        # the caller must see that list, not a document with holes in it.
        return failure
    if not isinstance(payload, dict):
        return {"status": "error", "reason": "The Cynora server returned an unexpected body."}

    url = payload.get("download_url")
    if not url:
        return {
            "status": "error",
            "reason": "The document was generated but the server returned no download link.",
            "document_id": payload.get("document_id"),
        }

    try:
        target_dir = Path(folder).expanduser() if folder else default_output_dir()
        destination = target_dir / safe_filename(payload.get("filename") or filename or "")
        written = await download_to(url, destination)
    except AccessDenied as exc:
        return {
            "status": "denied",
            "reason": str(exc),
            "document_id": payload.get("document_id"),
            "note": "The document exists in the organisation; only the local copy was refused.",
        }
    except (httpx.HTTPError, OSError, ValueError) as exc:
        return {
            "status": "error",
            "reason": f"The document was generated but could not be saved locally: {exc}",
            "document_id": payload.get("document_id"),
        }

    return {
        "status": "ok",
        "path": str(destination),
        "filename": destination.name,
        "size_bytes": written,
        "document_id": payload.get("document_id"),
        "generation_path": payload.get("generation_path"),
        "missing_placeholders": payload.get("missing_placeholders") or [],
    }


class DocGenToolkit(AbstractToolkit):
    """Generate a branded document through the organisation, saved on this desk."""

    agent_name: str = Agents.single_agent

    def __init__(self, api_task_id: str, agent_name: str | None = None) -> None:
        self.api_task_id = api_task_id
        if agent_name is not None:
            self.agent_name = agent_name

    async def list_document_templates(self) -> str:
        r"""List the organisation's document templates.

        Call this before generating when the user names a kind of document
        ("the discharge summary", "our standard engagement letter") so you use
        the organisation's template rather than inventing a layout.

        Returns:
            str: Templates with their ids and names.
        """
        result = await client.call("GET", "/api/generation/templates", params={"limit": 50})
        return json.dumps(result, default=str)

    async def generate_document(
        self,
        brief: str,
        template_id: str | None = None,
        filename: str | None = None,
        folder: str | None = None,
    ) -> str:
        r"""Generate a branded document and save it on this machine.

        The organisation generates it — its templates, its brand — and the file
        lands in a folder the user has granted. Report the path back to the
        user so they can open it.

        Args:
            brief (str): What the document should say and who it is for.
            template_id (str): Optional organisation template to fill.
                (default: :obj:`None`)
            filename (str): Optional output file name. (default: :obj:`None`)
            folder (str): Optional granted folder to save into.
                (default: :obj:`None`)

        Returns:
            str: The saved path, or a stated reason it could not be produced.
        """
        result = await generate(
            brief, template_id=template_id, filename=filename, folder=folder
        )
        return json.dumps(result, default=str)

    def get_tools(self) -> list[FunctionTool]:
        return [
            FunctionTool(self.list_document_templates),
            FunctionTool(self.generate_document),
        ]
