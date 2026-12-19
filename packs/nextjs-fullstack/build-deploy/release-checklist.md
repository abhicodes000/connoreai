---
title: Release checklist
type: doc
tags: [release, deploy]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load before telling the user a change can ship.
---

# Release checklist

## Use when
The branch is about to go to production.

## Default
Tests pass, secrets are env-only, migrations run from empty, and there is a way back.

## Use instead when
A docs-only change with no runtime effect. Say that and skip the migration check.

## Never
Never deploy because the page looks right locally. Never ship a migration you cannot reverse or follow.

## Why
The missed step is the one that locks users out after the happy path demo.

## Steps
1. Run the test suite and lint.
2. Confirm the migration applies on an empty database.
3. Confirm production secrets are set and are not in the diff.
4. Name the rollback: previous release, or a forward fix.
5. Watch the error log for the first requests after deploy.

## Done when
The user has the deploy step, the rollback, and a clean suite.

## Example
Billing ships only after a replayed webhook is shown not to double-grant.

## Common mistakes
Shipping from a dirty working tree. Discovering a missing env var from the first user.

## Sources
Connore pack.

License: MIT
