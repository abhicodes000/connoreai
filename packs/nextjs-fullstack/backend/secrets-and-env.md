---
title: Secrets and environment
type: doc
tags: [secrets, env]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load before adding a key, a url, or an example env file.
---

# Secrets and environment

## Use when
The app needs a credential or a per-environment setting.

## Default
Read it from the environment on the server. Commit an example file with obvious placeholders only.

## Use instead when
A public value such as the site name. It can live in the client.

## Never
Never commit a real key. Never prefix a secret so the client bundle includes it.

## Why
The example file is how keys leak, one placeholder that was a real value.

## Steps
1. Add the name to the example file with a placeholder like YOUR_KEY_HERE.
2. Read it on the server.
3. Fail the boot or the request with a generic error when it is missing.
4. Keep production values only on the host.

## Done when
The repo has the name and not the value. The client bundle does not contain it.

## Example
PAYMENT_SECRET is read in the webhook route and the example file says YOUR_KEY_HERE.

## Common mistakes
A real key in .env that was committed. A secret in a NEXT_PUBLIC variable.

## Sources
Connore pack. Original wording. No vendor text copied.

License: MIT
