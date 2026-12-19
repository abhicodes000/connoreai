---
title: Import boundaries
type: rule
tags: [architecture, imports, eslint, boundaries]
updated: 2026-12-06
description: Load when wiring imports between app, features and shared code.
---


# Import boundaries

Code flows one way: shared → features → app.

- Shared code (`components`, `hooks`, `lib`, `types`, `utils`) may be imported by anything.
- A feature may import shared code.
- `app/` may import features and shared code.
- Nothing imports from `app/`. Features do not import each other.

## Always

1. Import files directly by path.
2. Keep the direction one-way, so deleting a feature cannot break another feature.
3. Enforce the boundary with a lint rule rather than a convention in a README.

## Never

1. Never import from `app/` inside a feature.
2. Never import feature A from feature B.
3. Never add a barrel file that re-exports a whole feature.

## Enforcing it

ESLint `import/no-restricted-paths` takes a list of zones. Give each feature a zone whose `target` is that feature and whose `from` is the features directory, with the feature itself in `except`. Add one zone with `target: './src/features'` and `from: './src/app'` for the one-way rule, and one whose `target` is the shared folders and whose `from` is features plus app.

Verify by running the linter, not by reading the config.

## Common mistakes

- Adding the zones but leaving the feature out of its own `except` list, which blocks every internal import.
- Enforcing the rule only in CI, so local work drifts for a week before it fails.

## Source

Bulletproof React `docs/project-structure.md`, MIT. Rule names are from ESLint's `import` plugin. Summarised. See `frontend/SOURCES.md`.
