---
title: WCAG thresholds
type: rule
tags: [accessibility, wcag, contrast, target-size]
updated: 2026-12-06
description: Load when checking contrast, hit areas or zoom against a conformance level.
---


# WCAG thresholds

Numbers from WCAG 2.2. Each is a minimum, not a target. Cited criteria are named so they can be checked against the specification.

## Contrast

- Body text: at least 4.5:1 against its background (1.4.3 Contrast Minimum, AA).
- Large text: at least 3:1 (same criterion). Large means roughly 18pt, or 14pt bold.
- AAA raises these to 7:1 for body text and 4.5:1 for large text (1.4.6).
- Incidental text, disabled controls, logos and pure decoration are exempt.

Dark themes fail this most often on muted grey body copy. Measure it; do not judge by eye.

## Target size

- Pointer targets are at least 24 by 24 CSS pixels (2.5.8 Target Size Minimum, AA).
- A smaller target passes only if a 24 pixel circle centred on it does not overlap the circle of any neighbouring target, or if an equivalent larger control exists elsewhere.
- Inline links in a sentence are exempt.

## Reflow and zoom

- Content reflows at 320 CSS pixels wide without horizontal scrolling. That width is a 1280 pixel viewport at 400% zoom.

## Focus

- Focused elements must not be entirely hidden by other content (2.4.11 Focus Not Obscured Minimum, AA).

## How to use this

Treat these as gates before a screen ships. Record the measured values rather than asserting the screen passes. If a brand colour cannot meet contrast, record the conflict in `design/tokens.md` instead of averaging toward something that fails.

## Source

WCAG 2.2, W3C Recommendation 12 December 2024. Copyright 2020-2024 World Wide Web Consortium; W3C document use rules apply. Thresholds and criterion numbers are quoted as facts; wording is ours. See `frontend/SOURCES.md`.
