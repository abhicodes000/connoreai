---
title: Motion sources
type: doc
tags: [catalog, motion]
stack: any
status: reviewed
verified: 2026-12-04
description: Where to study motion, then record duration and easing.
---

# Motion sources

## Use when
A section needs enter, hover, text, or scroll motion.

## Default
Record duration and easing in `.ctx/mine/catalog/motion/<name>.md`. Match the project token file if it already has motion values.

## Use instead when
The motion is a one-off marketing effect. Still write the duration. Do not add a second library for one effect.

## Never
Never copy a React Bits, Magic UI, or Motion Primitives component file into the pack.

## Why
Agents repeat the last animation they saw. A written duration stops that.

## Steps
1. Look at React Bits or Magic UI for the pattern name.
2. Read Motion docs for the property you will animate.
3. Use GSAP only when CSS or Motion cannot express the timeline.
4. Write the duration in milliseconds and the easing curve in the note.

## Done when
The note states duration, easing, and the source URL.

## Example
`hero-fade.md` says "200ms, ease-out, source: https://reactbits.dev".

## Common mistakes
Adding GSAP and Motion for the same fade. Leaving duration as "fast".

## Sources
React Bits, Magic UI, Motion Primitives, Motion, GSAP. Linked only on 2026-12-04. Not vendored.

License: MIT
