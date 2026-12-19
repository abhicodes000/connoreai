---
title: Choosing a component source
type: guide
tags: [components, headless, copy-in, libraries, styling]
updated: 2026-12-06
description: Load before installing a component library or writing a custom component.
---


# Choosing a component source

Three kinds of source, with different costs.

## Styled libraries

MUI, Ant Design and Mantine ship components with their own design language. Fast when the product can look like the library. Expensive when it cannot, because overriding a full design system fights the library on every screen. Ant Design in particular suits admin dashboards.

## Headless libraries

Radix UI, Base UI, Headless UI, React Aria and Ark UI ship behaviour and accessibility with no styling. Correct choice when the product has its own design. You write every style yourself.

## Copy-in components

shadcn/ui and Park UI give you the code rather than a dependency. You own the files and edit them directly. Upgrades are manual, which is the trade for full control.

## Order to try

1. Use a component already in `components/ui-primitives`. Those files list their real props beside them.
2. Add a missing one with the project's install command rather than hand-writing a copy.
3. Write a custom component in `components/custom` only when nothing fits, with a short note of its props and one example.

Never vendor an effects library whose licence forbids redistributing the components. Install it into the app instead, as `components/motion-effects/README.md` explains.

## Styling note

Runtime styling such as styled-components or Emotion generates styles during render. Build-time approaches, Tailwind, CSS modules and vanilla-extract, do not. React Server Components require a zero-runtime solution, so this choice constrains the architecture.

## Common mistakes

- Installing a second component library for one missing component.
- Rebuilding a dialog or menu by hand and losing focus trapping and keyboard support.

## Source

Bulletproof React `docs/components-and-styling.md`, MIT, and this project's existing component conventions. Summarised. See `frontend/SOURCES.md`.
