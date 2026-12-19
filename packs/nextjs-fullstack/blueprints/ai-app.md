---
title: AI-powered app
type: blueprint
tags: [blueprint, ai]
stack: nextjs
status: reviewed
verified: 2026-11-22
description: A product whose core action is a model call with an eval and a cost cap.
---

# AI-powered app

## Summary
The model does one job the user can name. The call runs on the server. A small eval set decides if a prompt change is safe. The user sets the cost cap before you add a second feature.

## Capabilities
Must: one server-side model call, the prompt stored in the repo, an eval set, auth, a per-user cost cap.
Should: retrieval over the user's own records, traces, a human review queue for bad outputs.
Later: a second model, fine-tuning, an agent that writes without a person in the loop.

## Reference architecture
The browser sends the task, not the raw provider key. A Route Handler checks the session, checks the cap, loads the prompt file, and calls the provider. The eval script runs the same prompt against fixed inputs. Outputs and token counts are rows in Postgres. Provider keys stay in env.

## Data model starter
users (id, email). prompts (id, name, body, version). runs (id, user_id, prompt_id, input, output, tokens, cost_cents, created_at). eval_cases (id, prompt_id, input, expected). The cap is a column on users or organizations: monthly_cents.

## Integrations
One model provider, optional object storage for uploads, optional email when a run needs a person. Name the provider only after the user confirms it.

## Phases

### Phase 0: Scope and decisions
- Confirm the one decision the model is allowed to make
- Confirm what data the model may see
- Confirm the monthly spend cap
Acceptance: Those three answers are written in Current state.
Gate: The user approved the scope in writing. No provider key in the repo.
Entries: .ctx/START.md, base/workflow/idea-to-spec.md

### Phase 1: Foundation
- Create the repo, env sample, CI, database, and sign-in
- Add a server route that calls the provider with the key from env
Acceptance: The browser never receives the provider key.
Gate: CI is green. A missing session returns 401.
Entries: nextjs-fullstack/backend/api-conventions.md, nextjs-fullstack/backend/secrets-and-env.md

### Phase 2: One eval-backed feature
- Store the prompt in the repo and version it
- Add at least 10 eval cases and a script that prints pass and fail counts
Acceptance: The eval script exits 0 on the current prompt.
Gate: A prompt edit that drops a case is not merged.
Entries: base/workflow/build-loop.md, nextjs-fullstack/playbooks/add-ai-feature.md

### Phase 3: Data and cost
- Save each run with token count and cost
- Refuse the call when the user is over the monthly cap
Acceptance: The 11th call over the cap returns 402 and does not call the provider.
Gate: Cost is computed on the server from the provider usage field.
Entries: nextjs-fullstack/backend/database.md, nextjs-fullstack/integrations/llm-apis.md

### Phase 4: Hardening
- Redact secrets from stored inputs
- Add traces and a way to mark a bad output
Acceptance: A logged run does not contain an API key or a raw session cookie.
Gate: doctor and the eval script exit 0.
Entries: base/rules/security-baseline.md

### Phase 5: Launch
- Add the review step the user asked for and the rollback for a bad prompt
Acceptance: You can ship the previous prompt version without a deploy of new code.
Gate: The user approved the production provider and the cap.
Entries: nextjs-fullstack/playbooks/ship-to-prod.md

## Gate
Do not add a second model call while the eval for the first one is failing.

## Pitfalls
Calling the provider from the client. Changing the prompt with no eval. Saving raw user text that contains secrets. Promising the model is correct because one example looked good.

## Confirm with user
What the model may decide, what data it may see, the monthly cap, and which provider. Do not invent accuracy numbers or a price.

## Entries to load
Each phase lists its files. Open those rows only.
