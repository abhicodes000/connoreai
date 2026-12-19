---
title: Frontend security
type: rule
tags: [security, auth, authorization, xss, tokens]
updated: 2026-12-06
description: Load when handling tokens, user identity, permissions, or user-supplied content.
---


# Frontend security

Client-side checks improve the experience. They protect nothing. The server enforces access; assume every client check can be bypassed.

## Tokens

- Storing a token in `localStorage` exposes it to any cross-site scripting flaw on the page, which means token theft.
- A cookie with `HttpOnly` set cannot be read by client JavaScript, which removes that path. This is the safer default, and it requires the API to set the attribute.
- Holding the token only in application state is the most secure option and loses the session on refresh, which is usually unacceptable.
- Never log a token, put one in a URL, or commit one. Use obvious placeholders in examples.

## Identity

Treat the signed-in user as one piece of global state, readable anywhere. Derive "is authenticated" from the presence of a user object rather than tracking a separate boolean that can disagree with it.

## Authorization

- Role-based control maps roles to permissions: a role grants a fixed set of rights. It covers most screens.
- Permission-based control answers finer questions, such as whether this user owns this specific comment. Use it where ownership, not role, decides.
- Express the check as a component or hook used consistently, so a new screen cannot forget it.
- Hiding a button is not authorization. The endpoint behind it must refuse the call.

## User content

Sanitise anything a user supplied before rendering it, especially Markdown and HTML. Unsanitised user content is the most common route to cross-site scripting.

## Never

1. Never trust a value from the URL, local storage, or a form without validating it.
2. Never put a secret in client code or a public environment variable. Anything shipped to the browser is public.
3. Never rely on a hidden route to keep data private.

## Source

Bulletproof React `docs/security.md`, MIT. Summarised. See `frontend/SOURCES.md`.
