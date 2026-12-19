---
title: Search index
type: doc
tags: [search]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load before adding a search box over product data.
---

# Search index

## Use when
Users need to find their own records by text.

## Default
Search the tenant's rows only. If a separate index exists, it updates in the same write path and stores no secrets.

## Use instead when
A list of twenty rows. Filter it in the query you already have.

## Never
Never index another tenant's text into a shared query with no filter. Never index passwords or tokens.

## Why
Search is a second copy of the data, and it leaks the same way a query does.

## Steps
1. Filter by the organization from the session.
2. Return ids, then load the rows with the same filter.
3. Update or remove the index entry when the row changes.
4. Keep the index free of secrets.

## Done when
A query from org A cannot return org B's title.

## Example
The box searches project names for the signed-in org only.

## Common mistakes
A global index with no tenant field. Indexing the whole user row.

## Sources
Connore pack. Original wording. No vendor text copied.

License: MIT
