---
title: API layer
type: guide
tags: [api, data-fetching, types, architecture]
updated: 2026-12-06
description: Load before writing a fetch call or adding a request to a feature.
---


# API layer

One configured client, and request declarations that are defined once and exported.

## The client

Create a single pre-configured instance and reuse it everywhere: base URL, credentials, default headers, and one place to handle auth and errors. The native `fetch`, axios, `graphql-request` or Apollo all work. Put it in `lib/api-client`.

## A request declaration

Each request is declared next to the feature that owns it, in `features/<name>/api/`, and has three parts:

1. Types and a validation schema for the request and the response.
2. A fetcher function that calls one endpoint through the shared client.
3. A hook that wraps the fetcher with the data-fetching library, so caching lives in one place.

Infer response types from the schema and pass them down, so a shape change surfaces at compile time rather than in the UI.

## When

Use for every endpoint the app calls, including one-off requests. The cost of declaring it is one file.

## Never

1. Never build a request inline inside a component.
2. Never create a second client instance with its own headers.
3. Never return `any` from a fetcher. The types stop being load-bearing.

## Common mistakes

- Declaring the fetcher but calling it directly, so each caller invents its own caching.
- Putting every request in a shared `api/` folder when only one feature uses it. Share only what is shared.

## Related

`frontend/state/server-cache.md` for keys, invalidation and mutations. `backend/api/conventions.md` for the response shape this project returns.

## Source

Bulletproof React `docs/api-layer.md`, MIT. Summarised. See `frontend/SOURCES.md`.
