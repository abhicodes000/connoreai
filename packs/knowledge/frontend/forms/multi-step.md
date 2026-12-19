---
title: Multi-step forms
type: guide
tags: [forms, wizard, steps, validation]
updated: 2026-12-06
description: Load when a form spans more than one screen or step.
---


# Multi-step forms

One form state across all steps. Each step is a view over that state, not its own form.

## Rules

- Hold the values in a single store for the whole flow, so going back never loses input.
- Validate each step against the slice of the schema it covers. Validate the whole schema once more on final submit.
- Block forward navigation when the current step is invalid. Always allow going back.
- Show where the user is and how far is left. A step count is enough.
- Submit once, at the end, unless a step genuinely has to persist on its own.

## When to avoid

Do not split a form that fits on one screen. Steps add navigation, state and failure modes. Three fields do not need a wizard.

## Resuming

If the flow can be abandoned and resumed, persist the values deliberately and say so in the UI. Never persist payment details or anything that belongs in a vault.

## Common mistakes

- A separate form per step, so the back button clears what was typed.
- Validating everything on step one, which errors on fields the user has not reached.
- A final submit that fails and drops the user back to step one with an empty form.
- A progress indicator that cannot be trusted because steps are added conditionally.

## Related

`frontend/forms/form-architecture.md`, `frontend/forms/validation.md`.

## Source

Derived from the form guidance in Bulletproof React `docs/state-management.md`, MIT, applied to multi-step flows. No step-specific source was present in the raw set. See `frontend/SOURCES.md`.
