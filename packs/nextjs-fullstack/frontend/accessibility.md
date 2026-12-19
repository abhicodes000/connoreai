---
title: Accessibility
type: doc
tags: [a11y, keyboard]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load when adding a control, a dialog, or text on a colored background.
---

# Accessibility

## Use when
Anything the user can click, or text that must be read.

## Default
Use the real element: button, link, label. Keep focus visible. Meet contrast for the colors the owner chose.

## Use instead when
A purely decorative image. Give it an empty alt and move on.

## Never
Never remove the focus outline without a replacement. Never convey state by color alone.

## Why
A mouse-only control ships, and the keyboard user cannot finish the task.

## Steps
1. Pair each input with a label.
2. Tab through the new screen with the pointer unused.
3. Put the dialog focus inside the dialog and return it on close.
4. Check the text color against its background before calling the screen done.

## Done when
Every new control is reachable by keyboard and has a visible focus.

## Example
An icon button has an accessible name. The error text is tied to the field.

## Common mistakes
A clickable div. A placeholder standing in for a label. A dialog that traps focus and never releases it.

## Sources
Connore pack. Thresholds live in the product accessibility notes, not restated here as new measurements.

License: MIT
