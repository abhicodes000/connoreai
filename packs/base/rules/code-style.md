---
title: Code style
type: rule
tags: [style]
stack: any
status: reviewed
verified: 2026-12-07
description: Load when writing code in a project that already has a style.
---

# Code style

## Use when
You are adding code next to existing code.

## Default
Match the files around you: names, types, and how errors are returned. Do not reformat unrelated lines.

## Use instead when
The project has a formatter. Run it instead of inventing a style.

## Never
Never reformat a file you did not need to change. Never introduce a second way to do the same thing.

## Why
A style drive hides the real diff and causes conflicts.

## Steps
1. Read the nearest file of the same kind.
2. Name things the way that file names them.
3. Keep the diff to the behavior.
4. Run the project's formatter if it has one.

## Done when
The diff is the behavior, and it looks like the neighboring file.

## Example
A new route returns errors the same way api-conventions.md describes, because that is what the folder does.

## Common mistakes
Rewriting quotes and wrapping in a bugfix. Adding a new helper beside the one the file uses.

## Sources
Connore pack. Original wording. No vendor text copied.

License: MIT
