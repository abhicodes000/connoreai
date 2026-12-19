---
title: Caching
type: doc
tags: [cache]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load before caching a response or a query.
---

# Caching

## Use when
The same read is slow and the data can be a few seconds old.

## Default
Cache a read that is scoped to the tenant, and name the key so a write can drop it.

## Use instead when
The data just changed and the next read must show it. Do not cache that path yet.

## Never
Never cache a response that includes another user's data under a shared key. Never cache a secret.

## Why
A shared key is a leak with a timeout.

## Steps
1. Include the organization id in the key.
2. Set a short lifetime.
3. Drop the key when the row is written.
4. Do not cache an error.

## Done when
A write is visible on the next read, and org A cannot hit org B's key.

## Example
The project list key includes the org id and is dropped on create.

## Common mistakes
A key of only the url. Caching the signed-in user document in a public cache.

## Sources
Connore pack. Original wording. No vendor text copied.

License: MIT
