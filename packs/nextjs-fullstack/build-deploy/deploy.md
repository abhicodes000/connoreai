---
title: Deployment
type: doc
tags: [deploy]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load before the first production deploy or a change to how it ships.
---

# Deployment

## Use when
The app needs a public environment.

## Default
The host runs the build from a clean install. Env vars are set on the host. The database migration runs as its own step before traffic moves.

## Use instead when
A preview for one branch. Same rules, with a separate database.

## Never
Never point a preview at the production database. Never commit the host token. Never skip the migration and fix it by hand in production.

## Why
The machine that built it locally is not the machine that serves it.

## Steps
1. Pick the host with the user.
2. Set the env vars from the example file's names, with real values only on the host.
3. Run migrations before the new version takes traffic.
4. Confirm one signed-in request against production, then watch errors.

## Done when
A new environment can be created from the repo and the env names alone.

## Example
The example file lists DATABASE_URL with a placeholder. Production has the real url only in the host.

## Common mistakes
Building on a laptop and uploading the folder. Sharing one database between preview and production.

## Sources
Connore pack.

License: MIT
