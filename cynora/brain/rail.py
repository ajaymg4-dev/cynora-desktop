"""Register the brain's MCP rail as an MCP server for the desk (plan §F3.1).

The rail (`brain:app/mcp_server/rail.py`) is the *discovery and governed-write*
surface: a small generic tool set behind the org's policy gate. The frequent
typed reads live in `brain_toolkit.py` instead — see that module for why.

This writes an `mcpServers` entry into eigent's own MCP config, so the rail
arrives through the machinery eigent already has rather than through a second
parallel path.

The token is written into a config file on disk, which is worth stating
plainly: `~/.eigent/mcp.json` is how eigent passes headers to an MCP server,
and there is no in-memory alternative in that design. The file is per-user, the
token is device-bound (so a copy is useless on another machine), and
`clear_brain_rail` removes it on sign-out.
"""

from __future__ import annotations

import logging

from app.service.mcp_config import add_mcp, read_mcp_config, remove_mcp, update_mcp

from cynora.brain import client as brain

logger = logging.getLogger(__name__)

RAIL_SERVER_NAME = "cynora-brain"
RAIL_PATH = "/api/mcp/rail"


def rail_entry(brain_url: str, token: str) -> dict:
    """The `mcpServers` entry for the brain rail. Streamable HTTP, not stdio.

    F0 verified the fork's MCP client speaks streamable HTTP against this exact
    rail, so no stdio shim is needed.
    """
    return {
        "url": f"{brain_url.rstrip('/')}{RAIL_PATH}",
        "headers": {"Authorization": f"Bearer {token}"},
    }


def register_brain_rail(brain_url: str | None = None, token: str | None = None) -> bool:
    """Point the desk's MCP config at this org's rail. Returns whether it was written."""
    url = (brain_url or brain.brain_url()).rstrip("/")
    jwt = token or brain.brain_token()
    if not url or not jwt:
        logger.info("No Cynora brain configured; the MCP rail was not registered.")
        return False

    entry = rail_entry(url, jwt)
    config = read_mcp_config()
    if RAIL_SERVER_NAME in config.get("mcpServers", {}):
        # A new sign-in means a new token; `add_mcp` would keep the stale one.
        update_mcp(RAIL_SERVER_NAME, entry)
    else:
        add_mcp(RAIL_SERVER_NAME, entry)
    return True


def clear_brain_rail() -> None:
    """Remove the rail entry — and with it the stored token — on sign-out."""
    remove_mcp(RAIL_SERVER_NAME)
