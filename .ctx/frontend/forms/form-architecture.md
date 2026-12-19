---
title: Form architecture
type: guide
tags: [forms, inputs, react, controlled]
updated: 2026-12-06
description: Load before building a form or adding a field component.
---


# Form architecture

Wrap the form library once, then build screens against your own components. Screens should not import the library directly.

## Shape

- One `Form` component that owns submission, the schema and the error surface.
- One wrapper per input type: text, select, checkbox, textarea. Each takes a label, a name, and an error, and renders the project's field markup.
- Screens compose those wrappers. Changing form library then touches the wrappers, not every screen.

## Controlled or uncontrolled

- Uncontrolled fields keep their value in the DOM and re-render less. They suit most forms.
- Controlled fields keep the value in React. Use them when another part of the UI must react to each keystroke, such as a live preview or a dependent field.
- Do not mix the two on one field. A field with both `value` and `defaultValue` is a bug.

## Rules

- Every input has a label element bound to it. A placeholder is not a label.
- Keep field state in the form library, not in a global store.
- Disable the submit button while a submission is in flight, and keep the entered values if it fails.
- Report the submission result where the user is looking, not only as a toast.

## Libraries

React Hook Form, Formik and React Final Form all handle validation, errors and submission. Pick one per project.

## Common mistakes

- A field wrapper per screen, so eight forms have eight different error styles.
- Clearing the form on a failed submit, which throws away the user's work.
- Submitting on Enter in a multi-field form that has no explicit submit button.

## Related

`frontend/forms/validation.md`, `components/ui-primitives/input.md`, `components/ui-primitives/label.md`.

## Source

Bulletproof React `docs/state-management.md`, MIT. Summarised. See `frontend/SOURCES.md`.
