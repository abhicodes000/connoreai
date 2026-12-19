---
title: Error handling
type: guide
tags: [errors, boundaries, api, tracking]
updated: 2026-12-06
description: Load when handling a failed request, adding a boundary, or reporting a crash.
---


# Error handling

Three layers, each with a different job: the request, the render tree, and production reporting.

## API errors

Handle them once, in an interceptor on the shared client, rather than at every call site. That one place can raise a notification, sign out a user whose session expired, and refresh a token.

- Distinguish expected failures from unexpected ones. A 422 is a form result and belongs beside the field; a 500 is an incident.
- Never show a raw error object to a user. Map it to a sentence they can act on.
- Keep the technical detail: log it, or attach it to the report, so the useful version is not lost.

## In-app errors

Use error boundaries, and use several. One boundary around the whole app turns any component fault into a blank page. A boundary per region contains the fault, so the rest of the screen keeps working.

- Put a boundary around each route, and around any panel that renders third-party or user-generated content.
- Give the fallback a retry and enough context to say what failed.
- Error boundaries have to be client components in an App Router project.
- A boundary does not catch errors in event handlers or async code. Handle those where they happen.

## Error tracking

Track production errors with a dedicated tool rather than a homegrown logger, so you get the platform, browser and stack with each report. Upload source maps, or every stack trace points at minified output.

## Common mistakes

- A single top-level boundary, so one bad chart blanks the dashboard.
- Swallowing an error in a `catch` that only logs, leaving the UI stuck in loading.
- Treating every failure as a toast, so the user sees a flash and no longer has any idea what state the page is in.

## Related

`frontend/state/async-ui-states.md` covers what the user sees while a request is in flight or has failed.

## Source

Bulletproof React `docs/error-handling.md`, MIT. Summarised. See `frontend/SOURCES.md`.
