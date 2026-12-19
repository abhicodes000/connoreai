---
title: Rate limiting
type: doc
tags: [abuse, limits]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load before a public or expensive route.
---

# Rate limiting

## Use when
A route can be called in a loop: sign-in, a model call, or a password reset.

## Default
Limit by the caller and the route. Return 429 when the limit is hit. Keep the limit out of the success path's logic.

## Use instead when
An internal job you control. Limit the worker's concurrency instead.

## Never
Never limit only in the UI. Never use the limit as a substitute for authorization.

## Why
A missing limit is how a key or a mailbox gets burned.

## Steps
1. Name the route and the budget with the user.
2. Count by user id when signed in, otherwise by address.
3. Return 429 with a short retry hint.
4. Do not log the credential that was attempted.

## Done when
The extra call after the budget returns 429, and a normal user is unaffected.

## Example
Sign-in allows a small burst, then 429.

## Common mistakes
A global limit that locks the whole product. Limiting only the button.

## Sources
Connore pack. Original wording. No vendor text copied.

License: MIT
