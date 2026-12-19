---
title: Component composition
type: rule
tags: [components, composition, props, children]
updated: 2026-12-06
description: Load before building a component or adding another prop to one.
---


# Component composition

Prefer composition over configuration. A component with twelve boolean props should have been three components.

## Primitives and composites

- A primitive renders one thing and owns no data: button, input, card surface.
- A composite arranges primitives and may own layout: a form row, a toolbar, a page section.
- Only feature components know about requests and domain types. Primitives never do.

## Children

Pass content as `children` instead of as props whenever the parent does not need to inspect it. JSX passed as `children` is created by the parent of the stateful component, so it is not re-rendered when that component's state changes. This is the cheapest render optimisation available and it needs no memo.

Use the same idea for slots: `header`, `footer` and `actions` as nodes rather than as strings plus flags.

## Rules

- Keep the data-fetching component separate from the presentational one. The presentational component takes props and can be rendered in isolation.
- A prop that only switches which element is rendered usually means two components.
- Do not reach into a child's internals from the parent. Give the child what it needs.
- Keep props serialisable where possible, so a component can move across the server boundary.

## Common mistakes

- Passing a render flag down three levels instead of passing the node.
- A component that takes both the data and the request hook, so it cannot be reused.
- Wrapping everything in memo instead of fixing where the state lives.

## Related

`frontend/performance/rendering.md`, `frontend/components/variants.md`.

## Source

Bulletproof React `docs/components-and-styling.md` and `docs/performance.md`, MIT. Summarised. See `frontend/SOURCES.md`.
