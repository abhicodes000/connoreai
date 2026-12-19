---
title: State categories
type: rule
tags: [state, react, architecture, server-state]
updated: 2026-12-06
description: Load before adding state, to pick the right kind and the right place.
---


# State categories

Four kinds of state. Keep them separate. Most state bugs come from storing one kind in another kind's container.

## Component state

Lives in one component and its children. Start here for every piece of state.

- `useState` for independent values.
- `useReducer` when one action has to update several values together.

Lift it only when another part of the tree needs it.

## Application state

Global UI concerns: theme, open modal, notification queue. Keep it as close to its consumers as possible.

Options: React context with hooks, Zustand, Jotai, Redux Toolkit, MobX, XState. Context suits low-frequency data such as theme or user. For frequently changing values, use a store with selectors.

## Server cache state

Data fetched from an API and kept on the client for reuse. This is a cache, not application state. Use a library built for it: TanStack Query, SWR, RTK Query, Apollo or urql.

## Form state

Field values, dirty and touched flags, validation errors, submission status. Use a form library rather than a global store. See `frontend/forms/form-architecture.md`.

## Always

1. Keep server state out of the global store.
2. Keep transient UI state out of the server cache.
3. Default to local state and promote only on evidence.

## Never

1. Never put every value in one global store, which re-renders half the tree on each change.
2. Never globalise state at the start "in case" it is needed.

## Source

Bulletproof React `docs/state-management.md`, MIT. Summarised. See `frontend/SOURCES.md`.
