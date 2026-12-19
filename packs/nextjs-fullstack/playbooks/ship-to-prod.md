---
title: Ship to production
type: playbook
tags: [release]
stack: nextjs
status: reviewed
verified: 2026-12-07
description: Load when a reviewed branch is ready for the real host.
---

# Ship to production

## Use when
The user has asked to deploy.

## Default
Run the release checklist, deploy, then watch. Do not expand the scope on the way out.

## Use instead when
The change is not ready. Say which gate is open. Do not deploy to see what happens.

## Never
Never deploy with a failing suite. Never run a manual SQL fix instead of a migration.

## Why
Production is where a skipped check becomes the user's outage.

## Steps
1. Walk the release checklist entry.
2. Deploy the build the suite just passed.
3. Run the migration step the host expects.
4. Hit one real signed-in path.
5. Leave the rollback note in the handoff.

## Done when
The user knows the version, how to roll back, and that the smoke path worked.

## Example
After deploy, creating a project in production returns the new row and the error log stays quiet for that request.

## Common mistakes
Deploying a different commit than the one tested. Skipping the smoke check because CI was green.

## Sources
Connore pack.

License: MIT
