---
title: Responsive layout
type: guide
tags: [layout, responsive, grid, container, breakpoints]
updated: 2026-12-06
description: Load when building a page layout, grid or container.
---


# Responsive layout

Let the browser do the layout. Reach for a breakpoint only when the content genuinely needs a different arrangement, not to patch a number.

## Rules

- Build mobile first. Start with the single-column case and add rules upward.
- Prefer intrinsic sizing to fixed widths: a wrapping flex row, `minmax` grid tracks, `clamp` for type. These adapt without a media query.
- Define containers once as a reusable width, so pages do not each pick their own.
- Use breakpoints at the point where the layout breaks, not at device names. Phones and windows are arbitrary widths.
- Keep the reading measure bounded. Full-width body text at 1600px is unreadable regardless of the grid.
- Content must reflow at 320 CSS pixels wide, which is a 1280px viewport at 400% zoom, without a horizontal scrollbar.

## Grids

- A card grid is `repeat(auto-fit, minmax(<min>, 1fr))` before it is a set of breakpoints.
- Keep gaps on a spacing scale. Do not hand-tune each section.
- Do not nest grids to achieve alignment that one grid with named lines would give.

## Avoid

- Magic numbers chosen because they looked right on one screen.
- A breakpoint per component, which makes the page impossible to reason about.
- Layout that depends on an element's measured height in JavaScript.

## Measurement note

Spacing and container widths for this project's reference screens are not measured. Treat them as TODO in `design/tokens.md` rather than inventing pixel values.

## Source

The argument for algorithmic layout is general and widely held; the raw set contained only a sales page for a paid book on the topic, so nothing from that book is reproduced here. The 320 pixel figure is WCAG 2.2 Reflow. See `frontend/SOURCES.md`.
