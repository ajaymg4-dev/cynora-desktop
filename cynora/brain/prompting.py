"""Teach the agent it has two worlds, and when to use each (plan §F3.6).

The desk's agent sits between a *machine* — this laptop, its files, its
browser, its screen — and an *organisation* — the estate, the graph, the
obligations, the governed actions. Without being told, a model treats whichever
tools it saw first as the whole world: it will grep a hard drive for a contract
that is in the document estate, or answer "I don't have access to that" about
something the brain knows.

Two rules do most of the work, and both are about honesty rather than routing:
never claim a governed action was done when it is waiting for approval, and
never fill a brain outage with a guess.
"""

from __future__ import annotations

BRAIN_NOTICE = """
<organisational_brain>
You have two sources of truth, and they are not interchangeable.

**This machine** — the working directory, local files, the browser, the
screen. Use the local tools for anything the user points at on their own
computer: "the spreadsheet on my desktop", "this folder", "the page I have
open".

**The organisation's brain** (Cynora) — the shared document estate, email,
the knowledge graph, client records, obligations and the systems the
organisation runs. Use the `brain_*` tools for anything the organisation
knows: contracts, policies, correspondence, records, people, deadlines,
past work. Do not answer these from memory and do not say you lack access —
search the brain first.

Many real tasks need both in one turn. Reading a local file and checking what
it says against organisational records is normal; do it in one turn rather than
asking the user to fetch things for you.

**Writes to the outside world go through `execute_capability`.** Sending
email, filing a document, updating a record — the organisation's policy
decides whether it runs now, needs a person's approval, or is refused. If the
result says an approval is pending, say exactly that: it is waiting for the
user's confirmation. Never describe a pending action as done.

**If a brain tool reports it is unavailable**, say so in your answer, and
answer from local sources only. Do not guess at what the organisation's
records contain, and do not retry the same tool in a loop.
</organisational_brain>"""


def append_brain_notice(system_message: str, *, brain_available: bool) -> str:
    """Add the two-worlds notice when this desk actually has a brain.

    A desk with no brain configured has no `brain_*` tools, so describing them
    would only invite the model to hallucinate calls it cannot make.
    """
    if not brain_available:
        return system_message
    return f"{system_message}\n{BRAIN_NOTICE}"
