---
title: Authentication sources
type: doc
tags: [catalog, auth]
stack: any
status: reviewed
verified: 2026-12-04
description: Which auth flows to study, and the cases the note must cover.
---

# Authentication sources

## Use when
You are adding login, OAuth, sessions, roles, or a password reset.

## Default
Write one flow in `.ctx/mine/catalog/auth/<flow>.md`. Name the library and the session cookie.

## Use instead when
The pack already has an auth note. Extend the flow there only if you own that file. Otherwise write the mine note.

## Never
Never store a client secret, a hash, or a real reset token in the note.

## Why
Auth bugs come from a missing branch: no session, wrong role, expired link.

## Steps
1. Read Auth.js, Clerk, Supabase Auth, or Better Auth for the flow you will ship.
2. Check the matching OWASP ASVS chapter for the requirement, and cite the section id.
3. Cover email login, OAuth, reset, and verification only for the flows you ship.
4. Write who can open the route: signed out, member, or admin.

## Done when
The note lists the cookie name, the 401 case, and the 403 case.

## Example
`session.md` says "missing cookie returns 401; member opening admin returns 403."

## Common mistakes
Copying a Clerk dashboard screenshot into the pack. Treating the client role claim as proof.

## Sources
Auth.js, Clerk, Supabase Auth, Better Auth, OWASP ASVS. Linked only on 2026-12-04. Not vendored.

License: MIT
