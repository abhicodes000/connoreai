# Connore MCP — Cloudflare hosted (LIVE 2026-12-23)

**Live endpoint: `https://www.connoreai.com/mcp`** (POST JSON-RPC)
Health: `https://www.connoreai.com/mcp/health`
Fallback: `https://connore-mcp.connoreaiofficial.workers.dev/mcp`

`mcp.connoreai.com` custom domain is created on the Worker but does not
route yet: the Cloudflare zone is `pending` because registrar nameservers
are still Hostinger (`cosmos/nova.dns-parking.com`), not Cloudflare
(`fiona/fonzie.ns.cloudflare.com`). www works via Pages, so the Pages
`_worker.js` proxies `/mcp*` to the MCP Worker. To switch to the subdomain:
change NS at Hostinger to Cloudflare (zone already has www/apex/email
records copied; verify MX/DKIM/SPF/DMARC after), or add an `mcp` DNS record
at Hostinger pointing to the workers.dev host. Do not claim
mcp.connoreai.com live until `/health` answers there.

## Stack
- Worker `connore-mcp` (`worker.js`, zero deps), D1 database `connore-mcp`
  (uuid 8f8c0aac-900b-4409-8a8d-e78eef43874e), binding `DB`.
- Secret `CONNORE_ADMIN_TOKEN` on the Worker gates `POST /workspaces`.
  Local copy: `.admin-token` (chmod 600, never share/commit).
- Demo workspace "Connore Demo" (pro, id ws_<demo-workspace-id>), token in
  `.demo-workspace.json` (chmod 600). Rotate before giving to customers;
  create a fresh workspace per customer/pilot instead.

## Tools (15)
workspace_info, agent_register/list, activity, search, get, save
(architecture/product/decision/workflow/memory/reference/note), decision,
context_list, task_create/list/claim/release/complete, outcome_log.
Claim is a conditional D1 update (race-safe). Workspace token SHA-256
hashed at rest, shown once at creation.

## Tiers (enforced in code, billing NOT wired)
Free 3 agents/500 rows · Pro $25/user/month 50 agents/50k rows ·
Enterprise custom paid pilot 1,000 agents/500k rows. Tier is set by admin
at workspace creation; payment is manual (sprint/pilot invoice) until
Stripe + signup/OAuth are built.

## Connect
```bash
claude mcp add --transport http connore https://www.connoreai.com/mcp --header "Authorization: Bearer <workspace-token>"
```
Cursor/Codex: same URL + Authorization header (see ../examples/).

## Create a customer workspace
```bash
curl -X POST https://www.connoreai.com/mcp/workspaces \
  -H "Authorization: Bearer $(cat .admin-token)" -H "content-type: application/json" \
  -d '{"name":"Customer Team","tier":"pro","ownerEmail":"..."}'
```
Token returns once. Send it to the customer privately.

## Tests / redeploy
```bash
node --test test/worker.test.mjs   # 5/5, fake D1
```
Redeploy Worker via Cloudflare API multipart upload (metadata: main_module
worker.js, compatibility_date 2025-03-01, d1 binding DB) — see git/chat
history 2026-12-23. Website proxy + MCP section live in Pages project
`connore` production deployment 7fb03946 (2026-12-23); source in
`~/workspace/your_files/connore-website/cloudflare-pages/`.

## Verified live 2026-12-23
www/mcp/health ok · initialize ok · tools/list 15 tools · two-agent E2E on
demo workspace (register, save architecture, search, task claim, complete
with outcome) via both workers.dev and www.connoreai.com/mcp · homepage
and /setup 200 with MCP section, cube and good sections intact.

## Auth + dashboard (live 2026-12-23, worker v1.1.0)
- Dashboard: https://www.connoreai.com/mcp/dashboard (also /dashboard, /login, /signup via Pages proxy)
- Email + password signup/login (PBKDF2 100k, salted; password never stored plain),
  HttpOnly Secure SameSite=Lax session cookie, 30 days, session token SHA-256 hashed in D1 `sessions`; users in D1 `users`.
- `POST /mcp/auth/signup|login|logout`, `GET /mcp/auth/me`
- Workspace creation protected: signed-in users create Free workspaces (max 5, token shown once,
  rotate via dashboard / `POST /mcp/workspaces/:id/rotate`); admin token still creates any tier.
  Self-serve cannot self-upgrade: Pro $25/user/month + Enterprise custom remain manual, no billing yet.
- MCP bearer token auth unchanged. Website CTA "Create free MCP workspace" live; Pages deployment 98a5abf7.
- Abhinay account created (connoreaiofficial@gmail.com, workspace "Connore" free); credentials only in
  `.abhinay-account.json` (chmod 600) for parent to hand over privately.
- Not yet: password reset / email verification (Resend magic link is next), OAuth, billing/Stripe.
  Until reset exists, a forgotten password needs manual D1 reset by admin.
- Verified live: signup 201, me 200, create workspace 201, list, unauth create 401,
  tools/list 15 with new token, workspace_info, login 200, wrong password 401, dashboard 200, CTA on homepage.

## Universal MCP (live 2026-12-23, worker v1.2.0)
Not Claude only. Dashboard (/mcp/dashboard) shows token-filled configs for
Claude Code, Cursor (.cursor/mcp.json, url), Codex (codex mcp add --url
--bearer-token-env-var + config.toml), VS Code (.vscode/mcp.json, servers/type
http), Windsurf (~/.codeium/windsurf/mcp_config.json, serverUrl), Gemini CLI
(gemini mcp add --transport http + settings.json httpUrl), Antigravity
(~/.gemini/config/mcp_config.json, serverUrl), generic MCP JSON, and curl
HTTP API (tools/call). Same endpoint https://www.connoreai.com/mcp + bearer
token for all. Homepage MCP section + /setup nav updated; Pages production
deployment b54c2162. Health advertises universal:true + clients list.
Verified live: homepage/setup/dashboard/health 200, initialize ok,
tools/list 15, unit tests 6/6.

## Dashboard + profile (live 2026-12-23, worker v1.3.0)
- Enhanced dashboard at https://www.connoreai.com/mcp/dashboard: black/white/orange #E87028,
  dotted logo mark, auth tabs, Overview / Connect / Profile views.
- Profile: avatar initials, name, email, plan (highest workspace tier: Free / Pro $25/user/month /
  Enterprise custom pilot), workspaces count, agents/context/open-tasks/outcomes usage, member since,
  edit name, change password (other sessions revoked), logout.
- APIs: `GET /mcp/auth/me` returns user + plan + usage + enriched workspaces (counts + limits, no tokens);
  `PATCH /mcp/auth/profile`; `POST /mcp/auth/change-password`;
  `GET /mcp/workspaces/:id/overview` (owner-only: agents, context previews, tasks, outcomes, activity).
- Dashboard: stat cards, workspace cards with usage bars, create workspace, token shown once,
  rotate token, universal connect configs with copy, Agents/Context/Tasks/Outcomes/Activity tabs, empty states.
- Verified live 2026-12-23: health v1.3.0, signup 201, workspace create, agent register + context save via MCP,
  enriched me (no token leak), edit name, overview, change password (old 401 / new 200), rotate, tools/list 15,
  initialize, dashboard/homepage 200. Unit tests 7/7.
- Still not yet: password reset / email verification, OAuth, Stripe billing.

## Backend hardening (live 2026-12-23, worker v1.4.0)
Additive only: existing workspace tokens, sessions, demo workspace and 15 MCP
tools verified still working after deploy. Unit tests 10/10.

- Password reset + email verification: `POST /auth/forgot-password`
  (always 200, no enumeration), `/auth/reset-password` (1h single-use token,
  revokes all sessions), `/auth/verify-email`, `/auth/resend-verification`.
  Dashboard handles `?reset=`, `?verify=`, `?invite=` links + Forgot password.
  **Email sending NOT configured on the MCP Worker** (`emailConfigured:false`
  in /health): set Worker secret `RESEND_API_KEY` (Resend domain already
  verified for connoreai.com; Pages has its own key the Worker cannot read).
  Until then: admin issues links via `POST /admin/users/:id/reset-link` or
  `verify-link` and sends privately; invites return `inviteLink` to inviter.
- Members/invites/roles: `GET|POST /workspaces/:id/members` (invite
  admin/member/viewer, 7d link), `PATCH|DELETE /workspaces/:id/members/:userId`,
  `POST /auth/accept-invite`. Viewers read overview; admin/owner manage
  keys/members/export/audit/rotate; owner deletes workspace. Member
  workspaces appear in profile with role.
- Per-agent API keys: `GET|POST /workspaces/:id/keys`,
  `DELETE /workspaces/:id/keys/:keyId`. Same bearer slot as workspace token,
  scopes read/write/admin (read-only enforced), optional agent-name binding,
  last-used, revoke without rotating master token. Shown once, hash at rest.
- Audit logs: auth, workspace, member, key, export, admin and MCP write-tool
  events. `GET /workspaces/:id/audit` (admin/owner), `GET /admin/audit`.
- Usage metering: per-workspace daily MCP calls, per-tool counts, errors.
  `GET /workspaces/:id/usage`, totals in `GET /admin/stats`.
- Persistent rate limits (D1 `rate_limits`, survives isolates): auth/forgot/
  reset per IP+email, workspace create, admin, MCP 600/min per workspace.
- Admin (admin bearer): `GET /admin/stats|users|workspaces|audit|export`,
  `PATCH /admin/workspaces/:id` (tier/suspended/name; suspended blocks
  tools/call), reset/verify link issuing. Admin token rotated 2026-12-23;
  local copy `.admin-token` (chmod 600).
- Backup/export/import: `GET /workspaces/:id/export`
  (connore-workspace-export/v1, no tokens/hashes), `POST /workspaces/import`
  (Free tier, fresh ids, capped), `GET /admin/export`. Workspace
  `GET|PATCH|DELETE /workspaces/:id`.
- Sessions: `GET|DELETE /auth/sessions` (list count/expiry, revoke others).
- Hardening: security headers, structured 500s with requestId, suspended
  workspaces, scope/binding enforcement in tools/call.
- Verified live 2026-12-23 on www: health v1.4.0, admin stats 5/5,
  signup/me/create workspace, initialize, tools/list 15, agent register,
  save, read-key search ok + write denied, revoke, invite, usage, audit,
  export, forgot, sessions, dashboard (Forgot password), homepage, cleanup
  delete, pre-existing demo token still works.
- Still manual: Stripe billing (Pro $25/Enterprise tier set by admin),
  OAuth/social login, RESEND_API_KEY secret on Worker for actual email
  delivery, mcp.connoreai.com subdomain DNS.

## Dashboard UI redesign (live 2026-12-23, worker v1.5.0)
- Original sidebar dashboard inspired by Resend/Raycast taste (no copied code/assets):
  left sidebar (workspace switcher, Overview/Agents/Context/Tasks/Outcomes/Activity
  with counts, Connect agents, copy endpoint, Profile, user chip + plan at bottom),
  sticky topbar breadcrumb, Cmd/Ctrl+K command palette (arrows/enter/esc),
  split auth screen, black/white/orange #E87028, fine borders, small type.
- Mobile: sidebar collapses to sticky top bar + horizontal nav scroll.
- All prior features kept: auth, profile edit/change password, workspaces, token
  rotate/show-once, universal connect configs, detail tabs, reset/verify/invite links.
- Verified live: health v1.5.0, dashboard 200 with new shell, signup 201, /auth/me 200,
  workspace create, tools/list 15, homepage 200. Unit tests 10/10.

## Auth fix + hardening (live 2026-12-23, worker v1.6.0)
- **Root cause of "auth not working":** dashboard HTML is a JS template
  literal; `\'` and `\n` inside the inline browser script were eaten by the
  template literal, producing a SyntaxError that killed the whole script.
  Create account / Log in buttons did nothing. Backend auth API was fine.
  Fixed escaping; regression test parses the dashboard inline script
  (`node --test`, 12/12).
- Better Auth evaluated, **not adopted yet**: it works on Workers+D1 only via
  Drizzle/Kysely (no direct D1 adapter), needs a bundler build (current stack
  is zero-dep single file), `nodejs_compat`, its own
  user/session/account/verification schema, and default scrypt hashes cannot
  verify existing PBKDF2 passwords, so a naive swap locks out existing users.
  Revisit when adding OAuth/passkeys/2FA, with dual-verify password migration.
- Applied Better Auth patterns to custom auth instead, no user/token breakage:
  `__Host-connore_session` cookie (legacy name still read, both cleared on
  logout), trusted-origins CSRF check + Sec-Fetch-Site on cookie-auth
  mutations, credentialed CORS reflecting trusted origins only on
  /auth+/workspaces (MCP keeps wildcard for agents), daily session rotation
  with 60s grace on /auth/me, session rotation on password change, dummy
  password verify for unknown emails, versioned PBKDF2 iterations
  (100k = Workers WebCrypto hard cap; 210k throws, verified live),
  explicit `credentials:'same-origin'` + autocomplete toggle in dashboard.
- Verified live on www: health v1.6.0, dashboard script parses + runs,
  signup 201 with __Host cookie, me/profile 200, evil-origin workspace
  create 403, workspace create 201, MCP tools/list 15 + workspace_info,
  logout clears both cookies, me 401, login again 200, pre-existing demo
  workspace token still works, homepage 200.

## Multi-agent orchestration (live 2026-12-23, worker v1.7.0)
22 tools (original 15 unchanged, 7 added): connore_delegate,
connore_plan_create, connore_message_send, connore_message_list,
connore_handoff, connore_task_review, connore_orchestration_status.
Roles: planner / builder / reviewer / researcher / generalist
(agent_register role enum; legacy free-text roles still accepted).
Tasks gained dependsOn (blocked until dependencies done), acceptanceCriteria,
requiredRole, reviewer/reviewRequired: completion lands in in_review, only
connore_task_review approved makes it done + outcome, changes_requested
returns it to the builder, self-approval blocked. Delegation/handoff/review
messages land in agent inboxes; dashboard gained Handoffs + Reviews views,
role badges, blocked/in-review counts. Website demo flow updated to
Planner delegates / Builder claims and hands off / Reviewer approves
(Pages production deployment cd088ede).
Verified: unit tests 13/13; live on www v1.7.0 health, tools/list 22,
planner+researcher+builder+reviewer flow (plan with dependency, blocked
claim rejected, delegation inbox, handoff, in_review, self-approve rejected,
reviewer approved -> done + outcome), homepage/setup/joinlist/contact/
privacy/terms/dashboard 200. Edge propagation briefly mixed v1.6/v1.7
right after deploy; recheck health version before demoing.

## Better Auth (live 2026-12-23, worker v1.8.0)
Deployed to www.connoreai.com/mcp with BETTER_AUTH_SECRET set as Worker
secret, nodejs_compat, D1 binding DB, existing secrets preserved
(keep_bindings secret_text). Verified live: health v1.8.0
authProvider better-auth, signup 201, me/profile/workspace, tools/list 22,
logout/me 401, wrong password 401, login again, existing Abhinay account
login migrated with workspace preserved, existing workspace token tools 22,
dashboard/homepage 200. Note: bundle is 874KB; deploy staged gzip+base64
in 3 chunks via a temporary D1 table (dropped after) due to CLI arg limits.

What is built and tested locally (14/14, SQLite-backed D1 fake):
- `better-auth` 1.7.31 with native D1 database binding (no Drizzle/Kysely
  needed in this version), bundled by esbuild to `dist/worker.bundle.js`
  (874KB minified, ~244KB gzip, `node:crypto` external for nodejs_compat).
  Build: `npm run build`. Tests: `npm test`.
- Tables `ba_users/ba_sessions/ba_accounts/ba_verifications` created by
  ensureSchema (exact better-auth 1.7 getMigrations D1 schema); legacy
  `users/sessions` tables untouched for rollback.
- Dashboard facade unchanged (`/auth/signup|login|logout|me|profile|...`)
  but delegates to Better Auth when `BETTER_AUTH_SECRET` is set; without
  the secret it falls back to legacy auth so login never breaks.
  Direct Better Auth endpoints under `/mcp/auth/ba/*`
  (sign-up/email, sign-in/email, sign-out, get-session, sign-in/social,
  request-password-reset, verify-email, callbacks).
- Legacy migration: on first login the legacy user is copied into
  ba_users with the SAME id (workspace ownerIds preserved), PBKDF2
  credential stored as `pbkdf2$iterations$salt$hash` in ba_accounts,
  dual-verified via custom `emailAndPassword.password.verify`, then
  rehashed to Better Auth scrypt. Existing legacy sessions keep working
  via fallback; new sessions are `__Secure-connore.session_token`.
  Change/reset password updates both stores and revokes both session sets.
- OAuth ready: Google/GitHub activate automatically when
  GOOGLE_CLIENT_ID/SECRET or GITHUB_CLIENT_ID/SECRET secrets are set;
  dashboard shows the buttons only then (health `oauthProviders`).
  Callback URLs: https://www.connoreai.com/mcp/auth/ba/callback/google
  and .../callback/github.
- `BETTER_AUTH_SECRET` generated locally in `.better-auth-secret`
  (chmod 600, never share/commit). `wrangler.toml` added with
  nodejs_compat + D1 binding.

Deploy once Cloudflare approval is granted:
1. Set Worker secret BETTER_AUTH_SECRET from `.better-auth-secret`
   (keep existing CONNORE_ADMIN_TOKEN secret).
2. Upload `dist/worker.bundle.js` as Worker `connore-mcp` with
   compatibility_date 2025-03-01, compatibility_flags ["nodejs_compat"],
   D1 binding DB=8f8c0aac-900b-4409-8a8d-e78eef43874e, preserving
   existing secret bindings (read current settings first and merge).
3. Verify: /mcp/health version 1.8.0 + authProvider better-auth,
   dashboard 200, fresh signup/login/logout/profile/workspace,
   existing user (Abhinay) login migrates + workspace intact,
   MCP initialize + tools/list 22, demo workspace token still works.

## @better-auth/infra (installed + deployed 2026-12-23, worker v1.9.0)
- Installed `@better-auth/infra@0.4.36` (compatible: Better Auth 1.7.x).
  Purpose: hosted Better Auth Infrastructure dashboard via `dash()`
  plugin: user management, session monitoring, analytics, audit logs,
  admin APIs at dash.better-auth.com. `sentinel()` (abuse protection)
  is pro-plan, not enabled.
- Wired conditionally in getAuth(): `plugins: env.BETTER_AUTH_API_KEY ?
  [dash({apiKey: env.BETTER_AUTH_API_KEY})] : []`. Health reports
  `infraConfigured` + `infraPlugin`.
- **Blocker to activate:** no `BETTER_AUTH_API_KEY` exists yet. Abhinay
  must create a project at https://dash.better-auth.com, copy the API
  key, and set it as Worker secret `BETTER_AUTH_API_KEY` on
  `connore-mcp` (never in chat/repo). Plugin activates on next request,
  no redeploy needed. Until then live auth is unchanged and working.
- Bundle grew 874KB -> 1.7MB (~436KB gzip) with infra included.
- Verified live 2026-12-23: health v1.9.0 better-auth
  infraConfigured:false, dashboard/homepage 200, signup 201, me 200,
  workspace create, tools/list 22, logout 200, login 200. Tests 14/14.

## Google sign-in + auth frontend (live 2026-12-23, worker v1.10.0)
- Better Auth Google provider is wired conditionally on Worker secrets
  `GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET`: `prompt=select_account`,
  scopes `openid email profile`, profile name/picture mapped to the user,
  `overrideUserInfoOnSignIn`, account linking enabled with Google/GitHub as
  trusted providers + `updateUserInfoOnLink`, OAuth tokens encrypted at rest.
  Callback: `https://www.connoreai.com/mcp/auth/ba/callback/google`.
- Avatar: Google `picture` syncs into the legacy user record and `/auth/me`
  (`user.image`, `user.authProviders`); sidebar + profile render the photo
  with initials fallback. Profile has a Sign-in methods card: Email/Google
  connected state and Connect Google (`/auth/ba/link-social`) for existing
  email accounts once Google is configured.
- Auth frontend redesign (Resend/Raycast taste, black/white/orange #E87028):
  split hero, social-first card with real Google G button, divider, email
  fallback form (Enter submits, show/hide password), trust chips, OAuth
  error handling incl. account_not_linked guidance.
- Honest setup state: health reports `googleConfigured` + `oauthSetup`
  (callback URLs, never secrets). Until the two Google secrets exist the
  Google button is visible but disabled with a "Setup pending" tag and
  "Email works now" note; it enables automatically when secrets are set,
  no redeploy needed. GitHub button stays hidden until its secrets exist.
- Verified live 2026-12-23: health v1.10.0 better-auth infraConfigured:true
  googleConfigured:false, dashboard 200 with new auth UI, fresh email
  signup 201 -> me (authProviders [credential]) -> logout 200 -> login 200,
  tools/list 22. Unit tests 15/15 incl. configured-Google authorization URL
  (accounts.google.com, exact redirect_uri, prompt, openid scope).

### Abhinay: Google Cloud steps to activate (one time, ~5 min)
1. console.cloud.google.com -> create/select project "Connore".
2. APIs & Services -> OAuth consent screen: External, app name Connore,
   support email connoreaiofficial@gmail.com, authorized domain
   connoreai.com, scopes openid/email/profile, publish app.
3. APIs & Services -> Credentials -> Create credentials -> OAuth client ID
   -> Web application, name "Connore MCP".
4. Authorized JavaScript origins: `https://www.connoreai.com`
5. Authorized redirect URI (exact):
   `https://www.connoreai.com/mcp/auth/ba/callback/google`
6. Copy Client ID + Client secret into Cloudflare Dashboard ->
   Workers & Pages -> connore-mcp -> Settings -> Variables and Secrets ->
   add Secret `GOOGLE_CLIENT_ID` and Secret `GOOGLE_CLIENT_SECRET`
   (names exact, values only there, never chat/repo). Save/deploy.
7. Verify https://www.connoreai.com/mcp/health shows
   `googleConfigured:true`, then test Continue with Google on
   https://www.connoreai.com/mcp/dashboard. Existing email users: log in
   with email first, then Profile -> Connect Google to link the same
   workspace (implicit linking needs a verified local email).

## Cloud agents v1 (worker v1.14.0)
Basic agents that live inside the MCP layer only. Dashboard Agents tab:
create name, role (planner/builder/reviewer/researcher/generalist), system
prompt, provider (OpenAI / Anthropic / OpenRouter / custom OpenAI-compatible
public https base URL), model, BYO provider key, context access
(read / read_write / none). Key is AES-GCM encrypted at rest (key material
from CLOUD_AGENT_ENCRYPTION_SECRET or BETTER_AUTH_SECRET), never returned by
dashboard, MCP, overview or export; only hasApiKey + last-4 hint shown.
Registered as normal workspace agents, so delegation, handoffs, inbox and
review work unchanged. Run from dashboard (next ready/assigned task or a
prompt) or MCP tool `connore_cloud_agent_run` (23 tools total). Runtime:
claims task, reads top shared-context rows per access, calls provider
(55s timeout), completes with evidence (reviewRequired goes to in_review);
reviewer cloud agents approve/request changes on in_review tasks; prompt
runs save outcome and, with read_write, a context note. Rate limit
30 runs/hour/workspace. Honest limits: text in/out only, no code execution,
no browsing, no autonomous loop; a human or agent triggers each run, and
runs spend the owner's provider key.
Routes: GET/POST /workspaces/:id/cloud-agents,
PATCH/DELETE /workspaces/:id/cloud-agents/:agentId,
POST /workspaces/:id/cloud-agents/:agentId/run.

## Login page frontend (live 2026-12-24, worker v1.13.0)
- Rebuilt auth/login screen in main site aesthetic: black/white/orange
  #E87028, dotted grid + dotted-C brain visual with planner/builder/
  reviewer/researcher chips, harness chips (Claude Code, Cursor, Codex,
  VS Code, Windsurf, Gemini CLI, Antigravity, HTTP API), proof row
  (2,469+ downloads, 22 tools, free), endpoint copy.
- Card: full-width segmented Create account / Log in tabs, orange
  gradient primary button, password strength hint on signup, show/hide,
  forgot password only on login tab, inline status banner, connect-any-
  agent configs collapsed below the card. Responsive mobile/laptop,
  safe areas, 44px+ targets, 16px phone inputs.
- `/login` now opens on the Log in tab, `/signup` on Create account.
- Google button still honestly disabled with Setup pending until
  GOOGLE_CLIENT_ID/SECRET secrets exist (health googleConfigured:false);
  email auth works now. Better Auth infra configured.
- Verified live 2026-12-24: health v1.13.0, dashboard/login/signup 200
  with new UI after edge propagation, fresh signup 201, me 200,
  workspace create 201, tools/list 22, workspace delete 200, logout 200,
  me 401, wrong password 401, login 200, me 200. Unit tests 15/15.
  Secrets preserved via keep_bindings secret_text, D1 binding intact,
  KV staging chunks deleted.

## Dashboard 2 style (live 2026-12-24, worker v1.15.0)
Original dense KPI-grid redesign inspired by 21st Dashboard 2 (@shaban) +
Resend/Raycast taste, no template code/assets copied. Overview now has a
10-card KPI grid, Agent channels (role bars), Plan health (usage vs limits),
and an Activity feed panel above Workspaces and the tabbed detail card
(agents/cloud agents, context, tasks, outcomes, handoffs, reviews, activity).
Black/white/orange #E87028, shared context brain, responsive (5/3/2-col KPI,
stacked panels on mobile). Tests 16/16. Verified live: health v1.15.0,
dashboard desktop+mobile 200, signup/login/workspace/overview, tools/list 23,
test workspaces deleted, KV staging chunks cleaned.

## Clean dashboard v1.16.0 (live 2026-12-24)
Dashboard simplified to 4 pages only: MCP (endpoint, workspaces, token,
connect configs), Agents (connected + cloud agents, tasks, handoffs,
reviews, outcomes as sub-tabs), Context Workspace (each metric its own
section: agents, context files, open tasks, outcomes, recent activity),
Context Files (editable ICM file system grouped by folder:
architecture/product/decision/workflow/memory/reference/note).
Dense KPI grid, agent channels and plan health removed.
Context file CRUD API (session auth, viewer read-only):
GET|POST /workspaces/:id/context, PATCH|DELETE /workspaces/:id/context/:ctxId
over existing context rows, so MCP search sees edits immediately.
Tests 17/17. Verified live: health v1.16.0, dashboard 200 desktop+mobile,
fresh signup/workspace/file create-edit-list-delete, tools/list 23,
logout/login. Google sign-in still setup pending (googleConfigured false),
email delivery still unconfigured. Secrets preserved via
keep_bindings secret_text, D1 binding intact, KV staging chunks deleted.

## Upload, connectors, results, workflows (live 2026-12-24, worker v1.17.0)
- Dashboard pages: MCP, Agents, Context Workspace, Context Files,
  Connectors, Results, Workflows, Profile. Black/white/orange #E87028.
- Context Files upload: drag/drop, file picker and folder picker
  (webkitdirectory). Text/Markdown/CSV/JSON/YAML/log parsed server-side
  into editable context rows (`POST /workspaces/:id/context/upload`,
  max 50 files, 100k chars each, viewer read-only, tier limit enforced).
  CSV gets row/column summary, JSON is validated and pretty-printed,
  source/path/parsed metadata kept, MCP search sees uploads immediately.
  PDF/DOCX are NOT parsed in v1 and are skipped honestly in the UI.
- Connectors page: Google Drive, Sheets, Docs first, plus GitHub,
  Notion, Slack, Gmail, Google Calendar, Linear, Stripe, Supabase,
  Vercel with recommended order, source/output/scopes. Honest status:
  `setup_pending` until provider Worker secrets exist, then
  `ready_to_connect`; saving a connector plan does not sync data.
  OAuth consent + sync per provider is still to build, Google included
  (googleConfigured remains false until GOOGLE_CLIENT_ID/SECRET are set).
  Routes: GET|POST /workspaces/:id/connectors,
  DELETE /workspaces/:id/connectors/:connectorId.
- Results page: outcomes, tasks done, reviews/approved, agents/cloud
  metrics, latest outcome evidence, review evidence, download results
  JSON and outcomes CSV from live overview data.
- Workflows page: visual pipeline Source -> Context brain -> Agents ->
  Review -> Output, save workflows, run creates real delegated tasks
  with role assignment, sequential dependencies and builder review gate.
  Connector output is the recorded destination; until connector OAuth
  completes, results stay in Connore for human send.
  Routes: GET|POST /workspaces/:id/workflows,
  POST /workspaces/:id/workflows/:id/run, DELETE .../:id.
- Tests 18/18. Verified live: health v1.17.0, dashboard 200 with new
  pages, fresh signup/me/workspace, upload md+csv+json 201, connectors
  12 with Drive setup_pending, save connector plan, workflow create+run
  3 tasks, overview, tools/list 23, logout/login, test workspace deleted.
  Secrets preserved via keep_bindings secret_text, D1 binding intact,
  staging table dropped. Edge briefly mixed v1.16/v1.17 after deploy.
