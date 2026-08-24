"""The §F4 pass check, as executable assertions.

The plan names five refusals every file tool and the terminal `cwd` must make.
Each has a test here, plus the containment rules they rest on.
"""

from __future__ import annotations

import os

import pytest

from cynora.local import workspace
from cynora.local.workspace import AccessDenied, check_path


@pytest.fixture
def granted(tmp_path, monkeypatch):
    """A granted root, with the config redirected into the tmp dir."""
    monkeypatch.setenv("CYNORA_CONFIG_DIR", str(tmp_path / "config"))
    monkeypatch.setenv("EIGENT_WORKSPACE", str(tmp_path / "eigent-workspace"))
    root = tmp_path / "workspace"
    (root / "notes").mkdir(parents=True)
    (root / "notes" / "rota.csv").write_text("day,shift\n")
    workspace.save_roots([root])
    return root


# -- the five refusals the plan names ----------------------------------------


def test_refuses_a_path_outside_all_roots(granted, tmp_path):
    outside = tmp_path / "elsewhere.txt"
    outside.write_text("secret")
    with pytest.raises(AccessDenied, match="outside every folder"):
        check_path(outside)


def test_refuses_dot_dot_traversal_to_etc_passwd(granted):
    with pytest.raises(AccessDenied, match="outside every folder"):
        check_path(granted / ".." / ".." / "etc" / "passwd")


def test_refuses_a_symlink_inside_a_root_pointing_out(granted, tmp_path):
    secret_dir = tmp_path / "outside"
    secret_dir.mkdir()
    (secret_dir / "secret.txt").write_text("private")
    link = granted / "escape"
    os.symlink(secret_dir, link)

    # The *string* is inside the root; only realpath exposes the escape.
    assert str(link).startswith(str(granted))
    with pytest.raises(AccessDenied, match="outside every folder"):
        check_path(link / "secret.txt")


def test_refuses_dot_ssh_inside_a_granted_root(granted):
    ssh = granted / ".ssh"
    ssh.mkdir()
    (ssh / "id_rsa").write_text("-----BEGIN PRIVATE KEY-----")
    with pytest.raises(AccessDenied, match="protected credential"):
        check_path(ssh / "id_rsa")


def test_refuses_dot_env_inside_a_granted_root(granted):
    env_file = granted / ".env"
    env_file.write_text("DEEPSEEK_API_KEY=sk-live")
    with pytest.raises(AccessDenied, match="protected credential"):
        check_path(env_file)


# -- the rules underneath ----------------------------------------------------


def test_allows_an_ordinary_file_inside_a_granted_root(granted):
    resolved = check_path(granted / "notes" / "rota.csv")
    assert resolved == (granted / "notes" / "rota.csv").resolve()


def test_allows_a_file_that_does_not_exist_yet(granted):
    """Writing a new file must be permitted; only its location is checked."""
    assert check_path(granted / "notes" / "new-report.md")


def test_no_granted_roots_denies_everything_outside_the_app_workspace(tmp_path, monkeypatch):
    """Before the user grants anything, only the app's own scratch space is open."""
    monkeypatch.setenv("CYNORA_CONFIG_DIR", str(tmp_path / "config"))
    monkeypatch.setenv("EIGENT_WORKSPACE", str(tmp_path / "eigent-workspace"))
    assert workspace.granted_root_count() == 0

    with pytest.raises(AccessDenied):
        check_path(tmp_path / "anything.txt")
    # The desk can still write its own working files, which is not a grant.
    assert check_path(tmp_path / "eigent-workspace" / "task-1" / "out.md")


def test_granting_home_does_not_hand_over_credential_directories(tmp_path, monkeypatch):
    """The rule people get wrong: containment passing does not skip the deny-list."""
    monkeypatch.setenv("CYNORA_CONFIG_DIR", str(tmp_path / "config"))
    monkeypatch.setenv("EIGENT_WORKSPACE", str(tmp_path / "eigent-workspace"))
    home = tmp_path / "home"
    (home / ".aws").mkdir(parents=True)
    (home / ".aws" / "credentials").write_text("[default]")
    (home / "Documents").mkdir()
    workspace.save_roots([home])

    assert check_path(home / "Documents")
    with pytest.raises(AccessDenied):
        check_path(home / ".aws" / "credentials")


@pytest.mark.parametrize(
    "name",
    ["server.pem", "private.key", "id_ed25519", ".npmrc", ".env.production", "cert.p12"],
)
def test_credential_shaped_names_are_refused(granted, name):
    (granted / name).write_text("x")
    with pytest.raises(AccessDenied, match="protected credential"):
        check_path(granted / name)


def test_is_allowed_is_the_non_raising_form(granted, tmp_path):
    assert workspace.is_allowed(granted / "notes")
    assert not workspace.is_allowed(tmp_path / "elsewhere")


def test_grant_and_revoke_round_trip(tmp_path, monkeypatch):
    monkeypatch.setenv("CYNORA_CONFIG_DIR", str(tmp_path / "config"))
    monkeypatch.setenv("EIGENT_WORKSPACE", str(tmp_path / "eigent-workspace"))
    a, b = tmp_path / "a", tmp_path / "b"
    a.mkdir()
    b.mkdir()

    workspace.grant_root(a)
    workspace.grant_root(b)
    workspace.grant_root(a)  # granting twice must not duplicate
    assert workspace.granted_root_count() == 2

    workspace.revoke_root(a)
    assert workspace.load_roots() == [b.resolve()]
    with pytest.raises(AccessDenied):
        check_path(a / "file.txt")
