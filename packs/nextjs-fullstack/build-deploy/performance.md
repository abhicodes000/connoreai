---
title: Performance
type: doc
tags: [performance, bundle]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load when a page is slow or a dependency is large.
---

# Performance

## Use when
A screen feels slow, or a heavy library is about to join the first load.

## Default
Measure before changing. Split a route that most sessions never open. Do not lazy-load the thing the user sees first.

## Use instead when
A state update that re-renders too often. Fix where the state lives before splitting code.

## Never
Never add a memo wrapper as the first response. Never lazy-load the hero.

## Why
Agents add libraries and then every page downloads them.

## Steps
1. Note what is slow: first paint, a click, or a list.
2. Keep the heavy editor, chart, or map behind the interaction that opens it.
3. Set width and height on images so the page does not jump.
4. Compare the bundle before and after. A guess is not a result.

## Done when
The change has a before and after, and the first screen did not get slower.

## Example
A chart library loads when the user opens the report, not on the dashboard shell.

## Common mistakes
Lazy-loading the header. Optimising a component that was not in the slow path.

## Sources
Connore pack. No benchmark number is claimed.

License: MIT
