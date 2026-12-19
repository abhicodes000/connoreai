---
title: Component usage
type: doc
tags: [components, ui]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load before building a control or wrapping a library component.
---

# Component usage

## Use when
A button, input, dialog, or menu is needed.

## Default
Use the project's existing component. If none exists, add one with a name, a size, and an explicit state for loading and disabled.

## Use instead when
A one-off graphic that is not interactive. It does not need the component set.

## Never
Never attach a click handler to a div and call it a button. Never restyle a library component with a one-off class at every call site.

## Why
Agents restyle the same control five ways, then the dialog loses its focus trap.

## Steps
1. Search the project component folder first.
2. Pass content as children instead of adding another boolean prop.
3. Give icon-only controls a text name.
4. Keep the library's keyboard behavior. Do not rewrite a dialog.

## Done when
The same action looks the same in every screen, and a keyboard can reach it.

## Example
A delete action uses the shared button with a danger tone, not a new red div.

## Common mistakes
Twelve boolean props. A custom modal that does not return focus on close.

## Sources
Connore pack.

License: MIT
