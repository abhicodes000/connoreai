---
title: Client store
type: guide
tags: [state, store, selectors, client-state]
updated: 2026-12-06
description: Load when a dedicated client store holds application state.
---


# Client store

Library-specific. Only load this if Zustand is already a dependency. The rules in `frontend/state/state-categories.md` decide whether global state is the right answer at all.

## API surface

- `create` makes a store bound to React through a hook.
- `createStore` makes a standalone store with no React dependency, for logic that must run outside components.
- `useStore` reads from a standalone store inside a component.
- `createWithEqualityFn` and `useStoreWithEqualityFn` take a custom equality function.
- `shallow` compares objects and arrays one level deep.
- `useShallow` wraps a selector so a derived object keeps a stable reference.

## Rules

- Select the narrowest slice a component needs. Subscribing to the whole store re-renders on every change.
- When a selector returns a new object or array, wrap it in `useShallow`, or the new reference re-renders on every update.
- Keep server data out of the store. See `frontend/state/server-cache.md`.
- Split unrelated concerns into separate stores instead of nesting them in one.

## Middleware

- `persist` saves and rehydrates state through `localStorage` or a custom storage engine. Never persist tokens or anything from a vault.
- `devtools` connects a store to Redux DevTools. Keep it out of production builds.

## Common mistakes

- Returning an inline object from a selector with no shallow comparison, which causes a render loop in effect-heavy trees.
- Persisting the entire store, including transient flags, so a refresh restores an open modal.

## Version note

The source is a reference index with no version recorded. Check the installed major version before relying on these names.

## Source

Zustand reference index. Links were not fetched. See `frontend/SOURCES.md`.
