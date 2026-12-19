---
title: Security baseline
type: rule
tags: [security]
stack: any
status: reviewed
verified: 2026-12-07
description: Load before handling a session, a secret, or user content.
---

# Security baseline

## Use when
Auth, a write, an upload, or anything rendered from a user.

## Default
Secrets stay in the environment. Queries are parameterized. User content is escaped by the framework. Cookies that hold a session are http-only.

## Use instead when
A static page with no input and no session. The baseline is then just do not add a secret to the repo.

## Never
Never commit a real key. Never build SQL or HTML by concatenating user input. Never log a password, a token, or a card number.

## Why
These are the failures that do not show up in the happy-path demo.

## Steps
1. Read secrets from the environment. Keep an example file with placeholders only.
2. Authorize the write on the server.
3. Store uploads outside the repo and serve them with a type you chose.
4. Depend on the framework's escaping. Do not inject raw HTML from a user.

## Done when
The repo has no live secret, and a user cannot read another tenant's row.

## Example
The example env file contains YOUR_KEY_HERE. The real value is only in the host's environment.

## Common mistakes
A token in a client component. A query built with a template string. An upload served back as HTML.

## Sources
Connore pack. This is a baseline, not a penetration test.

License: MIT
