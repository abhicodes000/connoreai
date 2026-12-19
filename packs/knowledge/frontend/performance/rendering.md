---
title: Render performance
type: rule
tags: [performance, rendering, state, react, context]
updated: 2026-12-06
description: Load when a view re-renders too often or feels slow to type in.
---


# Render performance

Most render problems are state placement problems. Fix where state lives before reaching for memo.

## Always

1. Keep state as close as possible to where it is read. A value held three levels above its only consumer re-renders everything between.
2. Split a large store into several stores by usage. One object that everything subscribes to re-renders the tree on any change.
3. Pass isolated subtrees as `children`, so a parent's state change cannot re-render them.
4. Use the lazy initialiser form when the initial value is expensive: `useState(() => expensive())` runs once, while `useState(expensive())` runs on every render.
5. Measure before and after. A profiler run is the evidence; a hunch is not.

## Context

Context suits low-frequency data: theme, locale, the signed-in user. Every consumer re-renders when the value changes, so it is a poor fit for values that change on each keystroke or frame. For those, use a store with selectors, or `use-context-selector`.

Before adding context at all, consider lifting state up or recomposing the components. Context is often used to avoid prop drilling when composition would solve it.

## Styling

Runtime styling libraries generate styles during render. On a view that updates frequently, moving to a build-time approach such as Tailwind, CSS modules or vanilla-extract removes that work from the render path.

## Common mistakes

- Wrapping components in memo while the offending state stays at the top of the tree.
- A context value rebuilt inline on each render, so every consumer updates regardless of memo.
- Tracking many items in one state object when atomic updates were needed.

## Source

Bulletproof React `docs/performance.md`, MIT. Summarised. See `frontend/SOURCES.md`.
