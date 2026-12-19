---
title: Responsive layout
type: doc
tags: [layout, responsive]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load when a layout should work on a narrow window.
---

# Responsive layout

## Use when
A page is wider than a phone, or a grid is about to get a media query.

## Default
Start from the narrow case. Add a breakpoint only where the content actually breaks. Prefer wrapping tracks to a device name.

## Use instead when
A print stylesheet. Handle that as its own pass.

## Never
Never design only at desktop width and then shrink the font until it fits.

## Why
The first real phone session is when overflow appears, and the agent patches it with overflow hidden.

## Steps
1. Check the page at about 320px wide.
2. Let cards wrap instead of shrinking below a readable size.
3. Keep tap targets large enough to hit.
4. Do not hide the only copy of an action on small screens.

## Done when
No horizontal scroll at a narrow width, and the primary action is still on screen.

## Example
A three-card row becomes one column. The buy button stays under the price.

## Common mistakes
A hamburger that removes the only way to sign out. A fixed pixel sidebar.

## Sources
Connore pack. The 320px check matches the WCAG reflow idea, not a copied test.

License: MIT
