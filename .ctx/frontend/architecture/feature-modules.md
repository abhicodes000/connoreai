---
title: Feature modules
type: guide
tags: [architecture, features, modules, react]
updated: 2026-12-06
description: Load when adding a feature or deciding what belongs inside one.
---


# Feature modules

A feature is a vertical slice of the product, such as auth, billing or discussions. It owns its own code.

A feature folder may contain:

- `api/` request declarations and the hooks that consume them
- `components/` components used only by this feature
- `hooks/` hooks scoped to this feature
- `stores/` state for this feature
- `types/` types used inside this feature
- `utils/` helpers for this feature
- `assets/` static files for this feature

Include only the folders the feature actually needs.

## When

Use for anything a user would name as a capability. Do not create a feature for a single shared button.

## Rules

- Do not import from one feature into another. Compose features at the application layer instead.
- A feature that needs another feature's data should receive it as props or read it from a shared store.
- Export what the app needs from explicit file paths. Barrel files that re-export a whole feature break tree shaking in Vite and are not recommended.
- When two features keep needing the same code, move that code to the shared layer rather than importing sideways.

## Common mistakes

- Treating `features/` as a second `components/` folder.
- One giant feature that covers half the product.
- Cross-feature imports that quietly couple two slices, so neither can be deleted.

## Related

`frontend/architecture/import-boundaries.md` has the lint rules that enforce this.

## Source

Bulletproof React `docs/project-structure.md`, MIT. Summarised. See `frontend/SOURCES.md`.
