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

"""Tests for the local-index HTTP surface (plan §F4.2).

Mounted on a bare FastAPI app rather than eigent's, because importing
`app.main` pulls the whole runtime; the routes under test depend on none of it.
"""

from __future__ import annotations

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from cynora.api.local_routes import router
from cynora.local import indexer
from cynora.local.workspace import save_roots


@pytest.fixture
def client(tmp_path, monkeypatch):
    config = tmp_path / "config"
    config.mkdir()
    workspace = tmp_path / "workspace"
    workspace.mkdir()
    monkeypatch.setenv("CYNORA_CONFIG_DIR", str(config))
    monkeypatch.setenv("EIGENT_WORKSPACE", str(workspace))
    app = FastAPI()
    app.include_router(router)
    return TestClient(app)


def test_no_granted_roots_reports_zero_rather_than_erroring(client):
    body = client.get("/cynora/local/search", params={"q": "rota"}).json()
    assert body == {"results": [], "granted_root_count": 0}


def test_search_returns_indexed_files(client, tmp_path):
    root = tmp_path / "granted"
    root.mkdir()
    (root / "ward_rota.csv").write_text("nurse,shift\nAB,night\n", encoding="utf-8")
    save_roots([root])
    conn = indexer.connect()
    try:
        indexer.reindex(conn, [root])
    finally:
        conn.close()

    body = client.get("/cynora/local/search", params={"q": "rota"}).json()
    assert body["granted_root_count"] == 1
    assert [entry["name"] for entry in body["results"]] == ["ward_rota.csv"]
    assert body["results"][0]["ext"] == ".csv"


def test_a_denied_file_is_not_searchable_through_http(client, tmp_path):
    root = tmp_path / "granted"
    root.mkdir()
    (root / ".env").write_text("API_KEY=hunter2", encoding="utf-8")
    save_roots([root])
    conn = indexer.connect()
    try:
        indexer.reindex(conn, [root])
    finally:
        conn.close()

    body = client.get("/cynora/local/search", params={"q": "hunter2"}).json()
    assert body["results"] == []


def test_roots_route_lists_the_granted_folders(client, tmp_path):
    root = tmp_path / "granted"
    root.mkdir()
    save_roots([root])
    body = client.get("/cynora/local/roots").json()
    assert body["roots"] == [str(root.resolve())]


def test_a_punctuation_only_query_does_not_raise(client, tmp_path):
    root = tmp_path / "granted"
    root.mkdir()
    save_roots([root])
    response = client.get("/cynora/local/search", params={"q": '"" OR *'})
    assert response.status_code == 200
    assert response.json()["results"] == []
