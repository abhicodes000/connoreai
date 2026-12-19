---
title: Design tokens
type: doc
tags: [tokens, color, type]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load when choosing a color, a font, or a radius.
---

# Design tokens

## Use when
A visual value is about to be written into a component.

## Default
Ask the owner for mode, accent, and feel first. Record the answer. Put the values in one token layer. Components read the tokens.

## Use instead when
The owner already named the values. Use those and do not ask again.

## Never
Never invent a palette because the prompt did not mention color. Never average two recorded colors into a third.

## Why
A guessed palette becomes the product. The owner then spends the review undoing it.

## Steps
1. If mode or accent is unset, ask and stop.
2. Write the chosen values as tokens, named by role.
3. Use the token in the component. Do not paste the hex at the call site.

## Done when
Changing the accent means editing the token, not hunting through components.

## Example
The owner says dark and one green. The button reads the accent token. A second screen does not introduce a blue link color.

## Common mistakes
A hex on the className. A font picked because it is the framework default.

## Sources
Connore pack. Owner choice comes before any sample palette.

License: MIT
