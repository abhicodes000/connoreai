---
title: Authentication workflow
type: workflow
tags: [auth, login, signup]
updated: 2026-11-19
description: Signup, login, and logout as the Context101 routes implement them.
---


# Authentication

1. `POST /api/auth/signup` with `{ name, email, password }`. On success, set `context101_session` and return `{ user }`.
2. `POST /api/auth/login` with `{ email, password }`. Same cookie and `{ user }`. Failure is 400 and a single error string. Do not say which field was wrong.
3. `GET /api/auth/session` reads the cookie and returns the public user or an empty session.
4. `POST /api/auth/logout` clears the cookie and deletes the session row.
5. Agents calling the engine do not use this cookie. They send the engine bearer token. See `backend/authentication/session-and-engine.md`.

Passwords stay in the hash columns. Logs and API responses do not include them.
