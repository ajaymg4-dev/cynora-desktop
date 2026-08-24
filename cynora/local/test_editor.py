"""Tests for gated in-panel editing (plan §F5.3).

The pass check the plan asks for is byte-level: "bytes change on disk; Undo
restores". These assert exactly that, plus the refusals — because an editor
that writes wherever it is told would undo F4 through the front door.
"""

from __future__ import annotations

import time

import pytest

from cynora.local import editor
from cynora.local.workspace import AccessDenied, save_roots


@pytest.fixture
def desk(tmp_path, monkeypatch):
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


def test_save_changes_the_bytes_and_undo_restores_them(desk):
    target = desk / "notes.md"
    target.write_text("# Original\n", encoding="utf-8")
    original = target.read_bytes()

    record = editor.write_text(target, "# Edited\nNew line\n")
    assert target.read_bytes() != original
    assert target.read_text(encoding="utf-8") == "# Edited\nNew line\n"

    editor.undo(record["id"])
    assert target.read_bytes() == original


def test_a_csv_round_trips_the_same_way(desk):
    target = desk / "rota.csv"
    target.write_text("name,shift\nAB,night\n", encoding="utf-8")
    original = target.read_bytes()

    record = editor.write_text(target, "name,shift\nAB,day\nCD,night\n")
    assert target.read_bytes() != original
    editor.undo(record["id"])
    assert target.read_bytes() == original


def test_a_bak_sits_beside_the_file(desk):
    target = desk / "notes.md"
    target.write_text("first", encoding="utf-8")
    editor.write_text(target, "second")
    backup = desk / "notes.md.bak"
    assert backup.exists()
    assert backup.read_text(encoding="utf-8") == "first"


def test_a_write_outside_every_granted_root_is_refused(desk, tmp_path):
    outside = tmp_path / "elsewhere.md"
    outside.write_text("untouched", encoding="utf-8")
    with pytest.raises(AccessDenied):
        editor.write_text(outside, "overwritten")
    assert outside.read_text(encoding="utf-8") == "untouched"


def test_a_credential_file_inside_a_granted_root_is_still_refused(desk):
    secret = desk / ".env"
    secret.write_text("API_KEY=hunter2", encoding="utf-8")
    with pytest.raises(AccessDenied):
        editor.write_text(secret, "API_KEY=stolen")
    assert secret.read_text(encoding="utf-8") == "API_KEY=hunter2"


def test_a_symlink_pointing_out_of_a_root_is_refused(desk, tmp_path):
    outside = tmp_path / "outside.md"
    outside.write_text("untouched", encoding="utf-8")
    link = desk / "innocent.md"
    link.symlink_to(outside)
    with pytest.raises(AccessDenied):
        editor.write_text(link, "overwritten")
    assert outside.read_text(encoding="utf-8") == "untouched"


def test_a_docx_is_not_edited_in_the_panel(desk):
    target = desk / "report.docx"
    target.write_bytes(b"PK\x03\x04binary")
    with pytest.raises(editor.NotEditable):
        editor.write_text(target, "plain text would corrupt this")
    assert target.read_bytes() == b"PK\x03\x04binary"


def test_a_file_changed_under_the_editor_is_not_silently_overwritten(desk):
    target = desk / "notes.md"
    target.write_text("opened", encoding="utf-8")
    opened = editor.read_for_edit(target)

    time.sleep(0.01)
    target.write_text("written by the agent", encoding="utf-8")

    with pytest.raises(editor.NotEditable):
        editor.write_text(target, "the panel's stale copy", expected_mtime=opened["mtime"])
    assert target.read_text(encoding="utf-8") == "written by the agent"


def test_undoing_a_superseded_change_is_refused_rather_than_wrong(desk):
    """One `.bak` means one step of history. Say so; do not restore wrong bytes."""
    target = desk / "notes.md"
    target.write_text("v1", encoding="utf-8")
    first = editor.write_text(target, "v2")
    time.sleep(0.01)
    editor.write_text(target, "v3")

    with pytest.raises(editor.NotEditable, match="saved again"):
        editor.undo(first["id"])
    assert target.read_text(encoding="utf-8") == "v3"


def test_undoing_a_created_file_removes_it(desk):
    target = desk / "fresh.md"
    record = editor.write_text(target, "brand new")
    assert target.exists()
    result = editor.undo(record["id"])
    assert result["removed"] is True
    assert not target.exists()


def test_pending_changes_drives_the_n_files_changed_affordance(desk):
    (desk / "a.md").write_text("a", encoding="utf-8")
    (desk / "b.csv").write_text("b", encoding="utf-8")
    first = editor.write_text(desk / "a.md", "a2")
    editor.write_text(desk / "b.csv", "b2")
    assert len(editor.pending_changes()) == 2

    editor.undo(first["id"])
    assert [record.path for record in editor.pending_changes()] == [str(desk / "b.csv")]


def test_undoing_twice_is_refused(desk):
    target = desk / "notes.md"
    target.write_text("v1", encoding="utf-8")
    record = editor.write_text(target, "v2")
    editor.undo(record["id"])
    with pytest.raises(editor.NotEditable, match="already been undone"):
        editor.undo(record["id"])


def test_a_saved_file_is_immediately_searchable(desk):
    from cynora.local import indexer

    target = desk / "rota.md"
    editor.write_text(target, "Night shift: Dr Okafor")
    conn = indexer.connect()
    try:
        assert [hit.name for hit in indexer.search(conn, "Okafor")] == ["rota.md"]
    finally:
        conn.close()


def test_a_corrupt_journal_line_does_not_take_the_history_with_it(desk):
    target = desk / "notes.md"
    target.write_text("v1", encoding="utf-8")
    editor.write_text(target, "v2")
    journal = editor._journal_path()
    journal.write_text(journal.read_text(encoding="utf-8") + "{not json\n", encoding="utf-8")
    assert len(editor.load_journal()) == 1


def test_read_for_edit_refuses_what_write_refuses(desk):
    secret = desk / ".env"
    secret.write_text("API_KEY=hunter2", encoding="utf-8")
    with pytest.raises(AccessDenied):
        editor.read_for_edit(secret)
