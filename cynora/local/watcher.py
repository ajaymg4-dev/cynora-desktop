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

"""The filesystem watcher that keeps the local index current (plan §F4.2).

Without this, indexing is something a user has to remember to do, and the
plan's promise — "a new file in a granted root is agent-findable within 30 s" —
is a manual procedure wearing a latency figure. The watcher makes it automatic.

Two properties matter more than speed:

1. **The watcher is not a second door.** Every change it sees goes through
   `index_file`, which calls the same `check_path` gate the file tools use. A
   `.env` created in a granted root is *seen* by the watcher and *refused* by
   the indexer, so it never becomes searchable.
2. **A revoked root un-indexes.** Grants change while the desk runs, so the
   loop re-reads them on every timeout tick and rebuilds the watch set when
   they differ, pruning what is no longer permitted.

`watchfiles` is already in the desktop runtime (a uvicorn dependency), so this
adds no packaging weight.
"""

from __future__ import annotations

import logging
import threading
from pathlib import Path

from cynora.local import indexer
from cynora.local.workspace import implicit_roots, load_roots

logger = logging.getLogger(__name__)

# How long the rust watcher blocks before handing control back so we can
# re-read the grant list. Well inside the 30 s the plan asks for.
TICK_MS = 5_000

# A burst larger than this is a checkout or an unzip, not editing. Walking the
# roots once is cheaper than indexing ten thousand individual events.
BURST_REINDEX_THRESHOLD = 500


def _skipped(path: Path, roots: list[Path]) -> bool:
    """Directories the index never covers, matched *below* a granted root.

    The test has to be relative to the root, not absolute: the implicit
    workspace lives at `~/.eigent/workspace`, and a rule that skipped every
    dotted path segment would skip the workspace itself. `reindex` has the same
    property for free, because `os.walk` only filters directories below root.
    """
    for root in roots:
        try:
            relative = path.relative_to(root)
        except ValueError:
            continue
        return any(indexer._should_skip_dir(part) for part in relative.parts[:-1])
    return False


def apply_changes(conn, changes, roots: list[Path] | None = None) -> tuple[int, int]:
    """Apply one batch of `(Change, path)` events. Returns (indexed, forgotten).

    Split out from the loop so the interesting half is testable without a
    filesystem race: feed it events, assert the index.
    """
    indexed = forgotten = 0
    known = current_roots() if roots is None else roots
    for _change, raw in changes:
        path = Path(raw)
        if _skipped(path, known):
            continue
        if path.is_file():
            if indexer.index_file(conn, path):
                indexed += 1
        else:
            # Deleted, or a directory event. `forget` on a path that was never
            # indexed is a no-op, so no existence test is needed.
            indexer.forget(conn, path)
            forgotten += 1
    conn.commit()
    return indexed, forgotten


def current_roots() -> list[Path]:
    """Everything the watcher should be watching, granted plus implicit."""
    seen: list[Path] = []
    for root in load_roots() + implicit_roots():
        if root not in seen and root.is_dir():
            seen.append(root)
    return seen


class IndexWatcher:
    """A background thread keeping the index in step with the granted roots."""

    def __init__(self, *, tick_ms: int = TICK_MS) -> None:
        self._tick_ms = tick_ms
        self._stop = threading.Event()
        self._thread: threading.Thread | None = None

    def start(self) -> bool:
        """Start watching. Returns False when `watchfiles` is unavailable."""
        try:
            import watchfiles  # noqa: F401
        except ImportError:
            logger.warning("watchfiles is unavailable; the local index stays manual")
            return False
        if self._thread is not None:
            return True
        self._stop.clear()
        self._thread = threading.Thread(
            target=self._run, name="cynora-index-watcher", daemon=True
        )
        self._thread.start()
        return True

    def stop(self, timeout: float = 5.0) -> None:
        self._stop.set()
        thread, self._thread = self._thread, None
        if thread is not None:
            thread.join(timeout)

    def _run(self) -> None:
        while not self._stop.is_set():
            roots = current_roots()
            if not roots:
                # No grants yet. Nothing to watch and nothing to prune.
                self._stop.wait(self._tick_ms / 1000)
                continue
            try:
                self._watch(roots)
            except Exception:  # a dead watcher must not take the desk with it
                logger.warning("local index watcher restarting", exc_info=True)
                self._stop.wait(self._tick_ms / 1000)

    def _watch(self, roots: list[Path]) -> None:
        from watchfiles import watch

        conn = indexer.connect()
        try:
            # A newly granted root has files that predate the watch.
            indexer.reindex(conn, roots)
            indexer.prune(conn)
            for changes in watch(
                *roots,
                stop_event=self._stop,
                rust_timeout=self._tick_ms,
                yield_on_timeout=True,
                raise_interrupt=False,
            ):
                if self._stop.is_set():
                    return
                if len(changes) >= BURST_REINDEX_THRESHOLD:
                    indexer.reindex(conn, roots)
                    indexer.prune(conn)
                elif changes:
                    apply_changes(conn, changes, roots)
                if current_roots() != roots:
                    return  # rebuild the watch set against the new grants
        finally:
            conn.close()


_watcher: IndexWatcher | None = None


def start_watcher() -> bool:
    """Install the process-wide watcher. Idempotent; safe to call at startup."""
    global _watcher
    if _watcher is None:
        _watcher = IndexWatcher()
    return _watcher.start()


def stop_watcher() -> None:
    global _watcher
    if _watcher is not None:
        _watcher.stop()
        _watcher = None
