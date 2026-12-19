---
title: Internal tool
type: blueprint
tags: [blueprint, admin]
stack: nextjs
status: reviewed
verified: 2026-11-22
description: An admin or ops tool for a known team, with roles and an audit log.
---

# Internal tool

## Summary
A tool for people who already work here. One admin workflow, a role check on every write, and an audit row. It is not a public product and it does not need billing.

## Capabilities
Must: sign-in limited to the team, one workflow, role checks, an audit row for every write.
Should: CSV export, empty and error states, a read-only role.
Later: a public API, SSO if the team does not already have it, bulk edit.

## Reference architecture
The app sits on the company network or behind the team identity provider. Route Handlers check the session and the role before a write. Every write inserts an audit row in the same transaction. The database is the system of record the tool is editing, or a replica with a single write path back.

## Data model starter
staff (id, email, role). The table the tool edits, unchanged except for the columns you were asked to add. audit_log (id, staff_id, action, row_id, at). role is one of admin, editor, or reader.

## Integrations
The team identity provider, the database you were told to use, and email only if a human must be notified. Do not add payments, analytics, or a second database.

## Phases

### Phase 0: Scope and decisions
- Confirm who can write, who can only read, and who must not sign in
- Confirm the one workflow and the table it changes
- Confirm where it is hosted
Acceptance: The role list and the table name are written in Current state.
Gate: The user approved the scope in writing.
Entries: .ctx/START.md, base/workflow/idea-to-spec.md

### Phase 1: Foundation
- Create the repo, env sample, CI, and the staff table
- Add sign-in that rejects an email outside the allowed domain
Acceptance: An outside email receives 403.
Gate: CI is green.
Entries: nextjs-fullstack/backend/auth-and-roles.md, nextjs-fullstack/backend/database.md

### Phase 2: One workflow
- Ship the one create or update path, with loading, empty, and error states
- Write the audit row in the same transaction as the change
Acceptance: One real row can be changed and the audit row names the staff id.
Gate: A reader role receives 403 on that write.
Entries: nextjs-fullstack/playbooks/add-crud.md, nextjs-fullstack/frontend/loading-empty-error.md

### Phase 3: Permissions
- Enforce admin, editor, and reader on every write route
- Add the export the user asked for, as a server route
Acceptance: Each role is tested with one request.
Gate: No write route is missing a role check.
Entries: nextjs-fullstack/backend/auth-and-roles.md

### Phase 4: Hardening
- Add request logs and a backup note for the table you edit
Acceptance: A bad write can be traced to a staff id and a time.
Gate: The test suite and doctor exit 0.
Entries: base/rules/security-baseline.md, base/rules/definition-of-done.md

### Phase 5: Rollout
- Write the rollback and who to call when the tool is wrong
Acceptance: The team can use the workflow without a developer in the room.
Gate: The user approved the deploy.
Entries: nextjs-fullstack/build-deploy/deploy.md

## Gate
Do not add a second workflow while the first write is missing an audit row.

## Pitfalls
Building billing, marketing pages, or a public signup. Checking the role only in the React page. Editing production data before the audit row exists.

## Confirm with user
Who can write, what data is sensitive, where it is hosted, and which table is in scope. Do not invent a roadmap or a second department's requirements.

## Entries to load
Each phase lists its files. Open those rows only.
