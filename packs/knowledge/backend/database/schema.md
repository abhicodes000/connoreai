---
title: SQLite schema
type: database
tags: [sqlite, schema]
updated: 2026-11-19
description: Tables created in Context101 src/lib/db.ts.
---


# Schema

Source: `src/lib/db.ts`. Child tables use `project_id` with `ON DELETE CASCADE` and a `position` column.

- `meta` (key, value), `accounts` (id, email unique, name, password_hash, password_salt, created_at), `sessions` (token, user_id, expires_at).
- `projects`: id, owner_id, name, emoji, created_at, updated_at, workspace_path, use_case, goal, audience, tone, vibe, primary_color, font, toolkit_json, custom_toolkit, token, published_at, starter_applied. Later columns: sources_json, read_sessions, plan.
- Children: `knowledge_items`, `rules` (text, kind), `skills`, `components`, `reference_images` (data_url, note), `memory_items` (kind, text, created_at).
- Catalogs: `library_catalog`, `component_catalog`, `skill_catalog`.
- Activity: `agent_sessions` (tool, file, prompts, edits, summary), `mcp_events` (at, kind, name, project).
- Also: `help_messages`, `mirrors`, `removed_projects`.

Indexes: `projects(token)`, `projects(owner_id)`, `help_messages(user_id, created_at)`.
