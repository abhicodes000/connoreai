---
title: Motion
type: doc
tags: [motion, animation]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load before adding animation.
---

# Motion

## Use when
A change should be easier to follow, or the owner asked for motion.

## Default
Animate the thing that changed, once. Honor reduced motion by showing the end state immediately.

## Use instead when
Nothing moved. Do not add a fade on every block.

## Never
Never use motion as the only sign of an error. Never leave motion running when the user asked for less.

## Why
Decorative motion makes a generated page feel the same everywhere.

## Steps
1. Ask if the owner wants motion at all.
2. Animate one element that explains a change.
3. Provide the still end state under reduced motion.
4. Keep durations short.

## Done when
With reduced motion on, the information is still all there.

## Example
A panel opens. Reduced motion shows it open without the slide.

## Common mistakes
A bounce on every button. A loading animation with no text.

## Sources
Connore pack. Original wording. No vendor text copied.

License: MIT
