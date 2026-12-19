---
title: Object storage
type: doc
tags: [files, storage]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load before storing a file outside the database.
---

# Object storage

## Use when
A user uploads a file, or the app generates one.

## Default
Store the bytes in object storage. Store the key and the owner in the database. Serve through a check, not a public bucket, unless the user asked for public.

## Use instead when
A tiny text field. Keep it in the row.

## Never
Never put the storage secret in the client. Never trust the filename the user sent as the storage key.

## Why
A public bucket plus a guessed name is a leak.

## Steps
1. Check the session and the owner before issuing an upload.
2. Generate the storage key yourself.
3. Save the key on the owning row.
4. On read, check the owner again.

## Done when
A user cannot fetch another tenant's object by guessing the key.

## Example
An avatar key is avatars/<org>/<id>, and the read checks the org.

## Common mistakes
Using the original filename as the key. A bucket policy that allows public read of private files.

## Sources
Connore pack. Original wording. No vendor text copied.

License: MIT
