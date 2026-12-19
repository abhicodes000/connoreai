---
title: State and data fetching
type: doc
tags: [state, data]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load before storing data or calling the server from the UI.
---

# State and data fetching

## Use when
A screen needs data, or someone is about to add a global store.

## Default
Server data stays in the request or a server cache. UI state stays in the component that draws it. Fetch on the server when the page can render there.

## Use instead when
A value that changes on every keystroke and never hits the server. Keep it in component state.

## Never
Never copy a server response into a global store and then keep editing the copy. Never fetch in an effect when the server component could have loaded it.

## Why
Two copies drift. The user sees stale data and the agent adds another fetch to compensate.

## Steps
1. Name the data: server record, UI state, or form draft.
2. Load server records in the server component or a route loader.
3. Pass the result down. Let the client component hold only what it edits.
4. After a mutation, invalidate the one query that changed.

## Done when
Reloading the page shows the same record the mutation wrote.

## Example
A settings page reads the row on the server and passes it into a form. The form does not refetch on mount.

## Common mistakes
useEffect plus setState as the data layer. A store that holds the whole API response.

## Sources
Connore pack. No library API was copied.

License: MIT
