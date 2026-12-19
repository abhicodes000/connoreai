---
title: API conventions
type: api
tags: [http, json, errors]
updated: 2026-11-19
description: Request and error shape used by the Context101 route handlers.
---


# API conventions

From the route handlers in `src/app/api`.

- JSON in, JSON out. A bad body is `400` with `{ "error": "Expected JSON." }`.
- Validation errors are `400` with `{ "error": "<sentence>" }`. Login failure uses the same shape (`"That email and password do not match."`).
- Read handlers send `Cache-Control: no-store`.
- Call `await connection()` from `next/server` before reading cookies or the database in a route.
- List responses wrap the array: `{ "projects": [...] }`.
- The engine uses Bearer or `X-Context101-Token`. A missing token is `401`. A disallowed Origin is `403`. Browser CORS echoes the origin only when it is on the allowlist.

Do not return stack traces in `error`.
