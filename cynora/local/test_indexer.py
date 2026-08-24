"""Tests for the local index (plan §F4.2).

The claim that matters most is negative: the index must not become a way to
search what the file gate refuses to open.
"""

from __future__ import annotations

import pytest

from cynora.local import indexer, workspace


@pytest.fixture
def indexed(tmp_path, monkeypatch):
    monkeypatch.setenv("CYNORA_CONFIG_DIR", str(tmp_path / "config"))
    monkeypatch.setenv("EIGENT_WORKSPACE", str(tmp_path / "eigent-workspace"))
    root = tmp_path / "granted"
    (root / "notes").mkdir(parents=True)
    (root / "notes" / "ward_rota.csv").write_text("day,shift,clinician\nMon,early,Okafor\n")
    (root / "notes" / "policy.md").write_text("# Consent policy\nForms must be signed.\n")
    (root / "node_modules").mkdir()
    (root / "node_modules" / "junk.md").write_text("consent noise")
    workspace.save_roots([root])

    conn = indexer.connect()
    indexer.reindex(conn)
    yield conn, root
    conn.close()


def test_indexes_files_in_granted_roots(indexed):
    conn, _ = indexed
    assert conn.execute("SELECT count(*) FROM files").fetchone()[0] == 2


def test_finds_a_file_by_content(indexed):
    conn, _ = indexed
    hits = indexer.search(conn, "consent")
    assert [h.name for h in hits] == ["policy.md"]


def test_finds_a_file_by_name_fragment(indexed):
    conn, _ = indexed
    hits = indexer.search(conn, "rota")
    assert [h.name for h in hits] == ["ward_rota.csv"]


def test_skips_generated_directories(indexed):
    conn, _ = indexed
    paths = [p for (p,) in conn.execute("SELECT path FROM files")]
    assert not any("node_modules" in p for p in paths)


def test_a_new_file_becomes_findable(indexed):
    conn, root = indexed
    new = root / "notes" / "discharge.md"
    new.write_text("Discharge summary for bed 4")
    assert indexer.index_file(conn, new)
    conn.commit()
    assert [h.name for h in indexer.search(conn, "discharge")] == ["discharge.md"]


def test_the_index_refuses_what_the_file_gate_refuses(indexed, tmp_path):
    """The load-bearing negative: no searching around the gate."""
    conn, root = indexed
    secret = root / ".env"
    secret.write_text("DEEPSEEK_API_KEY=sk-live-should-never-be-searchable")
    assert indexer.index_file(conn, secret) is False

    outside = tmp_path / "outside.md"
    outside.write_text("private outside content")
    assert indexer.index_file(conn, outside) is False

    conn.commit()
    assert indexer.search(conn, "sk-live-should-never-be-searchable") == []
    assert indexer.search(conn, "private outside content") == []


def test_reindex_does_not_pick_up_credential_files(indexed):
    conn, root = indexed
    (root / "notes" / "server.pem").write_text("-----BEGIN CERTIFICATE-----")
    indexer.reindex(conn)
    paths = [p for (p,) in conn.execute("SELECT path FROM files")]
    assert not any(p.endswith("server.pem") for p in paths)


def test_revoking_a_root_un_indexes_it(indexed, tmp_path):
    conn, root = indexed
    assert conn.execute("SELECT count(*) FROM files").fetchone()[0] == 2
    workspace.revoke_root(root)
    assert indexer.prune(conn) == 2
    assert indexer.search(conn, "consent") == []


def test_a_deleted_file_is_pruned(indexed):
    conn, root = indexed
    (root / "notes" / "policy.md").unlink()
    assert indexer.prune(conn) == 1
    assert indexer.search(conn, "consent") == []


def test_reindexing_does_not_duplicate_rows(indexed):
    conn, _ = indexed
    indexer.reindex(conn)
    indexer.reindex(conn)
    assert conn.execute("SELECT count(*) FROM files").fetchone()[0] == 2
    assert len(indexer.search(conn, "consent")) == 1


def test_punctuation_in_a_query_does_not_raise(indexed):
    conn, _ = indexed
    assert indexer.search(conn, 'ward "rota" (csv)') != []
    assert indexer.search(conn, "   ") == []


def test_large_files_are_skipped(indexed):
    conn, root = indexed
    big = root / "notes" / "huge.md"
    big.write_text("x" * (indexer.MAX_INDEXED_BYTES + 1))
    assert indexer.index_file(conn, big) is False
