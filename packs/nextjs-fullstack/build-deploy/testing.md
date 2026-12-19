---
title: Testing approach
type: doc
tags: [testing]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load before adding a test or calling a change finished.
---

# Testing approach

## Use when
A behavior can regress, or the definition of done asks for a check.

## Default
Test the path the user walks: sign in, the write, the read-back. One assertion per behavior. Do not mock the thing you are trying to prove.

## Use instead when
A pure function with a sharp edge, such as a price calculation. A unit test is enough.

## Never
Never assert that a mock was called and call the feature tested. Never delete a failing test to go green.

## Why
The suite stays green while the real request returns 500.

## Steps
1. Name the behavior in the test name.
2. Hit the handler or the page with a real session fixture.
3. Assert the status and the row that was written.
4. Keep the test data inside the test, not in a shared account.

## Done when
The test fails if the authorization check is removed.

## Example
A member of another org requests the invoice and the test expects 404.

## Common mistakes
Snapshotting the whole page. A test that only checks the component renders.

## Sources
Connore pack.

License: MIT
