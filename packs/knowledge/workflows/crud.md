---
title: Project CRUD
type: workflow
tags: [crud, projects, sqlite]
updated: 2026-11-19
description: Create and list projects using the SQLite shape in this pack.
---


# Project CRUD

A project is one `projects` row plus ordered child rows.

1. Create: insert `projects` with a new id, `owner_id` from the session, `created_at` and `updated_at` as unix ms, and the brief fields (`goal`, `audience`, `tone`, `vibe`, `primary_color`, `font`). Empty text is `""`, not null, except `workspace_path` and `token`.
2. Add knowledge, rules, skills, or components as child rows with `position` starting at 0. `reference_images.data_url` holds the image. Keep a `note` on each image.
3. Update: change the row and set `updated_at`. Do not rewrite child ids unless the item was replaced.
4. Delete: delete the project row. Cascade removes children. Record the id in `removed_projects` if a mirror must not recreate it.
5. List: `GET /api/projects` returns `{ projects }` and `Cache-Control: no-store`.

Rules in the `rules` table use `kind` for always vs never. Do not store both in one undifferentiated blob.
