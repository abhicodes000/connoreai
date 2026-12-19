---
title: Add auth
type: playbook
tags: [auth]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load when adding sign-in to an app that does not have it.
---

# Add auth

## Use when
Private data is about to exist and there is no session yet.

## Default
One sign-in method the user chose. A session cookie that is http-only. Every private handler checks it.

## Use instead when
The app is already signed in. Do not add a second auth library.

## Never
Never roll a password hash by hand. Never store the session in local storage as the authority.

## Why
A custom hash is where accounts get lost, and a client-held session is where they get stolen.

## Steps
1. Confirm the method with the user: password or a named provider.
2. Create the user row and the session on the server.
3. Check the session in the private layout and in each write.
4. Add a sign-out that clears the session.

## Done when
A signed-out request to a private route returns 401.

## Example
Visiting /projects with no cookie redirects to sign-in. The projects handler also returns 401.

## Common mistakes
Protecting the page and not the action. A second user table beside the first.

## Sources
Connore pack.

License: MIT
