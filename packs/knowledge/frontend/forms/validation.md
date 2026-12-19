---
title: Form validation
type: guide
tags: [forms, validation, schema, errors]
updated: 2026-12-06
description: Load when validating input or showing field and server errors.
---


# Form validation

Declare one schema per form and derive both the types and the validation from it.

## Rules

- Define the schema next to the request declaration, so the client and the API agree on one shape.
- Infer the form's TypeScript types from the schema. Do not maintain a parallel interface.
- Validate on the server as well. Client validation is a convenience, never a guarantee.
- Map server field errors back onto the matching fields. A server error shown only as a banner leaves the user hunting.

## When to validate

- On submit, always.
- On blur for a field the user has already left, which is the least noisy default.
- While typing only after that field has errored once, so the message clears as it is fixed.

Do not validate a field the user has not touched. `touched` and `dirty` exist for this.

## Messages

- Say what is wrong and what to do: "Use at least 8 characters", not "Invalid".
- Put the message next to its field, and link it to the input so screen readers announce it. See `frontend/accessibility/semantics-and-keyboard.md`.
- Keep one summary at the top for long forms, with links to the failed fields.

## Common mistakes

- Validating on every keystroke from the first render, so a fresh form is already red.
- A schema that allows a shape the API rejects, moving the failure to the network tab.
- Showing only the first error when several fields failed.

## Version note

Zod and Yup are both common resolvers. The raw sources name schema validation without pinning a library version, so confirm what is installed.

## Source

Bulletproof React `docs/state-management.md` and `docs/api-layer.md`, MIT. Summarised. See `frontend/SOURCES.md`.
