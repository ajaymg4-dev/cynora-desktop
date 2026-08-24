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

"""Local-index routes for the renderer (plan §F4.2, the ⌘K palette entry).

The agent reaches the index through `LocalToolkit.search_local`. The palette
needs the same answer from the renderer, and the renderer cannot open a SQLite
file, so the index gets one read-only HTTP surface on the desk's own loopback
backend.

Two things this deliberately does not do:

* It does not accept a path and hand back bytes. Reading is the file tools'
  job, and they go through the F4 gate. This returns only what is already in
  the index, which is itself gated at write time.
* It does not leave the machine. Same rule as the index: the only path-derived
  value that ever goes upstream is a count.
"""

from __future__ import annotations

from fastapi import APIRouter, Query

from cynora.local import indexer
from cynora.local.workspace import load_roots

router = APIRouter(prefix="/cynora/local", tags=["Cynora local"])


@router.get("/search")
def search_local(
    q: str = Query("", description="Words to match in file names or contents"),
    limit: int = Query(15, ge=1, le=100),
) -> dict:
    """Search the local index. Never reaches the network."""
    roots = load_roots()
    if not roots:
        return {"results": [], "granted_root_count": 0}
    conn = indexer.connect()
    try:
        hits = indexer.search(conn, q, limit=limit)
    finally:
        conn.close()
    return {
        "granted_root_count": len(roots),
        "results": [
            {
                "path": hit.path,
                "name": hit.name,
                "ext": hit.ext,
                "size": hit.size,
                "mtime": hit.mtime,
                "snippet": hit.snippet,
            }
            for hit in hits
        ],
    }


@router.get("/roots")
def granted_roots() -> dict:
    """The folders this desk may read. Shown so the palette can say why it is empty."""
    return {"roots": [str(root) for root in load_roots()]}
