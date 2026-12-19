---
title: Code splitting
type: guide
tags: [performance, code-splitting, lazy, bundle, routes]
updated: 2026-12-06
description: Load when deciding what to lazy-load or why the bundle is large.
---


# Code splitting

Split the production bundle so a visitor downloads the code for the page they opened, not the whole app.

## Where to split

- At the route level first. This is the highest-value boundary and usually the only one needed.
- Around a heavy component that most sessions never open: a chart library, a rich text editor, a map.
- Behind an interaction, such as a dialog whose body is only built when opened.

## Rules

- Do not split everything. Each chunk is a request, and many small chunks are slower than a few right-sized ones.
- Give every lazy boundary a fallback that holds the layout, so the page does not jump when the chunk lands.
- Keep shared dependencies out of the split so two routes do not each ship their own copy.
- Prefetch the next likely chunk on hover or intent rather than on click.

## When to avoid

Do not split a component that is on the first screen. Deferring something the user sees immediately makes the page slower, not faster.

## Verifying

Check the built bundle, not the source. A lazy import that is also imported statically somewhere else collapses back into the main chunk, and nothing in the code shows it.

## Common mistakes

- Splitting the component that renders above the fold.
- Lazy routes with no fallback, so navigation flashes an empty page.
- Assuming the split worked because the `import()` is there.

## Related

`frontend/performance/images-and-vitals.md` for what the user actually measures.

## Source

Bulletproof React `docs/performance.md`, MIT. Summarised. See `frontend/SOURCES.md`.
