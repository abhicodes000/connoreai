---
title: Loading, empty, and error
type: doc
tags: [states, ui]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load before rendering a screen that depends on a request.
---

# Loading, empty, and error

## Use when
A view reads data that can be missing, slow, or failed.

## Default
Four states: loading, empty, error, and ready. Empty is a successful response with nothing to show.

## Use instead when
A static page with no request. It has one state.

## Never
Never render the ready view when the request failed. Never call an error an empty list.

## Why
Agents check only the happy path. The first real failure paints undefined into the page.

## Steps
1. Branch on the request status before reading fields.
2. Give the error a retry and a plain sentence.
3. Give empty a sentence and one action.
4. Keep the layout stable so content does not jump in.

## Done when
A failed request and a zero-row result look different.

## Example
No projects yet shows a create action. A 500 shows a retry and does not say there are no projects.

## Common mistakes
A spinner that replaces data the user was already reading. An empty table with no words.

## Sources
Connore pack.

License: MIT
