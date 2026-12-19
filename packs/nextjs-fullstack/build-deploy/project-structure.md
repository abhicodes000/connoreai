---
title: Project structure
type: doc
tags: [structure, folders]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load before creating folders or a new route.
---

# Project structure

## Use when
A new app, or a file that does not have an obvious home.

## Default
Routes live in app/. Shared UI in components/. One folder per feature under features/. Server-only code stays out of client components.

## Use instead when
A one-file script. Keep it flat until a second feature needs the split.

## Never
Never import a server secret into a file marked with use client. Never let one feature import another feature's internals.

## Why
Agents invent a new folder per file. A stable split is what later tasks search.

## Steps
1. Put a route, layout, and loading file only in app/.
2. Colocate a feature's components, actions, and schema in features/<name>/.
3. Share a component only after a second feature uses it.

## Done when
A newcomer can guess the folder from the kind of change.

## Example
A billing form lives in features/billing/, and app/billing/page.js only renders it.

## Common mistakes
A components/ folder of 80 unrelated files. A utils.js that every feature imports.

## Sources
Connore pack. Folder roles summarised, no framework snippet copied.

License: MIT
