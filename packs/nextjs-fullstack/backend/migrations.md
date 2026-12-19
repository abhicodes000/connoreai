---
title: Migrations
type: doc
tags: [database, migrations]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load before changing the database shape.
---

# Migrations

## Use when
A table or column must change.

## Default
Add a new migration file. Apply it from an empty database in the check suite. Do not edit a migration that has already shipped.

## Use instead when
A change you can express in the application without a schema change.

## Never
Never edit production by hand and forget the file. Never change a shipped migration to fix a typo.

## Why
The next environment will not match production.

## Steps
1. Add one file with the change.
2. Run it on empty.
3. Run it on a copy of the current shape.
4. Ship the file with the code that needs it.

## Done when
A new database ends on the same shape as production.

## Example
Adding organization_id is a new file, and old rows get a backfill in that file.

## Common mistakes
Editing the first migration after release. A manual ALTER with no file.

## Sources
Connore pack. Original wording. No vendor text copied.

License: MIT
