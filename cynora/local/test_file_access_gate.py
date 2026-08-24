"""The gate is enforced in the class the desktop actually uses (plan §F4.1).

`test_workspace.py` proves the rule; this proves it is *wired in*. The two are
separate on purpose — a correct gate nobody calls was the bug being fixed.
"""

from __future__ import annotations

import os

import pytest

from app.file_access.local_file_access import LocalFileAccess
from cynora.local import workspace
from cynora.local.workspace import AccessDenied


@pytest.fixture
def access(tmp_path, monkeypatch):
    monkeypatch.setenv("CYNORA_CONFIG_DIR", str(tmp_path / "config"))
    monkeypatch.setenv("EIGENT_WORKSPACE", str(tmp_path / "eigent-workspace"))
    root = tmp_path / "granted"
    root.mkdir()
    (root / "rota.csv").write_text("day,shift\n")
    workspace.save_roots([root])
    return LocalFileAccess(str(tmp_path / "eigent-workspace")), root


def test_read_inside_a_granted_root_works(access):
    file_access, root = access
    assert file_access.read_file(str(root / "rota.csv")) == "day,shift\n"


def test_read_outside_every_root_is_refused(access, tmp_path):
    file_access, _ = access
    secret = tmp_path / "outside.txt"
    secret.write_text("private")
    with pytest.raises(AccessDenied):
        file_access.read_file(str(secret))


def test_binary_read_is_gated_too(access, tmp_path):
    file_access, _ = access
    secret = tmp_path / "outside.bin"
    secret.write_bytes(b"\x00")
    with pytest.raises(AccessDenied):
        file_access.read_file_binary(str(secret))


def test_write_outside_every_root_is_refused(access, tmp_path):
    file_access, _ = access
    target = tmp_path / "escaped" / "note.md"
    with pytest.raises(AccessDenied):
        file_access.write_file(str(target), "hello")
    assert not target.exists(), "a refused write must not create the file"


def test_write_inside_a_granted_root_works(access):
    file_access, root = access
    file_access.write_file(str(root / "sub" / "note.md"), "hello")
    assert (root / "sub" / "note.md").read_text() == "hello"


def test_credential_files_stay_refused_inside_a_granted_root(access):
    file_access, root = access
    (root / ".env").write_text("KEY=live")
    with pytest.raises(AccessDenied):
        file_access.read_file(str(root / ".env"))


def test_symlink_escape_is_refused_through_the_file_access(access, tmp_path):
    file_access, root = access
    outside = tmp_path / "outside"
    outside.mkdir()
    (outside / "secret.txt").write_text("private")
    os.symlink(outside, root / "link")
    with pytest.raises(AccessDenied):
        file_access.read_file(str(root / "link" / "secret.txt"))


def test_exists_does_not_leak_ungranted_paths(access, tmp_path):
    """A refused path reports absent; existence is itself information."""
    file_access, _ = access
    secret = tmp_path / "outside.txt"
    secret.write_text("private")
    assert secret.exists()
    assert file_access.exists(str(secret)) is False


def test_list_dir_outside_every_root_is_refused(access, tmp_path):
    file_access, _ = access
    with pytest.raises(AccessDenied):
        file_access.list_dir(str(tmp_path))
