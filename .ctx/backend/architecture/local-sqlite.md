---
title: Local SQLite architecture
type: architecture
tags: [sqlite, next, engine]
updated: 2026-11-19
description: How Context101 splits the Next app and the local engine.
---


# Local SQLite architecture

From Context101. Two processes share one SQLite file.

- The Next.js app serves pages and `src/app/api/*`.
- A local engine (`src/engine`) serves the same data to agents. It checks an API token and an origin allowlist (`src/engine/auth.ts`).
- App routes call the engine first. If the engine is down they answer from SQLite themselves. `GET /api/projects` does this, and returns 503 only when both fail.

SQLite uses `node:sqlite` `DatabaseSync`, `journal_mode = WAL`, and `foreign_keys = ON`. One connection is cached on `globalThis`. The file path comes from `sqlitePath()`.

Do not add a hosted database in this pattern. The product is local-first.
