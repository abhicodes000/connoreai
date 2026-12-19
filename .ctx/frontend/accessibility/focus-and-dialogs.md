---
title: Focus, dialogs and menus
type: guide
tags: [accessibility, focus, dialog, menu, keyboard]
updated: 2026-12-06
description: Load when building a modal, drawer, menu or anything that moves focus.
---


# Focus, dialogs and menus

Anything that opens over the page owns focus while it is open, and must give it back.

## Dialogs

- Move focus into the dialog on open, to the first control or the dialog itself.
- Trap Tab inside it while open.
- Escape closes it.
- Return focus to the element that opened it on close, or the user loses their place.
- Make the rest of the page inert, so a screen reader does not read behind the overlay.
- Give the dialog an accessible name from its visible title.

## Menus

- Arrow keys move between items, Escape closes, Enter or Space activates.
- Focus the trigger again after close.
- A menu of links is navigation; a menu of actions is a menu. The roles differ.

## Focus visibility

- Keep a focus indicator that is visible against its background.
- Focus must not be hidden behind a sticky header or footer. A control scrolled under a fixed bar is a failure, not a cosmetic issue (WCAG 2.2 adds Focus Not Obscured, 2.4.11, at AA).
- Test with the keyboard at a scrolled position, not only at the top of the page.

## Prefer the library

Radix, React Aria and Headless UI implement all of the above. The components already in `components/ui-primitives` are built on Radix, so `dialog`, `dropdown-menu`, `select` and `tooltip` have this behaviour. Reimplementing it by hand almost always loses the restore and the inert background.

## Common mistakes

- Trapping focus but never restoring it, stranding the user at the top of the document.
- Closing on Escape but leaving the background scrollable, so the page moves under the dialog.
- A custom tooltip that only appears on hover, unreachable by keyboard.

## Source

WCAG 2.2, W3C Recommendation 12 December 2024, plus the Radix-based component set in `components/ui-primitives`. Summarised. See `frontend/SOURCES.md`.
