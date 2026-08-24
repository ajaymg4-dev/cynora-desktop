"""Gated in-panel editing with undo (plan §F5.3).

The panel lets a user edit md / text / csv without leaving Cynora. Two things
make that safe rather than merely convenient:

1. **Every write goes through the F4 gate.** `check_path` decides, not the
   caller. A renderer that asks to save over `~/.ssh/config` is refused for the
   same reason the agent is — the gate is one owner, and this module is a
   client of it, not a second implementation.
2. **Every write leaves an undo record.** The `.bak` sits beside the file and
   an entry lands in a small JSONL journal, which is what makes the panel's
   "N files changed · Undo" affordance honest. Without the journal, "Undo"
   would mean "we hope there is a .bak" — and the one time there is not is the
   time the user needed it.

Undo is itself a gated write: restoring is writing, so it is checked again
rather than trusted because a journal entry exists. A journal is data, and data
can be stale or edited.
"""

from __future__ import annotations

import json
import os
import shutil
import time
import uuid
from dataclasses import asdict, dataclass
from pathlib import Path

from cynora.local import indexer
from cynora.local.workspace import AccessDenied, check_path

# Only text-shaped files edit in the panel. A DOCX is handed to Word (§F5.2);
# writing one from a textarea would corrupt it.
EDITABLE_EXTENSIONS = {
    ".md", ".markdown", ".txt", ".csv", ".tsv", ".log", ".rst",
    ".json", ".yaml", ".yml", ".toml", ".ini", ".cfg", ".xml",
}

MAX_EDIT_BYTES = 5 * 1024 * 1024

# Keep the journal bounded; it is an affordance, not an audit trail. The audit
# trail is F7's, goes to the brain, and is never trimmed.
MAX_JOURNAL_ENTRIES = 200


class NotEditable(ValueError):
    """A file the panel will not edit. The message is shown to the user."""


@dataclass(frozen=True)
class UndoRecord:
    id: str
    path: str
    backup: str
    at: float
    bytes_before: int
    bytes_after: int
    undone: bool = False


def _journal_path() -> Path:
    base = os.environ.get("CYNORA_CONFIG_DIR") or os.path.expanduser("~/.cynora")
    return Path(base) / "edit-journal.jsonl"


def is_editable(path: str | Path) -> bool:
    return Path(path).suffix.lower() in EDITABLE_EXTENSIONS


def _require_editable(resolved: Path) -> None:
    if not is_editable(resolved):
        raise NotEditable(
            f"'{resolved.name}' is not a text file Cynora edits in the panel. "
            "Use Open with… to edit it in the application that owns it."
        )


def read_for_edit(path: str | Path) -> dict:
    """Load a file for the editor. Raises `AccessDenied` or `NotEditable`."""
    resolved = check_path(path)
    _require_editable(resolved)
    stat = resolved.stat()
    if stat.st_size > MAX_EDIT_BYTES:
        raise NotEditable(
            f"'{resolved.name}' is {stat.st_size // 1024} KB, larger than the "
            f"{MAX_EDIT_BYTES // 1024 // 1024} MB the panel editor handles."
        )
    return {
        "path": str(resolved),
        "name": resolved.name,
        "ext": resolved.suffix.lower(),
        "size": stat.st_size,
        "mtime": stat.st_mtime,
        "content": resolved.read_text(encoding="utf-8", errors="replace"),
    }


def write_text(path: str | Path, content: str, *, expected_mtime: float | None = None) -> dict:
    """Save an edit. Returns the undo record; raises rather than half-writing.

    `expected_mtime` is the panel's staleness guard: if the file changed under
    the editor — the agent wrote it, or Word did — the save is refused instead
    of silently discarding the other writer's work.
    """
    resolved = check_path(path)
    _require_editable(resolved)

    existed = resolved.exists()
    before = resolved.read_bytes() if existed else b""
    if expected_mtime is not None and existed:
        actual = resolved.stat().st_mtime
        if abs(actual - expected_mtime) > 0.001:
            raise NotEditable(
                f"'{resolved.name}' changed on disk since you opened it. Reopen it "
                "so you do not overwrite the newer version."
            )

    backup = resolved.with_name(f"{resolved.name}.bak")
    if existed:
        # copy2, not move: the file keeps its inode, so an editor or a watcher
        # holding it open is not left pointing at a renamed file.
        shutil.copy2(resolved, backup)

    payload = content.encode("utf-8")
    resolved.write_bytes(payload)

    record = UndoRecord(
        id=uuid.uuid4().hex,
        path=str(resolved),
        backup=str(backup) if existed else "",
        at=time.time(),
        bytes_before=len(before),
        bytes_after=len(payload),
    )
    _append(record)
    _reindex(resolved)
    return asdict(record)


def undo(record_id: str) -> dict:
    """Restore a file from its `.bak`. Gated again — restoring is writing."""
    entries = load_journal()
    match = next((e for e in entries if e.id == record_id), None)
    if match is None:
        raise NotEditable("That change is no longer in the undo history.")
    if match.undone:
        raise NotEditable("That change has already been undone.")

    # One `.bak` per file means exactly one step of history. A later save
    # overwrote the backup this record points at, so undoing the earlier record
    # would restore content that is not what it claims. Refuse and say so,
    # rather than quietly restoring the wrong bytes.
    newer = [
        entry
        for entry in entries
        if entry.path == match.path and not entry.undone and entry.at > match.at
    ]
    if newer:
        raise NotEditable(
            f"'{Path(match.path).name}' has been saved again since that change. "
            "Undo the most recent save first."
        )

    resolved = check_path(match.path)
    if not match.backup:
        # The save created the file, so undoing it means removing it again.
        if resolved.exists():
            resolved.unlink()
        _forget(resolved)
        _mark_undone(record_id)
        return {"path": str(resolved), "restored": False, "removed": True}

    backup = Path(match.backup)
    if not backup.exists():
        raise NotEditable(
            f"The backup for '{resolved.name}' is gone, so this change cannot be undone."
        )
    shutil.copy2(backup, resolved)
    _mark_undone(record_id)
    _reindex(resolved)
    return {"path": str(resolved), "restored": True, "removed": False}


def load_journal() -> list[UndoRecord]:
    """Every recorded edit, oldest first. A corrupt line is skipped, not fatal."""
    path = _journal_path()
    try:
        lines = path.read_text(encoding="utf-8").splitlines()
    except (OSError, ValueError):
        return []
    records = []
    for line in lines:
        try:
            data = json.loads(line)
            records.append(UndoRecord(**data))
        except (ValueError, TypeError):
            continue
    return records


def pending_changes() -> list[UndoRecord]:
    """Edits that have not been undone — the panel's "N files changed" count."""
    return [record for record in load_journal() if not record.undone]


def _write_journal(records: list[UndoRecord]) -> None:
    path = _journal_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    trimmed = records[-MAX_JOURNAL_ENTRIES:]
    path.write_text(
        "".join(json.dumps(asdict(record)) + "\n" for record in trimmed),
        encoding="utf-8",
    )


def _append(record: UndoRecord) -> None:
    _write_journal(load_journal() + [record])


def _mark_undone(record_id: str) -> None:
    records = [
        UndoRecord(**{**asdict(r), "undone": True}) if r.id == record_id else r
        for r in load_journal()
    ]
    _write_journal(records)


def _reindex(path: Path) -> None:
    """Keep the index honest after a write, without waiting for the watcher."""
    try:
        conn = indexer.connect()
    except Exception:
        return
    try:
        indexer.index_file(conn, path)
        conn.commit()
    except (AccessDenied, OSError):
        pass
    finally:
        conn.close()


def _forget(path: Path) -> None:
    try:
        conn = indexer.connect()
    except Exception:
        return
    try:
        indexer.forget(conn, path)
        conn.commit()
    finally:
        conn.close()
