---
title: Component tests
type: rule
tags: [testing, components, queries, accessibility]
updated: 2026-12-06
description: Load when writing a test that renders a component.
---


# Component tests

Test the component the way a user meets it. Assert on what renders, not on how it got there.

## Always

1. Query the way a user would find the element: by role and accessible name first, then label text, then visible text. Reach for a test id only when nothing else identifies it.
2. Drive the component with real interactions, typing and clicking, rather than calling handlers directly.
3. Await anything asynchronous. A missing await produces a test that passes locally and fails in CI.
4. Assert one behaviour per test, with a name that states it.
5. Cover the error and empty paths, not only the happy one. See `frontend/state/async-ui-states.md`.

## Never

1. Never assert on internal state, a hook's return value, or render counts. Refactoring the state library should not break a single test.
2. Never snapshot a whole component as the only assertion. A diff that nobody reads is not a test.
3. Never share mutable state between tests. Each test sets up and tears down its own.

## A useful side effect

Role-based queries only work when the markup is accessible. A test that cannot find a button by its role is telling you the control is a `div`, or the icon button has no name. Treat that failure as a real finding, not as a reason to switch to a test id. See `frontend/accessibility/semantics-and-keyboard.md`.

## Setup

Render through a helper that wraps the component in the providers it needs: router, query client, theme. Repeating that in every test guarantees they drift apart.

## Common mistakes

- Testing a presentational component through the container that fetches for it, which makes the test about the request.
- A query that matches two elements, passing until a second button appears.
- Asserting a loading spinner disappeared without asserting what replaced it.

## Source

Bulletproof React `docs/testing.md`, MIT, and the Testing Library philosophy of testing user-visible output. Summarised. See `frontend/SOURCES.md`.
