"""The local index (plan §F4.2) — SQLite FTS5 over granted roots.

**Nothing here leaves the machine.** That is the whole point: the desk can
answer "where is that spreadsheet?" without the brain, and without a single
file name crossing the network. The only path-derived value that ever goes
upstream is a *count* of granted roots (§F2b.4), and it does not come from
here.

The index is deliberately boring: one SQLite file, FTS5 over name and text,
skipped for anything large or generated. What deserves attention is what it
refuses to index — the same gate the file tools use. An index that quietly
slurped `~/.ssh` would leak by search what the file gate refuses by path, and
the leak would be worse because it would be *searchable*.
"""

from __future__ import annotations

import os
import sqlite3
import time
from dataclasses import dataclass
from pathlib import Path

from cynora.local.workspace import AccessDenied, check_path, load_roots

MAX_INDEXED_BYTES = 10 * 1024 * 1024  # 10 MB, per the plan
MAX_TEXT_CHARS = 200_000

SKIP_DIRS = {
    ".git",
    "node_modules",
    "venv",
    ".venv",
    "__pycache__",
    ".mypy_cache",
    ".pytest_cache",
    "dist",
    "build",
    ".next",
    "target",
    ".tox",
    ".cache",
}

# Extensions whose bytes are worth reading into the text column. Everything
# else is still indexed by name and path — findable, just not full-text.
TEXT_EXTENSIONS = {
    ".txt", ".md", ".markdown", ".csv", ".tsv", ".json", ".yaml", ".yml",
    ".toml", ".ini", ".cfg", ".log", ".rst", ".html", ".htm", ".xml",
    ".py", ".js", ".ts", ".tsx", ".jsx", ".sh", ".sql", ".java", ".go",
    ".rs", ".c", ".h", ".cpp", ".rb", ".php", ".css", ".scss",
}


@dataclass(frozen=True)
class Hit:
    path: str
    name: str
    ext: str
    size: int
    mtime: float
    snippet: str


def index_path() -> Path:
    base = os.environ.get("CYNORA_CONFIG_DIR") or os.path.expanduser("~/.cynora")
    return Path(base) / "local-index.sqlite3"


def connect() -> sqlite3.Connection:
    path = index_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(path)
    conn.execute("PRAGMA journal_mode=WAL")
    conn.executescript(
        """
        CREATE TABLE IF NOT EXISTS files (
            path   TEXT PRIMARY KEY,
            name   TEXT NOT NULL,
            ext    TEXT NOT NULL,
            size   INTEGER NOT NULL,
            mtime  REAL NOT NULL,
            indexed_at REAL NOT NULL
        );
        -- A regular (content-carrying) FTS5 table, not `content=''`. The
        -- contentless form cannot return column values or snippets, which is
        -- exactly what a search result needs.
        CREATE VIRTUAL TABLE IF NOT EXISTS files_fts USING fts5(
            path UNINDEXED, name, text
        );
        """
    )
    return conn


def _should_skip_dir(name: str) -> bool:
    return name in SKIP_DIRS or (name.startswith(".") and name not in {".", ".."})


def _read_text(path: Path, size: int) -> str:
    if path.suffix.lower() not in TEXT_EXTENSIONS or size > MAX_INDEXED_BYTES:
        return ""
    try:
        return path.read_text(encoding="utf-8", errors="replace")[:MAX_TEXT_CHARS]
    except OSError:
        return ""


def index_file(conn: sqlite3.Connection, path: Path) -> bool:
    """Index one file. Returns False when it was skipped or refused."""
    try:
        resolved = check_path(path)
    except AccessDenied:
        # The gate's refusals hold here too: an index of a denied path would
        # leak by search what the file gate refuses by path.
        return False

    try:
        stat = resolved.stat()
    except OSError:
        return False
    if not resolved.is_file() or stat.st_size > MAX_INDEXED_BYTES:
        return False

    text = _read_text(resolved, stat.st_size)
    key = str(resolved)
    conn.execute("DELETE FROM files_fts WHERE path = ?", (key,))
    conn.execute(
        "INSERT INTO files_fts (path, name, text) VALUES (?, ?, ?)",
        (key, resolved.name, text),
    )
    conn.execute(
        """
        INSERT INTO files (path, name, ext, size, mtime, indexed_at)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(path) DO UPDATE SET
            name=excluded.name, ext=excluded.ext, size=excluded.size,
            mtime=excluded.mtime, indexed_at=excluded.indexed_at
        """,
        (
            key,
            resolved.name,
            resolved.suffix.lower(),
            stat.st_size,
            stat.st_mtime,
            time.time(),
        ),
    )
    return True


def forget(conn: sqlite3.Connection, path: str | Path) -> None:
    """Drop a file from the index (deleted, or its root was revoked)."""
    key = str(Path(path).expanduser().resolve())
    conn.execute("DELETE FROM files WHERE path = ?", (key,))
    conn.execute("DELETE FROM files_fts WHERE path = ?", (key,))


def reindex(conn: sqlite3.Connection, roots: list[Path] | None = None) -> int:
    """Walk the granted roots. Returns the number of files indexed."""
    count = 0
    for root in roots if roots is not None else load_roots():
        for dirpath, dirnames, filenames in os.walk(root):
            dirnames[:] = [d for d in dirnames if not _should_skip_dir(d)]
            for filename in filenames:
                if index_file(conn, Path(dirpath) / filename):
                    count += 1
    conn.commit()
    return count


def prune(conn: sqlite3.Connection) -> int:
    """Forget indexed files that no longer exist or are no longer permitted.

    Revoking a root must un-index it, not merely stop adding to it.
    """
    removed = 0
    for (path,) in conn.execute("SELECT path FROM files").fetchall():
        keep = Path(path).exists()
        if keep:
            try:
                check_path(path)
            except AccessDenied:
                keep = False
        if not keep:
            forget(conn, path)
            removed += 1
    conn.commit()
    return removed


def search(conn: sqlite3.Connection, query: str, limit: int = 20) -> list[Hit]:
    """Full-text search over indexed names and contents."""
    if not query.strip():
        return []
    rows = conn.execute(
        """
        SELECT f.path, f.name, f.ext, f.size, f.mtime,
               snippet(files_fts, 2, '', '', '…', 12)
        FROM files_fts
        JOIN files f ON f.path = files_fts.path
        WHERE files_fts MATCH ?
        ORDER BY rank
        LIMIT ?
        """,
        (_sanitize(query), limit),
    ).fetchall()
    return [Hit(*row) for row in rows]


def _sanitize(query: str) -> str:
    """FTS5 treats punctuation as syntax; a user's query is not a query language.

    Each word becomes a quoted term with a prefix match, so "ward rota" finds
    "ward_rota.csv" and a stray quote does not raise a syntax error at the user.
    """
    words = [w for w in "".join(c if c.isalnum() else " " for c in query).split() if w]
    return " ".join(f'"{w}"*' for w in words) or '""'
