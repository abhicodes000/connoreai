---
title: Auth and roles
type: doc
tags: [auth, roles]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load before a private route, a session, or a role check.
---

# Auth and roles

## Use when
A page or handler should only work for some people.

## Default
The server checks the session on every private request. The role is read from the database, not from a hidden form field.

## Use instead when
A fully public page. Do not add a session check that always passes.

## Never
Never hide a button and call that authorization. Never trust a role string the client sent.

## Why
The UI check is skipped by anyone who calls the handler directly.

## Steps
1. Reject a missing session with 401.
2. Load the membership for this user and this organization.
3. Reject the wrong role with 403.
4. Apply the same check to the write, not only the page.

## Done when
A signed-out request and a wrong-role request both fail on the server.

## Example
A member can read the project. Only an owner can delete it, and the delete handler checks the role again.

## Common mistakes
Checking the role in the component and not in the action. Storing the role in local storage as the source of truth.

## Sources
Connore pack.

License: MIT
