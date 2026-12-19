---
title: Dashboard
type: workflow
tags: [dashboard, sessions, mcp]
updated: 2026-12-06
description: What a workspace overview should read, separate from the dashboard reference visual.
---


# Dashboard

Visual layout: `frontend/page-blueprints/app-shell.md` and `design/references/dashboard-overview.md`.

Data, from Context101 tables:

- Projects for the signed-in `owner_id`.
- `agent_sessions` for recent tool, file, prompt count, edit count, and summary.
- `mcp_events` for recent tool and resource calls (`at`, `kind`, `name`, `project`).

Show an empty state when `agent_sessions` is empty, the way the dashboard reference states plainly that no activity has been recorded yet. Do not invent activity.

The warning banner in the reference, announcing that indexing and reviews are paused, has no column in this schema. Leave it out unless a real flag exists. TODO if you need a paused state.
