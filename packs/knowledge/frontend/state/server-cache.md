---
title: Server cache and mutations
type: guide
tags: [server-state, caching, mutations, tanstack-query]
updated: 2026-12-06
description: Load when fetching, caching, mutating or invalidating server data.
---


# Server cache and mutations

Library-specific: this describes TanStack Query. SWR, RTK Query and urql solve the same problem with different names, so do not quote these APIs in a project that uses one of those.

## Queries

- Give every query a key that fully describes what it fetches, including the parameters. Two different results must never share a key.
- Treat the cache as shared state. Any component asking for the same key gets the same data.
- Prefetch with `queryClient.prefetchQuery` when the next page is predictable, such as on hover or after the current step. This removes the fetch wait on navigation.

## Mutations

- A mutation changes server data; it does not own UI state.
- After it succeeds, invalidate the keys whose data is now wrong. Invalidate the narrowest key that covers the change, not the whole cache.
- Decide deliberately whether to invalidate, write the response into the cache, or do both. Writing avoids a refetch but can leave stale related data.

## When to avoid

Do not use a server cache library for values that never come from the server. Theme, a selected tab and an open dialog belong in component or application state.

## Common mistakes

- Copying fetched data into a global store, so there are two sources of truth and one goes stale.
- Keys built from an object whose property order varies, which silently creates two cache entries.
- Invalidating everything after each mutation, which turns one write into a wave of refetches.

## Version note

The raw source names `@tanstack/react-query` and the `prefetchQuery` method but records no version. Confirm the installed major version before relying on any other API name.

## Source

Bulletproof React `docs/state-management.md` and `docs/performance.md`, MIT. Summarised. See `frontend/SOURCES.md`.
