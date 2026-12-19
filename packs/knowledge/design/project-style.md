---
title: Project style choices
type: design-token
tags: [style, color, type, owner-choice, theme]
updated: 2026-12-06
description: The owner's visual decisions. Read before picking any colour, font or radius.
---


# Project style choices

This file is the record of visual decisions. An agent writes a row only after the owner has answered and, where one matches, a profile has supplied the values.

**If a row is unset, stop and ask.** Then run `design/aesthetics/match.md`. A profile may fill colour only after the owner has described the look, and only when their answers match it. Do not inherit a value from the last project.

## Decisions

| Choice | Value | Status |
| --- | --- | --- |
| Mode | light, dark, or both | unset |
| Surface / background | | unset |
| Text, primary and muted | | unset |
| Accent, one per screen | | unset |
| Semantic: success, warning, danger | | unset |
| Type family, UI | | unset |
| Type family, mono | | unset |
| Type scale | | unset |
| Radius scale | | unset |
| Density, compact or roomy | | unset |
| Border vs shadow for elevation | | unset |
| Motion feel, and whether to use any | | unset |
| Matched profile | | unset |

## How to record a choice

Replace `unset` with the value and the date. Keep the reasoning to one clause if it is not obvious. If two values conflict, list both with their contexts; never average them, per `design/tokens.md`.

Once Mode and Accent are set, open the one file `design/aesthetics/match.md` names and copy its measured values into the rows above. Do not hard-code those hexes in components; they go in one token layer.

## Current project

`design/tokens.md` records what the Context101 codebase already uses. That is a record of one existing app, not a default for new work. Treat it as a starting proposal to show the owner, nothing more.

## What is not a choice

Contrast ratios, focus visibility, target size and reduced-motion support are not style preferences. They hold whatever palette is picked. See `frontend/accessibility/wcag-targets.md`.

## Source

This project's own convention for separating owner decisions from engineering defaults.
