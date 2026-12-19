---
name: connore-handoff
description: Use at the end of a session, or when the user asks to resume, hand off, or record where the work stopped.
allowed-tools: [Read, Bash]
---

# Handoff

Write the stop point before the session ends.

1. Run `connore handoff` with one sentence on what is unfinished.
2. That writes `.ctx/mine/handoff.md` with the next plan task, the last journal lines, and the note.
3. On the next session, read that file before writing code.

Decisions and failures made during the session belong in `connore log`, not only in the handoff note. The handoff points at them; it does not replace them.
