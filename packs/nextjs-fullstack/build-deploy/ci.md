---
title: Continuous integration
type: doc
tags: [ci, tests]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load before adding or changing the check that runs on every push.
---

# Continuous integration

## Use when
A change should be rejected when tests or types fail.

## Default
One workflow runs install, typecheck, and the test suite on every push.

## Use instead when
A local script the user runs by hand. Do not add a second remote that does the same job.

## Never
Never skip the suite with a flag to get a green mark. Never store a token in the workflow file.

## Why
The check is the only thing that stops a broken branch from looking finished.

## Steps
1. Run the same commands a developer can run locally.
2. Fail the job when any command exits non-zero.
3. Cache dependencies. Do not cache the test result.

## Done when
A commit that breaks a test does not go green.

## Example
A pull request with a failing test stays blocked.

## Common mistakes
A badge that is always green because the job was disabled.

## Sources
Connore pack. Original wording. No vendor text copied.

License: MIT
