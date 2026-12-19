---
title: Anti-patterns
type: rule
tags: [rules]
stack: any
status: reviewed
verified: 2026-12-07
description: Load when a change is about to repeat a known failure.
---

# Anti-patterns

## Use when
You are choosing a shape for auth, data, or UI.

## Default
Prefer the boring path the entries already name. If you are about to do the thing an entry forbids, stop.

## Use instead when
The user explicitly asked for the exception and accepted the risk. Record that with connore log.

## Never
Never copy a secret into the client, trust a role from the browser, or ship a screen with only the happy path.

## Why
These are the failures the rest of the pack exists to prevent.

## Steps
1. Check the route table for the task.
2. Read the Never section of the matching entry.
3. If your change matches it, pick the default instead.
4. If the user overrides it, log the decision.

## Done when
The change does not match a Never line, or the override is logged.

## Example
The handler checks the organization instead of trusting the body's org id.

## Common mistakes
A new global store for one form. A second auth library for one button.

## Sources
Connore pack. Original wording. No vendor text copied.

License: MIT
