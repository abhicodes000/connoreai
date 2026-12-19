---
title: Session and engine auth
type: authentication
tags: [auth, session, scrypt]
updated: 2026-11-19
description: Cookie session for the app, and a separate bearer token for the local engine.
---


# Session and engine auth

Source: `src/lib/accounts.ts` and `src/engine/auth.ts`.

## App session

- Email is trimmed and lowercased. It must match a simple `local@domain` pattern and be at most 160 characters. Name is required, trimmed, max 80. Password minimum is 8 characters.
- Password hash is scrypt, 32 bytes, with a random 16-byte salt, both stored as base64url. Compare with `timingSafeEqual`.
- Session token is `randomBytes(32)` base64url. Lifetime is 30 days. Cookie name `context101_session`. Flags: httpOnly, sameSite lax, path `/`, secure when `NODE_ENV` is production.
- One active session per user. Starting a session drops that user's older rows. Logout deletes the row for that token.
- The JSON user is `{ id, email, name }`. Never send the hash or the salt.

## Engine

Separate from the cookie. `Authorization: Bearer <token>` or header `X-Context101-Token` must equal `config.apiToken`. Mutations also require an allowlisted `Origin` when Origin is present.
