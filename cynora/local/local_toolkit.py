"""`search_local` — the local index as an agent tool (plan §F4.2/§F4.3).

Paired with the BrainToolkit, this is what makes the two-worlds prompt true
rather than aspirational: the agent has one tool for "what does the
organisation know" and one for "what is on this machine", and the second never
sends anything anywhere.

The system context (§F4.3) lives here too, because it answers the question the
agent otherwise guesses at: which folders am I actually allowed to look in?
"""

from __future__ import annotations

import json
import os
import platform
import shutil

from camel.toolkits import FunctionTool

from app.agent.toolkit.abstract_toolkit import AbstractToolkit
from app.service.task import Agents

from cynora.local import indexer
from cynora.local.workspace import load_roots


class LocalToolkit(AbstractToolkit):
    """Search and describe this machine, without anything leaving it."""

    agent_name: str = Agents.single_agent

    def __init__(self, api_task_id: str, agent_name: str | None = None) -> None:
        self.api_task_id = api_task_id
        if agent_name is not None:
            self.agent_name = agent_name

    def search_local(self, query: str, limit: int = 15) -> str:
        r"""Search files on this machine by name and content.

        Use this to find a file the user refers to without giving a full path —
        "the ward rota", "last month's invoice". It searches only the folders
        the user has granted, and nothing about the results leaves this
        machine.

        Args:
            query (str): Words to look for in file names or contents.
            limit (int): Maximum results. (default: :obj:`15`)

        Returns:
            str: Matching files with their paths and a matching snippet.
        """
        if not load_roots():
            return (
                "No folders have been granted on this desk yet, so there is "
                "nothing to search. Ask the user to grant a folder in Settings."
            )
        conn = indexer.connect()
        try:
            hits = indexer.search(conn, query, limit=limit)
        finally:
            conn.close()

        if not hits:
            return f"No local files match '{query}'."
        return json.dumps(
            [
                {
                    "path": hit.path,
                    "name": hit.name,
                    "size": hit.size,
                    "snippet": hit.snippet,
                }
                for hit in hits
            ],
            default=str,
        )

    def describe_this_machine(self) -> str:
        r"""What this machine is, and which folders you may use.

        Call this when you need to know where you are allowed to read or write
        before proposing a path.

        Returns:
            str: OS, hostname, user, granted folders and free disk space.
        """
        roots = [str(root) for root in load_roots()]
        try:
            free_gb = round(shutil.disk_usage(os.path.expanduser("~")).free / 1e9, 1)
        except OSError:
            free_gb = None
        return json.dumps(
            {
                "os": platform.system(),
                "os_version": platform.release(),
                "arch": platform.machine(),
                "hostname": platform.node(),
                "user": os.environ.get("USER") or os.environ.get("USERNAME") or "",
                "granted_folders": roots,
                "granted_folder_count": len(roots),
                "free_disk_gb": free_gb,
                "note": (
                    "Only the granted folders are readable. Credential files "
                    "(.ssh, .env, keys) stay off-limits even inside them."
                ),
            }
        )

    def get_tools(self) -> list[FunctionTool]:
        return [
            FunctionTool(self.search_local),
            FunctionTool(self.describe_this_machine),
        ]
