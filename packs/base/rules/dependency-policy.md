---
title: Dependency policy
type: rule
tags: [dependencies]
stack: any
status: reviewed
verified: 2026-12-07
description: Load before adding a package.
---

# Dependency policy

## Use when
A task seems to need a new library.

## Default
Add a dependency only when the standard library or the existing stack cannot do the job. Name it in the change.

## Use instead when
The project already depends on a library that does this. Use that one.

## Never
Never add a package to save ten lines. Never upgrade the world inside an unrelated fix.

## Why
Dependencies are code you did not read, and they stay forever.

## Steps
1. Look for an existing dependency first.
2. If you add one, pin it the way the project pins others.
3. Keep it out of the client if only the server needs it.
4. Mention it in the summary.

## Done when
The new package is the smallest one that does the job, and the client bundle did not grow by accident.

## Example
A date format uses the library the app already has.

## Common mistakes
A new UI kit for one badge. A major upgrade inside a copy change.

## Sources
Connore pack. Original wording. No vendor text copied.

License: MIT
