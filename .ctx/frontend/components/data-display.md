---
title: Lists, tables and pagination
type: guide
tags: [lists, tables, pagination, data-display]
updated: 2026-12-06
description: Load when rendering a collection, a table, or a paged result.
---


# Lists, tables and pagination

Most product screens are a collection with actions. Get the mechanics right and the screen is most of the way there.

## Choosing

- A list for items read one at a time, or on narrow screens.
- A table when the user compares values across rows. Tabular data needs a real `table`, so screen readers can announce row and column.
- A grid of cards when the item has an image or needs more than two lines.

## Rules

- Give every row a stable key from the data, never the array index. An index key corrupts state when the list reorders.
- Render all four states: loading, error, empty, loaded. See `frontend/state/async-ui-states.md`.
- Keep row actions reachable by keyboard. A control that appears only on hover is invisible to a keyboard and a touch user.
- Put sort and filter state in the URL so a view can be shared and survives reload.
- Right-align numbers, left-align text, and keep a consistent number format down a column.

## Pagination

- Prefer pages when the user needs position and totals; prefer infinite scroll for browsing. Infinite scroll makes the footer unreachable, so do not use it on a page that has one.
- Keep the page in the URL. A reader who refreshes should not jump to page one.
- Preserve the scroll position and the loaded pages when the user navigates back into the list.
- Prefetch the next page on intent rather than after the click.

## Large lists

Virtualise only when the row count genuinely hurts, and measure first. Virtualisation breaks find-in-page and complicates keyboard navigation, so it is a cost, not a free win.

## Common mistakes

- An empty state that is just a blank area, so the user cannot tell it from a failure.
- A table that becomes a horizontally scrolling wall on a phone instead of collapsing to rows.
- Selection state lost on page change, so a bulk action silently applies to the wrong items.

## Source

This project's conventions, with the state rules from Bulletproof React `docs/state-management.md`, MIT, and the markup requirements from WCAG 2.2. See `frontend/SOURCES.md`.
