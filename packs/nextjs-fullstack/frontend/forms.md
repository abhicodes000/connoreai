---
title: Forms
type: doc
tags: [forms, validation]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load before adding a field or a submit handler.
---

# Forms

## Use when
The user types something that must be stored or sent.

## Default
One schema for the field rules. Validate on the server even if the client already did. Keep the values when the submit fails.

## Use instead when
A control that only toggles local UI, such as a disclosure. It does not need a form library.

## Never
Never clear the form after a failed submit. Never treat a client check as the security check.

## Why
Agents rebuild the field, drop the error text, and trust the browser.

## Steps
1. Bind a label to each input.
2. Validate the payload on the server and map field errors back onto the fields.
3. Disable the submit control while the request is in flight.
4. Show a success state only after the server confirms the write.

## Done when
An empty required field is rejected on the server and the message sits on that field.

## Example
An email field left blank returns 400 and the input still holds what the user typed.

## Common mistakes
A placeholder used as the label. Errors shown only in a toast.

## Sources
Connore pack. No form-library snippet copied.

License: MIT
