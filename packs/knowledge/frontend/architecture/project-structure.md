---
title: Project structure
type: guide
tags: [architecture, structure, folders, react]
updated: 2026-12-06
description: Load before creating folders or deciding where a new file belongs.
---


# Project structure

Framework-independent. The same shape works for React, Next.js and React Native.

Keep most code under `src/`, split by role:

- `app/` routes, root component, providers, router config
- `components/` shared components used by more than one feature
- `features/` one folder per feature, where most code lives
- `hooks/` `lib/` `utils/` `types/` shared and reusable, with no feature knowledge
- `config/` env vars and global config
- `stores/` global state
- `testing/` test utilities and mocks
- `assets/` static files

## When

Use at the start of a project, and whenever a file has no obvious home.

## Rules

- Put new code in a feature folder first. Promote it to `components/` or `hooks/` only once a second feature needs it.
- Add a folder when it has a second file, not before.
- Keep a dedicated top-level `api/` folder only when many features share the same requests. Otherwise requests live in the feature.
- The layout survives a framework change because only `app/` is framework-shaped.

## Common mistakes

- A flat `components/` folder holding eighty unrelated files. That is the failure this layout prevents.
- Creating all nine folders in an empty repo, so the structure says nothing about the code.
- Mixing feature code into the shared folders, which makes the shared layer depend on features.

## Related

`frontend/architecture/feature-modules.md`, `frontend/architecture/import-boundaries.md`.

## Source

Bulletproof React `docs/project-structure.md`, MIT. Summarised in our own words. See `frontend/SOURCES.md`.
