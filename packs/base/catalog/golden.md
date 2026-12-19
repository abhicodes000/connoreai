---
title: Golden projects
type: doc
tags: [catalog, golden]
stack: any
status: reviewed
verified: 2026-12-04
description: What to extract from a reference app without cloning it into .ctx.
---

# Golden projects

## Use when
You need to see how a full app splits folders, auth, data, and tests.

## Default
Write one pattern note in `.ctx/mine/catalog/golden/<project>-<topic>.md`. One topic per file.

## Use instead when
You only need a single page. Use a blueprint note.

## Never
Never clone the reference repo into `.ctx/` or into `packs/`.

## Why
A clone buries the pattern. A short note is what search can return.

## Steps
1. Pick one project: Bulletproof React, the Vercel Next.js SaaS starter, Create T3 App, Supabase, Cal.com, or Formbricks.
2. Extract one of: folders, components, errors, API calls, auth, queries, tests, or deploy.
3. Describe the pattern in your own words and quote no more than the path names.
4. Put the repo URL and its license on the Sources line of your note.

## Done when
The note names the repo, the license, and one concrete path pattern.

## Example
`t3-queries.md` says "queries live next to the router; repo license on the next line."

## Common mistakes
Copying Cal.com's app directory in. Covering auth and billing in the same note.

## Sources
Bulletproof React, Vercel Next.js SaaS Starter, Create T3 App, Supabase, Cal.com, Formbricks. Linked only on 2026-12-04. Not cloned.

License: MIT
