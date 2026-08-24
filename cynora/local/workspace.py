"""Granted roots and the file-access gate (plan §F4.1).

The audit this replaces, stated plainly: `app/file_access/local_file_access.py`
— the implementation the desktop actually uses — performs **no containment at
all**. `read_file` is `Path(path).read_text()`. `upload_file_access.py` does
check, but only on the upload path. So on a clinician's laptop the agent could
read `~/.ssh/id_rsa` if it thought of the path. That is the gap this module
closes.

Three rules, in the order they are applied:

1. **`realpath` before the prefix test.** A prefix check on the *given* path is
   escapable: a symlink inside a granted root pointing at `/etc` passes a
   string comparison and then reads `/etc`. Resolution happens first, and the
   resolved path is what everything downstream uses.
2. **A path must sit inside a root the user explicitly granted**, with one
   named exception: the app's own task workspace (see `implicit_roots`). An
   empty grant list therefore leaves the user's own files closed, which is the
   correct behaviour on first run — the agent asks rather than assumes.
3. **The deny-list holds *inside* granted roots.** Granting `~` must not hand
   over `~/.ssh`. This is the rule people get wrong: containment is checked and
   the sensitive-file check is skipped because "it's in the workspace".
"""

from __future__ import annotations

import fnmatch
import json
import os
from pathlib import Path

# Directory and file patterns that stay off-limits even inside a granted root.
# Matched against the resolved path's parts and final name.
DENIED_DIR_NAMES = {
    ".ssh",
    ".aws",
    ".gnupg",
    ".gpg",
    ".kube",
    ".docker",
    ".password-store",
    "keychains",
}

DENIED_NAME_PATTERNS = (
    ".env",
    ".env.*",
    "*.pem",
    "*.key",
    "*.pfx",
    "*.p12",
    "id_rsa",
    "id_rsa.*",
    "id_ed25519",
    "id_ed25519.*",
    "*.keystore",
    "credentials",
    ".netrc",
    ".npmrc",
    ".pypirc",
)


class AccessDenied(PermissionError):
    """A path the desk may not touch. The message is shown to the user."""


def _config_path() -> Path:
    base = os.environ.get("CYNORA_CONFIG_DIR") or os.path.expanduser("~/.cynora")
    return Path(base) / "granted-roots.json"


def implicit_roots() -> list[Path]:
    """Roots the app owns, and therefore need not be granted.

    The task workspace the desk creates for itself (`~/.eigent/workspace`) is
    the agent's own scratch space — every file in it was put there by this app,
    at the user's request. Requiring a grant for it would mean the desk cannot
    write its own working files, which is not a security boundary, just a
    broken app. Nothing else is implicit.
    """
    base = os.environ.get("EIGENT_WORKSPACE") or os.path.expanduser("~/.eigent/workspace")
    try:
        root = Path(base).expanduser()
        root.mkdir(parents=True, exist_ok=True)
        return [root.resolve()]
    except OSError:
        return []


def load_roots() -> list[Path]:
    """The roots the user has granted, resolved. Empty until they grant one."""
    path = _config_path()
    try:
        raw = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return []
    roots = []
    for entry in raw if isinstance(raw, list) else []:
        try:
            roots.append(Path(entry).expanduser().resolve())
        except OSError:
            continue
    return roots


def save_roots(roots: list[str | Path]) -> list[Path]:
    """Persist the granted roots. The desk sends only their *count* upstream."""
    path = _config_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    resolved = [Path(r).expanduser().resolve() for r in roots]
    path.write_text(json.dumps([str(r) for r in resolved], indent=2), encoding="utf-8")
    return resolved


def grant_root(root: str | Path) -> list[Path]:
    """Add one root to the grant list."""
    current = load_roots()
    new = Path(root).expanduser().resolve()
    if new not in current:
        current.append(new)
    return save_roots(current)


def revoke_root(root: str | Path) -> list[Path]:
    target = Path(root).expanduser().resolve()
    return save_roots([r for r in load_roots() if r != target])


def _resolve(path: str | Path) -> Path:
    """`realpath`, tolerating a not-yet-existing leaf (a file about to be written).

    ``Path.resolve()`` follows symlinks for the parts that exist, which is
    exactly what rule 1 needs: a symlinked directory anywhere in the path is
    resolved to its target before containment is tested.
    """
    return Path(path).expanduser().resolve()


def _is_denied_name(resolved: Path, roots: list[Path]) -> str | None:
    """Deny-list check, applied to every path segment inside the granted root."""
    for part in resolved.parts:
        if part.lower() in DENIED_DIR_NAMES:
            return part

    name = resolved.name
    for pattern in DENIED_NAME_PATTERNS:
        if fnmatch.fnmatch(name, pattern) or fnmatch.fnmatch(name.lower(), pattern):
            return name
    return None


def check_path(path: str | Path, *, roots: list[Path] | None = None) -> Path:
    """Return the resolved path, or raise `AccessDenied` with a stated reason.

    Every file tool and the terminal's working directory go through here.
    """
    granted = (load_roots() + implicit_roots()) if roots is None else roots
    if not granted:
        raise AccessDenied(
            "This desk has no granted folders yet. Grant one in Settings before "
            "asking for local files."
        )

    resolved = _resolve(path)

    inside = None
    for root in granted:
        try:
            resolved.relative_to(root)
        except ValueError:
            continue
        inside = root
        break

    if inside is None:
        raise AccessDenied(
            f"'{resolved}' is outside every folder you have granted. "
            "Grant that folder first if you meant to include it."
        )

    denied = _is_denied_name(resolved, granted)
    if denied is not None:
        raise AccessDenied(
            f"'{resolved}' is a protected credential location ('{denied}') and stays "
            "off-limits even inside a granted folder."
        )

    return resolved


def is_allowed(path: str | Path, *, roots: list[Path] | None = None) -> bool:
    """Non-raising form, for UI affordances that should simply not appear."""
    try:
        check_path(path, roots=roots)
        return True
    except AccessDenied:
        return False


def granted_root_count() -> int:
    """The only path-derived number that ever leaves this machine (§F2b.4)."""
    return len(load_roots())
