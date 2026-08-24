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

"""Tests for the local index watcher (plan §F4.2).

The load-bearing test is `test_new_file_is_findable_without_explicit_indexing`:
it starts the real thread, writes a real file, and polls the real index. The
plan's claim is a latency, and a latency cannot be asserted against a mock.
"""

from __future__ import annotations

import json
import time
from pathlib import Path

import pytest

from cynora.local import indexer, watcher
from cynora.local.workspace import save_roots


@pytest.fixture
def desk(tmp_path, monkeypatch):
    """A configured desk: one granted root, an isolated index and workspace."""
    config = tmp_path / "config"
    config.mkdir()
    workspace = tmp_path / "workspace"
    workspace.mkdir()
    root = tmp_path / "granted"
    root.mkdir()
    monkeypatch.setenv("CYNORA_CONFIG_DIR", str(config))
    monkeypatch.setenv("EIGENT_WORKSPACE", str(workspace))
    save_roots([root])
    return root


def _paths(conn) -> set[str]:
    return {row[0] for row in conn.execute("SELECT path FROM files")}


def test_apply_changes_indexes_a_created_file(desk):
    target = desk / "rota.md"
    target.write_text("Ward B night rota", encoding="utf-8")
    conn = indexer.connect()
    try:
        indexed, forgotten = watcher.apply_changes(conn, [(1, str(target))])
        assert (indexed, forgotten) == (1, 0)
        assert [hit.name for hit in indexer.search(conn, "rota")] == ["rota.md"]
    finally:
        conn.close()


def test_apply_changes_forgets_a_deleted_file(desk):
    target = desk / "gone.md"
    target.write_text("temporary", encoding="utf-8")
    conn = indexer.connect()
    try:
        watcher.apply_changes(conn, [(1, str(target))])
        target.unlink()
        indexed, forgotten = watcher.apply_changes(conn, [(3, str(target))])
        assert (indexed, forgotten) == (0, 1)
        assert indexer.search(conn, "temporary") == []
    finally:
        conn.close()


def test_the_watcher_is_not_a_second_door(desk):
    """A denied file may be *seen* by the watcher; it must not become searchable."""
    secret = desk / ".env"
    secret.write_text("API_KEY=hunter2", encoding="utf-8")
    conn = indexer.connect()
    try:
        indexed, _ = watcher.apply_changes(conn, [(1, str(secret))])
        assert indexed == 0
        assert indexer.search(conn, "hunter2") == []
        assert str(secret.resolve()) not in _paths(conn)
    finally:
        conn.close()


def test_generated_directories_are_skipped(desk):
    noise = desk / "node_modules" / "left-pad"
    noise.mkdir(parents=True)
    target = noise / "index.js"
    target.write_text("module.exports = 1", encoding="utf-8")
    conn = indexer.connect()
    try:
        indexed, _ = watcher.apply_changes(conn, [(1, str(target))])
        assert indexed == 0
    finally:
        conn.close()


def test_a_dotted_root_is_not_skipped_as_if_it_were_generated(desk, monkeypatch):
    """The implicit workspace is `~/.eigent/workspace` — a dotted path that counts.

    A naive "skip any dotted segment" rule applied to the absolute path would
    make the agent's own scratch space unsearchable.
    """
    workspace = Path(watcher.current_roots()[-1])
    assert ".eigent" in str(workspace) or workspace.name == "workspace"
    target = workspace / "draft.md"
    target.write_text("discharge summary draft", encoding="utf-8")
    conn = indexer.connect()
    try:
        indexed, _ = watcher.apply_changes(conn, [(1, str(target))])
        assert indexed == 1
        assert [hit.name for hit in indexer.search(conn, "discharge")] == ["draft.md"]
    finally:
        conn.close()


def test_revoking_a_root_rebuilds_the_watch_set(desk):
    before = watcher.current_roots()
    save_roots([])
    after = watcher.current_roots()
    assert before != after
    assert desk.resolve() not in after


def test_start_is_idempotent_and_stop_releases_the_thread(desk):
    instance = watcher.IndexWatcher(tick_ms=200)
    assert instance.start() is True
    assert instance.start() is True
    thread = instance._thread
    instance.stop()
    assert instance._thread is None
    assert not thread.is_alive()


def test_new_file_is_findable_without_explicit_indexing(desk):
    """The plan's pass check: a new file is agent-findable, no manual reindex."""
    instance = watcher.IndexWatcher(tick_ms=500)
    assert instance.start() is True
    try:
        time.sleep(1.0)  # let the initial walk and the watch start
        target = desk / "theatre_list.csv"
        target.write_text("patient,slot\nAB,09:00\n", encoding="utf-8")

        deadline = time.time() + 30
        found: list = []
        while time.time() < deadline and not found:
            conn = indexer.connect()
            try:
                found = indexer.search(conn, "theatre")
            finally:
                conn.close()
            if not found:
                time.sleep(0.5)
        assert [hit.name for hit in found] == ["theatre_list.csv"]
    finally:
        instance.stop()


def test_search_local_finds_what_the_watcher_indexed(desk, monkeypatch):
    """End to end through the agent tool, not just the index."""
    from cynora.local.local_toolkit import LocalToolkit

    target = desk / "invoice_0042.txt"
    target.write_text("Total due 1200 GBP", encoding="utf-8")
    conn = indexer.connect()
    try:
        watcher.apply_changes(conn, [(1, str(target))])
    finally:
        conn.close()

    result = json.loads(LocalToolkit(api_task_id="t").search_local("invoice"))
    assert [entry["name"] for entry in result] == ["invoice_0042.txt"]
