---
title: OAuth
type: doc
tags: [auth, oauth]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load before adding sign-in through another provider.
---

# OAuth

## Use when
The user chose a provider instead of a password.

## Default
Start the redirect on the server. Check the state value on the way back. Store the account id, not the provider token, unless a later call needs it.

## Use instead when
Password sign-in is enough. Do not add a provider to look complete.

## Never
Never put the client secret in the browser. Never skip the state check.

## Why
Without state, a return url can be forged.

## Steps
1. Confirm the provider with the user.
2. Keep the secret on the server.
3. Send a random state and reject a mismatch.
4. Create the session only after the provider confirms the user.

## Done when
A mismatched state creates no session, and the secret is not in the client.

## Example
The callback rejects a missing state and shows the sign-in page again.

## Common mistakes
Trusting the email in the query string. Logging the provider token.

## Sources
Connore pack. Original wording. No vendor text copied.

License: MIT
