---
title: SaaS web app
type: blueprint
tags: [blueprint, saas]
stack: nextjs
status: reviewed
verified: 2026-11-22
description: B2B or B2C web app with accounts, one core workflow, and billing.
---

# SaaS web app

## Summary
A signed-in web app. One workflow works end to end before you add a second feature. Money and roles come after that workflow is real.

## Capabilities
Must: email and password or OAuth sign-in, one core workflow, billing, settings.
Should: roles, transactional email, an audit row for writes.
Later: SSO, a public API, product analytics.

## Reference architecture
Browser calls Route Handlers. Handlers check the session, validate input, and read or write Postgres. Slow work goes to a job. Files go to object storage. The webhook is a separate route that verifies a signature before it writes.

## Data model starter
users (id, email, role). organizations (id, name). memberships (user_id, organization_id, role). The core table for the workflow, with organization_id on every row. subscriptions (organization_id, status, price_id). Access reads subscriptions.status. Do not read plan status from the browser.

## Integrations
Auth, hosted checkout, webhooks, transactional email, object storage. The vendor is a confirm-with-user choice. The job each one does is not.

## Phases

### Phase 0: Scope and decisions
- Confirm who pays and which plans exist
- Confirm the one workflow that must work on day one
- Confirm which data is sensitive
Acceptance: Those three answers are written in Current state.
Gate: The user approved the scope in writing. No application code yet.
Entries: .ctx/START.md, base/workflow/idea-to-spec.md

### Phase 1: Foundation
- Create the repo, env sample, CI, and database
- Add sign-in and a session check on every private route
Acceptance: A signed-out request to a private route returns 401.
Gate: CI is green and the database migration runs from empty.
Entries: nextjs-fullstack/backend/api-conventions.md, nextjs-fullstack/backend/auth-and-roles.md, nextjs-fullstack/backend/database.md

### Phase 2: Core workflow
- Ship one create, read, update, and delete path for the core table
- Show loading, empty, and error states on that screen
Acceptance: One real record can be created and read back while signed in.
Gate: The workflow test passes. Types and lint are clean.
Entries: nextjs-fullstack/playbooks/add-crud.md, nextjs-fullstack/frontend/forms.md, nextjs-fullstack/frontend/loading-empty-error.md

### Phase 3: Accounts and money
- Add roles and enforce them on the server
- Add hosted checkout, a verified webhook, and transactional email
Acceptance: A retried webhook does not grant access twice.
Gate: Billing status is read from the database, not from the client.
Entries: nextjs-fullstack/playbooks/add-billing.md, nextjs-fullstack/integrations/payments.md, nextjs-fullstack/integrations/webhooks.md

### Phase 4: Hardening
- Apply the security baseline, request logs, backups, and a slow-query check
Acceptance: A failed payment removes access. Secrets are not in the repo.
Gate: doctor and the test suite exit 0.
Entries: base/rules/security-baseline.md, base/rules/definition-of-done.md

### Phase 5: Launch
- Add the legal pages the user named, the rollout checklist, and a rollback note
Acceptance: The user can deploy, watch errors, and roll back.
Gate: The user approved the production deploy.
Entries: nextjs-fullstack/build-deploy/deploy.md, nextjs-fullstack/playbooks/ship-to-prod.md

## Gate
A phase gate stays `[ ]` until its Acceptance line is true. Do not open the next phase to get around a red gate.

## Pitfalls
Building feature screens before sign-in and the organization_id column exist. Trusting the client for the plan. Parsing a webhook body before the signature check.

## Confirm with user
Who pays, which plans, which data is sensitive, which auth vendor, and the deadline. Do not invent prices, demand, or competitors.

## Entries to load
Each phase lists its files. Open those rows only.
