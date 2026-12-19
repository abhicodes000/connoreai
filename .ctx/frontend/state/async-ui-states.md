---
title: Loading, error and empty states
type: rule
tags: [state, loading, errors, empty, ux]
updated: 2026-12-06
description: Load when rendering anything that depends on a request.
---


# Loading, error and empty states

Every screen that reads server data has four states, not one. Build all four or the screen is unfinished.

1. **Loading** the request is in flight.
2. **Error** the request failed.
3. **Empty** the request succeeded and returned nothing.
4. **Loaded** there is data to show.

## Always

1. Render the empty state as a deliberate design, with a sentence and usually one action. It is a normal result, not a bug.
2. Distinguish first load from a background refetch. A spinner over existing data loses the user's place.
3. Give the error state a retry, and say what failed in plain language.
4. Reserve the layout space the loaded state will need, so content does not jump when it arrives.

## Never

1. Never show an empty table with no explanation and call it done.
2. Never treat an error as empty. "No results" when the request failed is a lie the user cannot act on.
3. Never block a whole page on one slow panel when the rest of the data has arrived.

## Skeletons

Use a skeleton when you know the shape of what is coming. Use a spinner when you do not. A skeleton that does not match the final layout is worse than a spinner.

## Common mistakes

- Checking only `isLoading`, so the error path renders the loaded branch with undefined data.
- An empty state that appears for a frame before data arrives, because loading was not checked first.

## Source

Bulletproof React `docs/state-management.md` and `docs/error-handling.md`, MIT, plus the rules in `design/rules.md`. Summarised. See `frontend/SOURCES.md`.
