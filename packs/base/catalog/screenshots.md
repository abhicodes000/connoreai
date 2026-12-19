---
title: UI screenshots
type: doc
tags: [catalog, design, screenshots]
stack: any
status: reviewed
verified: 2026-12-04
description: Where to capture UI references without copying paid galleries.
---

# UI screenshots

## Use when
You need a layout, dashboard, auth flow, pricing block, or type style.

## Default
Save one section per file in `.ctx/inbox/`, write the twin, then move both to `.ctx/mine/catalog/screenshots/`.

## Use instead when
You need a full page. Use `.ctx/mine/catalog/pages/` and still write the twin.

## Never
Never put a Mobbin, Dribbble, Awwwards, SaaSFrame, or Land-book image in `library/` or in a pack.

## Why
Those sites show real product UI. Their terms do not allow you to redistribute the images.

## Steps
1. Capture the section, the mobile frame, and the hover state only if you can see it.
2. In the twin, record the page URL, the section name, and the hex, type, spacing, and radius you can read.
3. Write "unknown" for anything you cannot see. Do not invent a token.
4. Run `connore index`.

## Done when
`connore search` finds the section, and the twin names the source URL.

## Example
`settings-billing.md` says "source: https://mobbin.com, file stays in mine/, not in the pack."

## Common mistakes
A PNG with no twin. A gallery image committed under `packs/`.

## Sources
Mobbin, Dribbble, Awwwards, SaaSFrame, Land-book. Linked only on 2026-12-04. Not vendored.

License: MIT
