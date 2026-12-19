---
name: connore-backend
description: Use when working in a project that has a .ctx folder, or when asked what connore runs locally. Covers the content library, the folder layout, the commands and the tool connectors. There is no server.
allowed-tools: [Read, Bash]
---

# Connore backend

Everything runs on the user's machine. Do not look for an API.

## Four parts

1. Content is the markdown under `.ctx/library/` and `.ctx/mine/`.
2. Structure is `INDEX.md`, `routes.md`, `PROCESS.md`, `mine/`, `inbox/`, `vault/`.
3. Engine is the `connore` command.
4. Connectors are the pointer files and the SessionStart hook.

## Order

1. Read `.ctx/routes.md` and open only the task that matches the work. Leave the Skip areas closed.
2. Read `.ctx/INDEX.md` and open the rows that task names.
3. Prefer `.ctx/mine/` over `.ctx/library/` when both cover the same decision.
4. Never open `.ctx/vault/`. It is raw and unindexed.

## Commands

- `connore search "query" --related` finds entries and the ones they link to.
- `connore routes` rebuilds the task table after the library changes.
- `connore handoff "note"` writes where the session stopped.
- `connore doctor`, `connore lint` and `connore graph` check the setup.

`connore` must be on the PATH. The hook runs `connore hook`.
