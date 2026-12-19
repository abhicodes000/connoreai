---
title: Component variants and props
type: guide
tags: [components, variants, props, typescript, cva]
updated: 2026-12-06
description: Load when giving a component sizes, styles or a typed prop interface.
---


# Component variants and props

A variant is a named visual choice: `size`, `tone`, `intent`. Declare the set, do not accept arbitrary classes.

## Rules

- Define variants in one place per component and export the type, so callers get autocomplete and invalid values fail to compile.
- Give every variant a default, so the common call is short.
- Keep variants orthogonal. `size` should not change the colour.
- Accept a `className` for one-off spacing, but never let a caller restyle the component through it. If a caller needs a new look, add a variant.
- Forward the native element props and the ref, so the component works with forms, tooltips and focus management.

## Prop interfaces

- Name props for what they mean, not how they render: `isLoading`, not `showSpinner`.
- Prefer one union prop over several booleans. Three booleans allow eight states, most of which are nonsense.
- Keep required props to the ones with no sensible default.

## Tooling

`class-variance-authority` is the convention in this project's component set, with `cn` for merging. It is a styling helper, not a requirement of the pattern; the same rules apply with plain objects or any other approach.

## Common mistakes

- A `variant="custom"` escape hatch that ends up on half the call sites.
- Variants defined in the component and again in a wrapper, which drift apart.
- Dropping the ref, so the component cannot be focused or measured.

## Related

`components/ui-primitives/README.md` lists what each copied component actually declares. `frontend/components/library-choice.md` covers where components come from.

## Source

Bulletproof React `docs/components-and-styling.md`, MIT, and the component set already in `components/ui-primitives`. Summarised. See `frontend/SOURCES.md`.
