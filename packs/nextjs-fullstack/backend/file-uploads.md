---
title: File uploads
type: doc
tags: [files]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load when a handler accepts multipart data.
---

# File uploads

## Use when
A route receives a file.

## Default
Limit size, check the type on the server, and store via the object storage rule.

## Use instead when
No file is involved. Do not add a parser.

## Never
Never write the upload into the source tree. Never use the client filename as a path.

## Why
Path traversal and stored scripts start here.

## Steps
1. Reject oversize bodies.
2. Allow only the agreed types.
3. Generate the storage key.
4. Save the owner and the key on the row.

## Done when
A too-large file fails, and the filename cannot escape the storage prefix.

## Example
image.png is stored under a generated key.

## Common mistakes
Saving to ./public/<filename>. Trusting the content-type header alone.

## Sources
Connore pack. Original wording. No vendor text copied.

License: MIT
