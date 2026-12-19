---
title: Model APIs
type: doc
tags: [ai, api]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load before calling a model from the product.
---

# Model APIs

## Use when
A feature needs a model response.

## Default
Call the model from the server. Cap the tokens and the spend the user agreed to. Store the prompt id, not the secret.

## Use instead when
The user is pasting into a chat and no product call exists. Do not add a client.

## Never
Never call the model from the browser with a secret. Never send a vault file or a password in the prompt.

## Why
The key leaks, or the bill grows with no cap.

## Steps
1. Confirm the job, the model, and the cap with the user.
2. Keep the key in the server environment.
3. Timeout and return a plain error the user can retry.
4. Record the eval result when the prompt changes.

## Done when
A missing key fails on the server with a generic error, and the key is not in the client bundle.

## Example
A summary call runs in a route handler with a token cap.

## Common mistakes
A client component that imports the key. An unbounded retry loop.

## Sources
Connore pack. Original wording. No vendor text copied.

License: MIT
