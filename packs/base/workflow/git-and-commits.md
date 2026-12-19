---
title: Git and commits
type: workflow
tags: [git]
stack: any
status: reviewed
verified: 2026-12-07
description: Load when making a commit.
---

# Git and commits

## Use when
The user asked for a commit, or the work is ready to save.

## Default
One commit for the change you were asked to make. The message says why. Do not commit secrets or unrelated files.

## Use instead when
The user did not ask for a commit. Leave the tree dirty and say so.

## Never
Never commit .env, a key, or .ctx/vault. Never change git config. Never force-push.

## Why
A commit is hard to take back once it is shared.

## Steps
1. See which files changed.
2. Leave out secrets and unrelated edits.
3. Write a message that says why.
4. Do not push unless the user asked.

## Done when
The commit contains the intended files and the message matches them.

## Example
A message like reject a refund from the wrong role, for the auth fix.

## Common mistakes
A commit of the whole working tree. A message that says update.

## Sources
Connore pack. Original wording. No vendor text copied.

License: MIT
