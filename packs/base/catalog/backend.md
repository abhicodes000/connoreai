---
title: Backend architecture sources
type: doc
tags: [catalog, architecture]
stack: any
status: reviewed
verified: 2026-12-04
description: Where to study backend shape, then write a short architecture note.
---

# Backend architecture sources

## Use when
You are choosing modules, services, or where a request is handled.

## Default
Write `.ctx/mine/catalog/architecture/<name>.md` with the folder roles and the request path.

## Use instead when
The question is only the database. Use a schema note.

## Never
Never paste a framework tutorial into the pack. Never store a secret from a sample `.env`.

## Why
The agent needs this repo's boundaries, not a second copy of Nest or FastAPI docs.

## Steps
1. Read one public source: Bulletproof React, the T3 stack, Supabase, NestJS, FastAPI, or Hono.
2. Record which folder owns HTTP, data, and jobs.
3. Name the stack you will actually use in this repo.
4. Point at the matching file under `.ctx/library/` if the installed pack already covers it.

## Done when
The note names the stack, three folders, and the source URL.

## Example
`hono-api.md` says "routes in src/routes, db in src/db, jobs stay out of the request."

## Common mistakes
Describing Nest modules for a project that uses route handlers. Copying sample credentials.

## Sources
Bulletproof React, T3, Supabase, NestJS, FastAPI, Hono. Linked only on 2026-12-04. Not vendored.

License: MIT
