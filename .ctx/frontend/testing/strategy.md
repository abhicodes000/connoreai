---
title: Testing strategy
type: guide
tags: [testing, integration, e2e, tooling]
updated: 2026-12-06
description: Load before writing tests, to pick the right kind for what you are checking.
---


# Testing strategy

Confidence comes mostly from integration tests. Unit tests check that a part works; they cannot tell you the parts are wired together correctly.

## Three kinds

**Unit tests** cover the smallest pieces in isolation: shared components, utilities, and genuinely complex logic inside one component. Fast to write, fast to run, narrow in what they prove.

**Integration tests** cover several parts working together, and this is where most effort belongs. They catch the failures that matter: the request fires with the wrong argument, the form submits but the list never refreshes.

**End-to-end tests** drive the whole application, frontend and backend, the way a user would. Expensive, so keep them to the few flows that must never break: sign-in, checkout, the core action.

## Tooling

- Vitest as the runner.
- Testing Library for rendering and queries.
- Playwright for end-to-end, in headed mode locally and headless in CI.
- Mock Service Worker to intercept HTTP and return defined responses.

## Mocking the API

Intercepting requests at the network layer beats mocking `fetch`. The application makes real HTTP calls and the handlers answer them, so the code under test is the code that ships. It also unblocks frontend work when an endpoint does not exist yet, without hard-coding response data in components.

## What not to test

- Implementation details: internal state values, whether a particular hook ran, how many renders happened.
- Third-party library behaviour. Test your use of it, not it.
- Styling, beyond what the user can perceive, such as a disabled control.

## Common mistakes

- A wall of unit tests on a fully passing suite that still ships a broken feature, because nothing tested the join.
- End-to-end tests for every edge case, until the suite is too slow to run and gets skipped.

## Source

Bulletproof React `docs/testing.md`, MIT. Summarised. See `frontend/SOURCES.md`.
