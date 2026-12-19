---
title: Semantics and keyboard
type: rule
tags: [accessibility, semantics, keyboard, aria, forms]
updated: 2026-12-06
description: Load when writing markup, a control, or an accessible form field.
---


# Semantics and keyboard

The element you choose is the accessibility work. ARIA patches markup; it does not replace it.

## Always

1. Use the element that means what you want: `button` for actions, `a` for navigation, `ul` for lists, one `h1` per page with headings in order.
2. Give every input a `label` bound by `for` and `id`. A placeholder disappears on type and is not a label.
3. Link a field's error and hint to the input with `aria-describedby`, and mark the invalid field with `aria-invalid`.
4. Keep every interactive element reachable by Tab, and make Enter and Space activate it.
5. Keep the DOM order the same as the visual order. Tab follows the DOM.
6. Give icon-only controls an accessible name.

## Never

1. Never attach a click handler to a `div` and call it a button.
2. Never set `tabindex` above 0. It reorders the whole page.
3. Never remove the focus outline without replacing it with a visible one.
4. Never use ARIA to describe an element that already has the right role.
5. Never convey state by colour alone. Pair it with text or a shape.

## Grouping

Group related radios and checkboxes in a `fieldset` with a `legend`. Screen readers announce the legend with each option, which is the only way the group's question is heard.

## Checking it

Tab through the whole screen with no mouse. If you cannot reach a control, or cannot see where focus is, it is broken. Automated checks do not catch either problem.

## Related

`frontend/accessibility/focus-and-dialogs.md`, `frontend/accessibility/wcag-targets.md`, `frontend/forms/validation.md`.

## Source

WCAG 2.2, W3C Recommendation 12 December 2024. Summarised in our own words. See `frontend/SOURCES.md`.
