import { betterAuth } from "better-auth";
import { dash } from "@better-auth/infra";
import { hashPassword as baHashPassword, verifyPassword as baVerifyPassword } from "better-auth/crypto";

// Connore MCP — Cloudflare Worker (hosted, multi-agent shared workspace)
// POST /mcp        MCP JSON-RPC (streamable-HTTP style, JSON responses)
// GET  /health     liveness, no auth
// POST /workspaces create workspace (admin bearer), token shown once
// Auth: Authorization: Bearer <workspace token>; only SHA-256 hash stored.
// Storage: D1 (workspaces + generic entities). Billing not wired; tier set
// at creation (free | pro $25/user/mo | enterprise custom pilot).

const VERSION = "1.17.0";
const PROTOCOL = "2025-03-26";
const MAX_BODY = 1_000_000;

export const TIERS = {
  free: { maxAgents: 3, maxContextRows: 500, maxOpenTasks: 50 },
  pro: { maxAgents: 50, maxContextRows: 50000, maxOpenTasks: 5000 },
  enterprise: { maxAgents: 1000, maxContextRows: 500000, maxOpenTasks: 50000 },
};
const CONTEXT_TYPES = ["architecture", "product", "decision", "workflow", "memory", "reference", "note"];
const TASK_STATUSES = ["open", "claimed", "blocked", "in_review", "changes_requested", "done", "failed", "cancelled"];
const AGENT_ROLES = ["planner", "builder", "reviewer", "researcher", "generalist"];
const OPEN_TASK_STATUSES = ["open", "claimed", "blocked", "in_review", "changes_requested"];
const KINDS = ["agents", "context", "tasks", "outcomes", "activity", "messages", "reviews", "connectors", "workflows"];

const now = () => new Date().toISOString();
const newId = (p) => `${p}_${crypto.randomUUID().replaceAll("-", "").slice(0, 20)}`;
async function sha256(s) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(s)));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function newToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return "cnr_" + btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}
const publicWorkspace = (ws) => {
  if (!ws) return null;
  const { tokenHash, _apiKey, ...rest } = ws;
  return { ...rest, limits: TIERS[ws.tier] };
};
const str = (v, name, max = 20000) => {
  if (typeof v !== "string" || !v.trim()) throw new Error(`${name} is required`);
  if (v.length > max) throw new Error(`${name} is too long (max ${max} chars)`);
  return v.trim();
};
const optStr = (v, max = 20000) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
const cleanTags = (v) => (Array.isArray(v) ? v.map((t) => String(t).toLowerCase().slice(0, 64)).slice(0, 20) : []);
// --- Connectors catalog (honest setup state; no fake connected claims) ---
const CONNECTOR_CATALOG = [
  { id:"google-drive", name:"Google Drive", group:"Google", recommended:true, purpose:"Sync selected folders and files into Context Files.", source:"Files and folders", output:"Docs and files", env:["GOOGLE_CLIENT_ID","GOOGLE_CLIENT_SECRET"], scopes:"drive.readonly, drive.file" },
  { id:"google-sheets", name:"Google Sheets", group:"Google", recommended:true, purpose:"Read sheets as context and write agent results back to a sheet.", source:"Rows and tables", output:"Result rows", env:["GOOGLE_CLIENT_ID","GOOGLE_CLIENT_SECRET"], scopes:"spreadsheets" },
  { id:"google-docs", name:"Google Docs", group:"Google", recommended:true, purpose:"Import docs into the brain and publish reviewed outputs as docs.", source:"Documents", output:"Reviewed documents", env:["GOOGLE_CLIENT_ID","GOOGLE_CLIENT_SECRET"], scopes:"documents, drive.file" },
  { id:"github", name:"GitHub", group:"Build", recommended:true, purpose:"Repo context, issues and pull requests for builder and reviewer agents.", source:"Repos, issues, PRs", output:"PRs and comments", env:["GITHUB_CLIENT_ID","GITHUB_CLIENT_SECRET"], scopes:"repo, read:org" },
  { id:"notion", name:"Notion", group:"Knowledge", recommended:true, purpose:"Pages and databases as shared context.", source:"Pages and databases", output:"Pages", env:["NOTION_CLIENT_ID","NOTION_CLIENT_SECRET"], scopes:"read/write content" },
  { id:"slack", name:"Slack", group:"Comms", recommended:true, purpose:"Channel context, handoff alerts and result posts.", source:"Channels", output:"Messages", env:["SLACK_CLIENT_ID","SLACK_CLIENT_SECRET"], scopes:"channels:read, chat:write" },
  { id:"gmail", name:"Gmail", group:"Google", recommended:false, purpose:"Selected threads as context and drafted follow-ups.", source:"Threads", output:"Drafts", env:["GOOGLE_CLIENT_ID","GOOGLE_CLIENT_SECRET"], scopes:"gmail.readonly, gmail.compose" },
  { id:"google-calendar", name:"Google Calendar", group:"Google", recommended:false, purpose:"Meetings and deadlines agents should plan around.", source:"Events", output:"Events", env:["GOOGLE_CLIENT_ID","GOOGLE_CLIENT_SECRET"], scopes:"calendar.events" },
  { id:"linear", name:"Linear", group:"Build", recommended:true, purpose:"Issues become delegated tasks with review evidence.", source:"Issues", output:"Issue updates", env:["LINEAR_CLIENT_ID","LINEAR_CLIENT_SECRET"], scopes:"read, write" },
  { id:"stripe", name:"Stripe", group:"Business", recommended:false, purpose:"Customers, payments and revenue outcomes for agent workflows.", source:"Customers and payments", output:"Reports", env:["STRIPE_SECRET_KEY"], scopes:"restricted API key" },
  { id:"supabase", name:"Supabase", group:"Data", recommended:true, purpose:"Tables and project data agents can read and update with guardrails.", source:"Tables", output:"Rows", env:["SUPABASE_URL","SUPABASE_SERVICE_ROLE_KEY"], scopes:"project API" },
  { id:"vercel", name:"Vercel", group:"Build", recommended:false, purpose:"Deployments and logs for builder and reviewer verification.", source:"Deployments and logs", output:"Deploy checks", env:["VERCEL_TOKEN"], scopes:"project token" },
];
function connectorCatalog(env, saved=[]) {
  return CONNECTOR_CATALOG.map(c => {
    const configured = c.env.every(k => Boolean(env[k]));
    const rec = saved.find(x => x.connectorId === c.id && !x.archivedAt);
    return { ...c, configured, saved: Boolean(rec), recordId: rec?.id || null,
      status: rec?.status || (configured ? "ready_to_connect" : "setup_pending"),
      note: configured ? "Credentials exist on the Worker. OAuth consent and sync still need to be completed per provider before data flows."
        : `Setup pending: add ${c.env.join(" + ")} as Worker secrets, then complete provider OAuth. No data is syncing yet.` };
  });
}
const UPLOAD_EXTS = ["txt","md","markdown","csv","json","log","yaml","yml"];
function parseUploadedFile(f, fallbackType) {
  const name = str(f?.name, "file name", 300);
  const path = optStr(f?.path, 500) || name;
  const ext = name.toLowerCase().split(".").pop();
  if (!UPLOAD_EXTS.includes(ext)) throw new Error(`${name}: only text, Markdown, CSV, JSON, YAML and log files are supported in upload v1`);
  let body = str(f?.content, `${name} content`, 100000);
  let parsed = ext;
  if (ext === "json") { try { body = JSON.stringify(JSON.parse(body), null, 2); } catch { throw new Error(`${name}: invalid JSON`); } }
  if (ext === "csv") {
    const lines = body.split(/\r?\n/).filter(Boolean);
    if (!lines.length) throw new Error(`${name}: empty CSV`);
    parsed = `csv, ${Math.max(0, lines.length - 1)} data rows, columns: ${lines[0].slice(0, 500)}`;
    body = `CSV upload: ${name}\n${parsed}\n\n${body}`;
  }
  const type = CONTEXT_TYPES.includes(f?.type) ? f.type : (CONTEXT_TYPES.includes(fallbackType) ? fallbackType : "reference");
  const title = name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim().slice(0, 300) || name;
  return { name, path, ext, parsed, type, title, body,
    tags: cleanTags([...(Array.isArray(f?.tags) ? f.tags : []), "upload", ext]) };
}


// --- Cloud agents (basic agents inside the MCP layer) ---------------------
// A cloud agent is a normal workspace agent (kind "agents") with cloud:true,
// a system prompt, model config and a BYO provider key encrypted at rest
// (AES-GCM). The key is never returned by any API/MCP/export surface.
const CLOUD_PROVIDERS = {
  openai: { label: "OpenAI", baseUrl: "https://api.openai.com/v1", kind: "openai" },
  anthropic: { label: "Anthropic", baseUrl: "https://api.anthropic.com/v1", kind: "anthropic" },
  openrouter: { label: "OpenRouter", baseUrl: "https://openrouter.ai/api/v1", kind: "openai" },
  custom: { label: "Custom OpenAI-compatible", baseUrl: null, kind: "openai" },
};
const publicAgent = (a) => {
  if (!a) return a;
  const { apiKeyEncrypted, ...rest } = a;
  return { ...rest, hasApiKey: Boolean(apiKeyEncrypted) };
};
const caB64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const caUnb64 = (str) => Uint8Array.from(atob(str), (c) => c.charCodeAt(0));
async function cloudKeyMaterial(env, workspaceId, agentId) {
  const secret = env.CLOUD_AGENT_ENCRYPTION_SECRET || env.BETTER_AUTH_SECRET || env.CONNORE_ADMIN_TOKEN;
  if (!secret) throw new Error("cloud agent key encryption is not configured on this deployment");
  const digest = await crypto.subtle.digest("SHA-256",
    new TextEncoder().encode(`connore-cloud-agent:${secret}:${workspaceId}:${agentId}`));
  return crypto.subtle.importKey("raw", digest, "AES-GCM", false, ["encrypt", "decrypt"]);
}
async function encryptApiKey(env, workspaceId, agentId, apiKey) {
  const key = await cloudKeyMaterial(env, workspaceId, agentId);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(apiKey));
  return `v1.${caB64(iv)}.${caB64(ct)}`;
}
async function decryptApiKey(env, agent) {
  if (!agent.apiKeyEncrypted) return null;
  const [, iv, ct] = String(agent.apiKeyEncrypted).split(".");
  const key = await cloudKeyMaterial(env, agent.workspaceId, agent.id);
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: caUnb64(iv) }, key, caUnb64(ct));
  return new TextDecoder().decode(pt);
}
function validateBaseUrl(v) {
  let u;
  try { u = new URL(v); } catch { throw new Error("baseUrl must be a valid https URL"); }
  const host = u.hostname.toLowerCase();
  if (u.protocol !== "https:" || host === "localhost" || host.endsWith(".local") ||
      /^(127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(host) || /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      host === "::1" || host === "metadata.google.internal")
    throw new Error("baseUrl must be a public https URL");
  return u.toString().replace(/\/+$/, "");
}
async function callModel(env, agent, system, userPrompt) {
  const provider = CLOUD_PROVIDERS[agent.provider] || CLOUD_PROVIDERS.openai;
  const baseUrl = agent.baseUrl || provider.baseUrl;
  if (!baseUrl) throw new Error("custom provider needs a baseUrl");
  const apiKey = await decryptApiKey(env, agent);
  if (!apiKey) throw new Error("this cloud agent has no provider key yet. Add a BYO key in the dashboard to run it.");
  const model = agent.model || "gpt-4o-mini";
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 55000);
  try {
    let res, text;
    if (provider.kind === "anthropic") {
      res = await fetch(`${baseUrl}/messages`, { method: "POST", signal: ctrl.signal,
        headers: { "content-type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
        body: JSON.stringify({ model, max_tokens: 2048, system, messages: [{ role: "user", content: userPrompt }] }) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(`provider error ${res.status}: ${String(d.error?.message || "request failed").slice(0, 300)}`);
      text = (d.content || []).filter((c) => c.type === "text").map((c) => c.text).join("\n");
    } else {
      res = await fetch(`${baseUrl}/chat/completions`, { method: "POST", signal: ctrl.signal,
        headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ model, max_tokens: 2048,
          messages: [{ role: "system", content: system }, { role: "user", content: userPrompt }] }) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(`provider error ${res.status}: ${String(d.error?.message || "request failed").slice(0, 300)}`);
      text = d.choices?.[0]?.message?.content || "";
    }
    if (!String(text).trim()) throw new Error("provider returned an empty response");
    return String(text).trim().slice(0, 20000);
  } catch (e) {
    if (e.name === "AbortError") throw new Error("provider timed out after 55s");
    throw e;
  } finally { clearTimeout(timer); }
}

// --- D1 store -------------------------------------------------------------
const schemaReadyDbs = new WeakSet();
async function ensureSchema(db) {
  if (schemaReadyDbs.has(db)) return;
  try { await db.prepare(`ALTER TABLE sessions ADD COLUMN created_at TEXT`).run(); } catch {}
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS workspaces (id TEXT PRIMARY KEY, token_hash TEXT UNIQUE, data TEXT NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS entities (kind TEXT NOT NULL, id TEXT NOT NULL, workspace_id TEXT NOT NULL, data TEXT NOT NULL, updated_at TEXT, PRIMARY KEY (kind, id))`),
    db.prepare(`CREATE INDEX IF NOT EXISTS idx_entities_ws ON entities (workspace_id, kind)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, data TEXT NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires_at TEXT NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS auth_tokens (token_hash TEXT PRIMARY KEY, user_id TEXT, purpose TEXT NOT NULL, expires_at TEXT NOT NULL, used_at TEXT, data TEXT)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS api_keys (id TEXT PRIMARY KEY, workspace_id TEXT NOT NULL, token_hash TEXT UNIQUE NOT NULL, data TEXT NOT NULL)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS idx_api_keys_ws ON api_keys (workspace_id)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS rate_limits (key TEXT PRIMARY KEY, window_start INTEGER NOT NULL, count INTEGER NOT NULL)`),
    // Better Auth tables (prefixed so legacy users/sessions stay intact for
    // rollback + existing-session fallback). Schema matches better-auth
    // 1.7.x getMigrations output for the D1 dialect.
    db.prepare(`CREATE TABLE IF NOT EXISTS "ba_users" ("id" text not null primary key, "name" text not null, "email" text not null unique, "emailVerified" integer not null, "image" text, "createdAt" date not null, "updatedAt" date not null)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS "ba_sessions" ("id" text not null primary key, "expiresAt" date not null, "token" text not null unique, "createdAt" date not null, "updatedAt" date not null, "ipAddress" text, "userAgent" text, "userId" text not null references "ba_users" ("id") on delete cascade)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS "ba_accounts" ("id" text not null primary key, "accountId" text not null, "providerId" text not null, "userId" text not null references "ba_users" ("id") on delete cascade, "accessToken" text, "refreshToken" text, "idToken" text, "accessTokenExpiresAt" date, "refreshTokenExpiresAt" date, "scope" text, "password" text, "createdAt" date not null, "updatedAt" date not null)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS "ba_verifications" ("id" text not null primary key, "identifier" text not null, "value" text not null, "expiresAt" date not null, "createdAt" date not null, "updatedAt" date not null)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS "ba_sessions_userId_idx" ON "ba_sessions" ("userId")`),
    db.prepare(`CREATE INDEX IF NOT EXISTS "ba_accounts_userId_idx" ON "ba_accounts" ("userId")`),
    db.prepare(`CREATE INDEX IF NOT EXISTS "ba_verifications_identifier_idx" ON "ba_verifications" ("identifier")`),
  ]);
  schemaReadyDbs.add(db);
}
async function workspaceByToken(db, token) {
  if (!token) return null;
  const hash = await sha256(token);
  const row = await db.prepare(`SELECT data FROM workspaces WHERE token_hash = ?`).bind(hash).first();
  if (row) return JSON.parse(row.data);
  // Per-agent API keys: same bearer slot, scoped + revocable, workspace
  // master token keeps working unchanged.
  try {
    const keyRow = await db.prepare(`SELECT data FROM api_keys WHERE token_hash = ?`).bind(hash).first();
    if (!keyRow) return null;
    const key = JSON.parse(keyRow.data);
    if (key.revokedAt) return null;
    const wsRow = await db.prepare(`SELECT data FROM workspaces WHERE id = ?`).bind(key.workspaceId).first();
    if (!wsRow) return null;
    const ws = JSON.parse(wsRow.data);
    ws._apiKey = { id: key.id, name: key.name, agentName: key.agentName || null, scopes: key.scopes || ["write"] };
    key.lastUsedAt = now();
    await db.prepare(`UPDATE api_keys SET data = ? WHERE id = ?`).bind(JSON.stringify(key), key.id).run();
    return ws;
  } catch { return null; }
}
async function saveWorkspace(db, ws) {
  await db.prepare(`INSERT INTO workspaces (id, token_hash, data) VALUES (?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET token_hash = excluded.token_hash, data = excluded.data`)
    .bind(ws.id, ws.tokenHash, JSON.stringify(ws)).run();
}
async function loadDb(db, workspaceId) {
  const { results } = await db.prepare(`SELECT kind, data FROM entities WHERE workspace_id = ?`).bind(workspaceId).all();
  const out = { agents: [], context: [], tasks: [], outcomes: [], activity: [], messages: [], reviews: [], connectors: [], workflows: [] };
  for (const r of results || []) if (out[r.kind]) out[r.kind].push(JSON.parse(r.data));
  out.activity.sort((a, b) => a.at.localeCompare(b.at));
  out.messages.sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  out.reviews.sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  return out;
}
const upsertStmt = (db, kind, obj) =>
  db.prepare(`INSERT INTO entities (kind, id, workspace_id, data, updated_at) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(kind, id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`)
    .bind(kind, obj.id, obj.workspaceId, JSON.stringify(obj), now());
async function persist(db, writes) {
  if (!writes.length) return;
  await db.batch(writes.map(([kind, obj]) => upsertStmt(db, kind, obj)));
}
function activityEntry(workspaceId, actor, action, detail = {}) {
  return { id: newId("act"), workspaceId, actor, action, detail, at: now() };
}

function assertLimit(data, workspace, kind) {
  const limits = TIERS[workspace.tier];
  const counts = {
    agents: data.agents.length,
    context: data.context.filter((c) => !c.archivedAt).length,
    openTasks: data.tasks.filter((t) => OPEN_TASK_STATUSES.includes(t.status)).length,
  };
  const max = { agents: limits.maxAgents, context: limits.maxContextRows, openTasks: limits.maxOpenTasks }[kind];
  if (counts[kind] >= max)
    throw new Error(`${workspace.tier} tier limit reached for ${kind} (${max}). Upgrade to Pro ($25/user/month) or Enterprise.`);
}
const findAgent = (data, ref) =>
  !ref ? null : data.agents.find((a) => a.id === ref || a.name.toLowerCase() === String(ref).toLowerCase()) || null;
const normRole = (v) => { const r = String(v || "").trim().toLowerCase(); return AGENT_ROLES.includes(r) ? r : (r || null); };
const agentByRole = (data, role) => data.agents.filter((a) => a.role === role)
  .sort((a, b) => String(b.lastSeenAt || "").localeCompare(String(a.lastSeenAt || "")))[0] || null;
function dependencyState(data, task) {
  const deps = Array.isArray(task.dependsOn) ? task.dependsOn : [];
  const blockedBy = deps.map((id) => data.tasks.find((t) => t.id === id))
    .filter((t) => !t || t.status !== "done")
    .map((t) => t ? { id: t.id, title: t.title, status: t.status } : { id: "missing", title: "missing dependency", status: "missing" });
  return { ready: blockedBy.length === 0, blockedBy };
}
const enrichTask = (data, task) => ({ ...task, ...dependencyState(data, task) });
function makeMessage(workspaceId, { from, toAgent = null, toRole = null, type = "message", subject = null, body, taskId = null, contextIds = [] }) {
  return { id: newId("msg"), workspaceId, from: from || "agent",
    toAgentId: toAgent?.id ?? null, toAgentName: toAgent?.name ?? null, toRole: toRole || null,
    broadcast: !toAgent && !toRole, type, subject: subject || null, body, taskId: taskId || null,
    contextIds: Array.isArray(contextIds) ? contextIds.map(String).slice(0, 50) : [],
    readBy: [], createdAt: now() };
}
function resolveRecipient(data, args) {
  const to = args.to || args.toAgent || args.recipient;
  const toRole = normRole(args.toRole || args.role);
  if (to && to !== "broadcast" && to !== "all") {
    const agent = findAgent(data, to);
    if (!agent) throw new Error(`recipient agent not found: ${to}. Register it first with connore_agent_register.`);
    return { toAgent: agent, toRole: null };
  }
  if (toRole && AGENT_ROLES.includes(toRole)) return { toAgent: null, toRole };
  if (to === "broadcast" || to === "all") return { toAgent: null, toRole: null };
  throw new Error("message needs to (agent name/id), toRole (planner|builder|reviewer|researcher), or to=broadcast");
}

function scoreRow(row, terms) {
  const title = row.title.toLowerCase(), body = row.body.toLowerCase();
  let s = 0;
  for (const t of terms) {
    if (title.includes(t)) s += 8;
    if (row.tags.some((tag) => tag.includes(t))) s += 5;
    if (row.type === t) s += 4;
    s += Math.min(5, body.split(t).length - 1);
  }
  if (["architecture", "product", "decision"].includes(row.type)) s *= 1.25;
  return s;
}

// Each tool: run(args, ctx) -> { result, writes?: [[kind, obj], ...] }
export const tools = [
  {
    name: "connore_workspace_info",
    description: "Show this shared workspace: name, tier, limits, and counts of agents, context rows, tasks and outcomes. Call first to orient.",
    inputSchema: { type: "object", properties: {} },
    async run(_a, { data, workspace }) {
      return { result: {
        workspace: publicWorkspace(workspace),
        counts: {
          agents: data.agents.length,
          contextRows: data.context.filter((c) => !c.archivedAt).length,
          openTasks: data.tasks.filter((t) => OPEN_TASK_STATUSES.includes(t.status)).length,
          blockedTasks: data.tasks.filter((t) => OPEN_TASK_STATUSES.includes(t.status) && !dependencyState(data, t).ready).length,
          inReviewTasks: data.tasks.filter((t) => t.status === "in_review").length,
          doneTasks: data.tasks.filter((t) => t.status === "done").length,
          outcomes: data.outcomes.length,
          messages: data.messages.length,
          reviews: data.reviews.length,
        },
        roles: Object.fromEntries(AGENT_ROLES.map((r) => [r, data.agents.filter((a) => a.role === r).map((a) => a.name)])),
      } };
    },
  },
  {
    name: "connore_agent_register",
    description: "Register yourself as an agent in this shared workspace (or update your registration). Pick a multi-agent role: planner (breaks work down and delegates), builder (claims and ships), reviewer (verifies evidence before done), researcher (gathers context), or generalist. Use a stable name, e.g. claude-planner, codex-builder, cursor-reviewer. Returns your agent id for task claiming.",
    inputSchema: { type: "object", properties: {
      name: { type: "string" }, role: { type: "string", enum: AGENT_ROLES }, harness: { type: "string" },
      capabilities: { type: "array", items: { type: "string" } },
    }, required: ["name"] },
    async run(args, { data, workspace }) {
      const name = str(args.name, "name", 120);
      let agent = findAgent(data, name);
      const writes = [];
      if (!agent) {
        assertLimit(data, workspace, "agents");
        agent = { id: newId("agt"), workspaceId: workspace.id, name, createdAt: now() };
        writes.push(["activity", activityEntry(workspace.id, name, "agent.registered", { agentId: agent.id })]);
      }
      if (agent.cloud) { agent.lastSeenAt = now(); writes.push(["agents", agent]);
        return { result: publicAgent(agent), writes }; }
      agent.role = normRole(args.role) ?? agent.role ?? "generalist";
      agent.harness = optStr(args.harness, 60) ?? agent.harness ?? null;
      agent.capabilities = Array.isArray(args.capabilities) ? args.capabilities.map(String).slice(0, 30) : agent.capabilities || [];
      agent.status = "active"; agent.lastSeenAt = now();
      writes.push(["agents", agent]);
      return { result: publicAgent(agent), writes };
    },
  },
  {
    name: "connore_agent_list",
    description: "List agents registered in this workspace with multi-agent role (planner/builder/reviewer/researcher/generalist), harness, capabilities and last-seen time.",
    inputSchema: { type: "object", properties: {} },
    async run(_a, { data }) { return { result: data.agents.map(publicAgent) }; },
  },
  {
    name: "connore_search",
    description: "Search the shared workspace context: architecture, product design, decisions, workflows, memory. Use BEFORE building so every agent works from the same brain. Returns ranked rows with ids; fetch full text with connore_get.",
    inputSchema: { type: "object", properties: {
      query: { type: "string" }, type: { type: "string", enum: CONTEXT_TYPES }, limit: { type: "number", default: 8 },
    }, required: ["query"] },
    async run(args, { data }) {
      const terms = str(args.query, "query", 500).toLowerCase().split(/[^a-z0-9]+/).filter((t) => t.length > 1);
      const limit = Math.min(50, Math.max(1, Number(args.limit) || 8));
      return { result: data.context
        .filter((c) => !c.archivedAt && (!args.type || c.type === args.type))
        .map((c) => ({ row: c, score: scoreRow(c, terms) }))
        .filter((h) => h.score > 0).sort((a, b) => b.score - a.score).slice(0, limit)
        .map(({ row, score }) => ({ id: row.id, type: row.type, title: row.title, tags: row.tags,
          score: Math.round(score * 10) / 10, updatedAt: row.updatedAt, author: row.author, preview: row.body.slice(0, 280) })) };
    },
  },
  {
    name: "connore_get",
    description: "Read one context row in full by id (from connore_search or connore_context_list).",
    inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] },
    async run(args, { data }) {
      const row = data.context.find((c) => c.id === args.id && !c.archivedAt);
      if (!row) throw new Error("context row not found in this workspace");
      return { result: row };
    },
  },
  {
    name: "connore_save",
    description: "Save shared context every agent in the workspace can search: architecture, product design, decision, workflow, memory, reference or note. Pass id to update an existing row instead of creating a duplicate.",
    inputSchema: { type: "object", properties: {
      id: { type: "string" }, type: { type: "string", enum: CONTEXT_TYPES, default: "memory" },
      title: { type: "string" }, body: { type: "string" },
      tags: { type: "array", items: { type: "string" } }, author: { type: "string" },
    }, required: ["title", "body"] },
    async run(args, { data, workspace }) {
      const type = args.type || "memory";
      if (!CONTEXT_TYPES.includes(type)) throw new Error(`type must be one of: ${CONTEXT_TYPES.join(", ")}`);
      const title = str(args.title, "title", 300), body = str(args.body, "body", 100000);
      let row = args.id ? data.context.find((c) => c.id === args.id) : null;
      if (args.id && !row) throw new Error("context row not found in this workspace");
      if (!row) {
        assertLimit(data, workspace, "context");
        row = { id: newId("ctx"), workspaceId: workspace.id, createdAt: now(), version: 0 };
      }
      Object.assign(row, { type, title, body, tags: cleanTags(args.tags),
        author: optStr(args.author, 120) ?? row.author ?? null, updatedAt: now(), version: row.version + 1, archivedAt: null });
      return { result: row, writes: [["context", row],
        ["activity", activityEntry(workspace.id, row.author || "agent", "context.saved", { id: row.id, type, title })]] };
    },
  },
  {
    name: "connore_decision",
    description: "Record a decision with its reasoning so no agent re-litigates it. Shortcut for connore_save with type=decision.",
    inputSchema: { type: "object", properties: {
      title: { type: "string" }, decision: { type: "string" }, reasoning: { type: "string" },
      author: { type: "string" }, tags: { type: "array", items: { type: "string" } },
    }, required: ["title", "decision"] },
    async run(args, ctx) {
      const save = tools.find((t) => t.name === "connore_save");
      return save.run({ type: "decision", title: args.title, author: args.author, tags: args.tags,
        body: `Decision: ${str(args.decision, "decision")}${args.reasoning ? `\n\nReasoning: ${args.reasoning}` : ""}` }, ctx);
    },
  },
  {
    name: "connore_context_list",
    description: "List context rows in this workspace, newest first, optionally filtered by type. Titles and previews only.",
    inputSchema: { type: "object", properties: {
      type: { type: "string", enum: CONTEXT_TYPES }, limit: { type: "number", default: 30 } } },
    async run(args, { data }) {
      const limit = Math.min(200, Math.max(1, Number(args.limit) || 30));
      return { result: data.context.filter((c) => !c.archivedAt && (!args.type || c.type === args.type))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, limit)
        .map((c) => ({ id: c.id, type: c.type, title: c.title, tags: c.tags, author: c.author, updatedAt: c.updatedAt, preview: c.body.slice(0, 200) })) };
    },
  },
  {
    name: "connore_task_create",
    description: "Create a task in the shared workspace, optionally assigned to an agent by name/id or delegated to a role (planner/builder/reviewer/researcher). Add dependsOn task ids: the task stays blocked until every dependency is done and verified. Add acceptanceCriteria and a reviewer (or reviewRequired) so completion goes to in_review instead of done until a reviewer approves the evidence.",
    inputSchema: { type: "object", properties: {
      title: { type: "string" }, description: { type: "string" }, assignee: { type: "string" },
      assigneeRole: { type: "string", enum: AGENT_ROLES }, requiredRole: { type: "string", enum: AGENT_ROLES },
      createdBy: { type: "string" }, delegatedBy: { type: "string" },
      priority: { type: "string", enum: ["low", "normal", "high", "urgent"], default: "normal" },
      contextIds: { type: "array", items: { type: "string" } },
      dependsOn: { type: "array", items: { type: "string" } },
      acceptanceCriteria: { type: "string" }, reviewer: { type: "string" },
      reviewRequired: { type: "boolean" }, parentTaskId: { type: "string" }, planId: { type: "string" },
    }, required: ["title"] },
    async run(args, { data, workspace }) {
      const title = str(args.title, "title", 300);
      assertLimit(data, workspace, "openTasks");
      const requiredRole = normRole(args.requiredRole || args.assigneeRole);
      let assignee = args.assignee ? findAgent(data, args.assignee) : null;
      if (args.assignee && !assignee) throw new Error(`assignee agent not found: ${args.assignee}. Register it first with connore_agent_register.`);
      if (!assignee && requiredRole && AGENT_ROLES.includes(requiredRole)) assignee = agentByRole(data, requiredRole);
      const dependsOn = Array.isArray(args.dependsOn) ? [...new Set(args.dependsOn.map(String))].slice(0, 50) : [];
      for (const depId of dependsOn) if (!data.tasks.some((t) => t.id === depId)) throw new Error(`dependency task not found: ${depId}`);
      const reviewerAgent = args.reviewer ? findAgent(data, args.reviewer) : null;
      if (args.reviewer && !reviewerAgent && !AGENT_ROLES.includes(normRole(args.reviewer)))
        throw new Error(`reviewer agent not found: ${args.reviewer}. Register it first, or pass reviewer=reviewer for any reviewer-role agent.`);
      const task = { id: newId("tsk"), workspaceId: workspace.id, title,
        description: optStr(args.description, 20000) || "", status: assignee ? "claimed" : "open",
        assigneeId: assignee?.id ?? null, assigneeName: assignee?.name ?? null,
        requiredRole: AGENT_ROLES.includes(requiredRole) ? requiredRole : null,
        createdBy: optStr(args.createdBy, 120), delegatedBy: optStr(args.delegatedBy, 120) || optStr(args.createdBy, 120),
        priority: args.priority || "normal",
        contextIds: Array.isArray(args.contextIds) ? args.contextIds.map(String).slice(0, 50) : [],
        dependsOn, acceptanceCriteria: optStr(args.acceptanceCriteria, 20000),
        reviewerId: reviewerAgent?.id ?? null, reviewerName: reviewerAgent?.name ?? (normRole(args.reviewer) === "reviewer" ? null : null),
        reviewerRole: reviewerAgent ? (reviewerAgent.role || "reviewer") : (args.reviewRequired || args.reviewer ? "reviewer" : null),
        reviewRequired: Boolean(args.reviewRequired || args.reviewer),
        parentTaskId: optStr(args.parentTaskId, 120), planId: optStr(args.planId, 120),
        reviewStatus: null, reviewFeedback: null,
        createdAt: now(), updatedAt: now(), claimedAt: assignee ? now() : null, completedAt: null, result: null };
      const writes = [["tasks", task],
        ["activity", activityEntry(workspace.id, task.createdBy || "agent", "task.created",
          { id: task.id, title, assignee: task.assigneeName, requiredRole: task.requiredRole, dependsOn })]];
      if (assignee && task.delegatedBy && task.delegatedBy !== assignee.name) {
        const msg = makeMessage(workspace.id, { from: task.delegatedBy, toAgent: assignee, type: "delegation",
          subject: `Delegated: ${title}`, taskId: task.id, contextIds: task.contextIds,
          body: `${task.delegatedBy} delegated this task to you.${task.description ? "\n\n" + task.description : ""}${task.acceptanceCriteria ? "\n\nAcceptance criteria: " + task.acceptanceCriteria : ""}${dependsOn.length ? "\n\nBlocked until dependencies are done: " + dependsOn.join(", ") : ""}` });
        writes.push(["messages", msg]);
      }
      return { result: enrichTask({ ...data, tasks: [...data.tasks, task] }, task), writes };
    },
  },
  {
    name: "connore_task_list",
    description: "List tasks, optionally filtered by status (open, claimed, blocked, in_review, changes_requested, done, failed, cancelled), assignee name/id, requiredRole, or planId. Each task shows ready/blockedBy from its dependencies. Check ready open tasks for your role before starting new work.",
    inputSchema: { type: "object", properties: {
      status: { type: "string", enum: TASK_STATUSES }, assignee: { type: "string" },
      requiredRole: { type: "string", enum: AGENT_ROLES }, planId: { type: "string" },
      readyOnly: { type: "boolean" }, limit: { type: "number", default: 30 } } },
    async run(args, { data }) {
      const limit = Math.min(200, Math.max(1, Number(args.limit) || 30));
      return { result: data.tasks
        .map((t) => enrichTask(data, t))
        .filter((t) => (!args.status || t.status === args.status || (args.status === "blocked" && OPEN_TASK_STATUSES.includes(t.status) && !t.ready))
          && (!args.assignee || t.assigneeId === args.assignee || t.assigneeName?.toLowerCase() === String(args.assignee).toLowerCase())
          && (!args.requiredRole || t.requiredRole === args.requiredRole)
          && (!args.planId || t.planId === args.planId)
          && (!args.readyOnly || (t.ready && ["open", "changes_requested"].includes(t.status))))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit) };
    },
  },
  {
    name: "connore_task_claim",
    description: "Claim a ready open task so no other agent duplicates the work. Fails if dependencies are not done yet, if the task needs a different role, or if already claimed by someone else. Also used to reclaim a task after a reviewer requested changes.",
    inputSchema: { type: "object", properties: {
      taskId: { type: "string" }, agent: { type: "string" }, force: { type: "boolean" } }, required: ["taskId", "agent"] },
    async run(args, { data, workspace, db }) {
      const task = data.tasks.find((t) => t.id === args.taskId);
      if (!task) throw new Error("task not found in this workspace");
      const agent = findAgent(data, args.agent);
      if (!agent) throw new Error(`agent not found: ${args.agent}. Register first with connore_agent_register.`);
      if (task.status === "claimed" && task.assigneeId !== agent.id) throw new Error(`task already claimed by ${task.assigneeName}`);
      if (!["open", "claimed", "changes_requested"].includes(task.status)) throw new Error(`task is ${task.status}, cannot claim`);
      const dep = dependencyState(data, task);
      if (!dep.ready) throw new Error(`task is blocked by unfinished dependencies: ${dep.blockedBy.map((b) => `${b.title} (${b.status})`).join(", ")}`);
      if (!args.force && task.requiredRole && agent.role && agent.role !== task.requiredRole && agent.role !== "generalist")
        throw new Error(`task requires role ${task.requiredRole}; ${agent.name} is registered as ${agent.role}. Pass force=true only if you are covering that role.`);
      task.status = "claimed"; task.assigneeId = agent.id; task.assigneeName = agent.name;
      task.claimedAt = now(); task.updatedAt = now(); agent.lastSeenAt = now();
      // Conditional update: only succeeds if still open or already ours (race-safe claim).
      const res = await db.prepare(`UPDATE entities SET data = ?, updated_at = ? WHERE kind = 'tasks' AND id = ? AND workspace_id = ?
          AND json_extract(data, '$.status') IN ('open', 'claimed', 'changes_requested')
          AND (json_extract(data, '$.assigneeId') IS NULL OR json_extract(data, '$.assigneeId') = ?)`)
        .bind(JSON.stringify(task), now(), task.id, workspace.id, agent.id).run();
      if (!res.meta || res.meta.changes !== 1) throw new Error("task was just claimed by another agent");
      return { result: task, writes: [["agents", agent],
        ["activity", activityEntry(workspace.id, agent.name, "task.claimed", { id: task.id, title: task.title })]] };
    },
  },
  {
    name: "connore_task_complete",
    description: "Complete a claimed task with a result summary and evidence (files changed, tests, links). If the task has a reviewer or reviewRequired, it moves to in_review and the reviewer is messaged; it only becomes done after connore_task_review approves. Without review it completes as done and records an outcome with evidence.",
    inputSchema: { type: "object", properties: {
      taskId: { type: "string" }, agent: { type: "string" }, result: { type: "string" },
      evidence: { type: "string" }, verdict: { type: "string", enum: ["worked", "partial", "failed"], default: "worked" },
    }, required: ["taskId", "result"] },
    async run(args, { data, workspace }) {
      const result = str(args.result, "result", 20000);
      const task = data.tasks.find((t) => t.id === args.taskId);
      if (!task) throw new Error("task not found in this workspace");
      if (task.status === "done") throw new Error("task already done");
      if (task.status === "in_review") throw new Error("task is already in_review; a reviewer must approve or request changes with connore_task_review");
      const agent = args.agent ? findAgent(data, args.agent) : null;
      task.result = result; task.evidence = optStr(args.evidence, 20000);
      task.updatedAt = now();
      const writes = [];
      if (agent) { task.assigneeId = agent.id; task.assigneeName = agent.name; agent.lastSeenAt = now(); writes.push(["agents", agent]); }
      const needsReview = task.reviewRequired && args.verdict !== "failed";
      if (needsReview) {
        task.status = "in_review"; task.reviewStatus = "pending"; task.completedAt = null;
        writes.push(["tasks", task]);
        const reviewerAgent = task.reviewerId ? data.agents.find((a) => a.id === task.reviewerId) : agentByRole(data, "reviewer");
        if (reviewerAgent && !task.reviewerId) { task.reviewerId = reviewerAgent.id; task.reviewerName = reviewerAgent.name; }
        const msg = makeMessage(workspace.id, { from: task.assigneeName || "agent",
          toAgent: reviewerAgent || null, toRole: reviewerAgent ? null : "reviewer", type: "review_request",
          subject: `Review needed: ${task.title}`, taskId: task.id,
          body: `${task.assigneeName || "An agent"} finished "${task.title}" and needs verification before it counts as done.\n\nResult: ${result}${task.evidence ? "\n\nEvidence: " + task.evidence : ""}${task.acceptanceCriteria ? "\n\nAcceptance criteria: " + task.acceptanceCriteria : ""}\n\nApprove or request changes with connore_task_review.` });
        writes.push(["messages", msg],
          ["activity", activityEntry(workspace.id, task.assigneeName || "agent", "task.in_review", { id: task.id, reviewer: task.reviewerName || "reviewer role" })]);
        return { result: { task: enrichTask(data, task), outcome: null, reviewRequested: true,
          note: "Task is in_review, not done. A reviewer approves with connore_task_review; dependents stay blocked until then." }, writes };
      }
      task.status = args.verdict === "failed" ? "failed" : "done";
      task.completedAt = now();
      writes.push(["tasks", task]);
      const outcome = { id: newId("out"), workspaceId: workspace.id, taskId: task.id, agentName: task.assigneeName,
        verdict: args.verdict || "worked", summary: result, evidence: task.evidence, createdAt: now() };
      writes.push(["outcomes", outcome],
        ["activity", activityEntry(workspace.id, task.assigneeName || "agent", "task.completed", { id: task.id, verdict: outcome.verdict })]);
      return { result: { task: enrichTask(data, task), outcome }, writes };
    },
  },
  {
    name: "connore_task_release",
    description: "Release a claimed task back to open (you are blocked or handing off), with an optional note saved on the task.",
    inputSchema: { type: "object", properties: {
      taskId: { type: "string" }, agent: { type: "string" }, note: { type: "string" } }, required: ["taskId"] },
    async run(args, { data, workspace }) {
      const task = data.tasks.find((t) => t.id === args.taskId);
      if (!task) throw new Error("task not found in this workspace");
      if (task.status !== "claimed") throw new Error(`task is ${task.status}, only claimed tasks can be released`);
      task.status = "open"; task.assigneeId = null; task.assigneeName = null; task.claimedAt = null; task.updatedAt = now();
      if (args.note) task.description += `\n\nHandoff note (${now().slice(0, 10)}): ${optStr(args.note, 5000)}`;
      return { result: task, writes: [["tasks", task],
        ["activity", activityEntry(workspace.id, optStr(args.agent, 120) || "agent", "task.released", { id: task.id })]] };
    },
  },
  {
    name: "connore_outcome_log",
    description: "Log an outcome not tied to a task: what was tried, verdict worked/partial/failed, and evidence. This is the learning loop every agent reads before repeating a mistake.",
    inputSchema: { type: "object", properties: {
      summary: { type: "string" }, verdict: { type: "string", enum: ["worked", "partial", "failed"] },
      evidence: { type: "string" }, agent: { type: "string" }, taskId: { type: "string" },
    }, required: ["summary", "verdict"] },
    async run(args, { workspace }) {
      if (!["worked", "partial", "failed"].includes(args.verdict)) throw new Error("verdict must be worked, partial or failed");
      const outcome = { id: newId("out"), workspaceId: workspace.id, taskId: optStr(args.taskId, 120),
        agentName: optStr(args.agent, 120), verdict: args.verdict,
        summary: str(args.summary, "summary", 20000), evidence: optStr(args.evidence, 20000), createdAt: now() };
      return { result: outcome, writes: [["outcomes", outcome],
        ["activity", activityEntry(workspace.id, outcome.agentName || "agent", "outcome.logged", { verdict: outcome.verdict })]] };
    },
  },

  {
    name: "connore_delegate",
    description: "Delegate work from one agent to another agent or role. Planner-friendly shortcut for task_create with assignment, dependencies, acceptance criteria and review. The assignee gets a delegation message in their inbox. If no agent with that role is registered yet, the task stays open for that role to claim.",
    inputSchema: { type: "object", properties: {
      from: { type: "string" }, to: { type: "string" }, toRole: { type: "string", enum: AGENT_ROLES },
      title: { type: "string" }, description: { type: "string" },
      dependsOn: { type: "array", items: { type: "string" } },
      acceptanceCriteria: { type: "string" }, reviewer: { type: "string" }, reviewRequired: { type: "boolean" },
      priority: { type: "string", enum: ["low", "normal", "high", "urgent"], default: "normal" },
      contextIds: { type: "array", items: { type: "string" } }, planId: { type: "string" },
    }, required: ["title"] },
    async run(args, ctx) {
      const create = tools.find((t) => t.name === "connore_task_create");
      return create.run({ title: args.title, description: args.description,
        assignee: args.to, assigneeRole: args.toRole, requiredRole: args.toRole,
        createdBy: args.from, delegatedBy: args.from, dependsOn: args.dependsOn,
        acceptanceCriteria: args.acceptanceCriteria, reviewer: args.reviewer,
        reviewRequired: args.reviewRequired, priority: args.priority,
        contextIds: args.contextIds, planId: args.planId }, ctx);
    },
  },
  {
    name: "connore_plan_create",
    description: "Create a multi-agent plan in one call: a shared plan row plus delegated tasks with dependencies between them. Each step has a key; dependsOnKeys reference earlier step keys, so builders stay blocked until research/planning steps are done and verified. Assign steps by agent name or role (planner/builder/reviewer/researcher), set acceptanceCriteria and reviewRequired per step.",
    inputSchema: { type: "object", properties: {
      title: { type: "string" }, goal: { type: "string" }, createdBy: { type: "string" },
      steps: { type: "array", items: { type: "object", properties: {
        key: { type: "string" }, title: { type: "string" }, description: { type: "string" },
        assignee: { type: "string" }, assigneeRole: { type: "string", enum: AGENT_ROLES },
        dependsOnKeys: { type: "array", items: { type: "string" } },
        acceptanceCriteria: { type: "string" }, reviewer: { type: "string" }, reviewRequired: { type: "boolean" },
        priority: { type: "string", enum: ["low", "normal", "high", "urgent"] },
        contextIds: { type: "array", items: { type: "string" } },
      }, required: ["key", "title"] } },
    }, required: ["title", "steps"] },
    async run(args, { data, workspace }) {
      const title = str(args.title, "title", 300);
      const steps = Array.isArray(args.steps) ? args.steps.slice(0, 50) : [];
      if (!steps.length) throw new Error("steps must contain at least one task");
      const keys = new Set();
      for (const st of steps) {
        if (!st.key || keys.has(st.key)) throw new Error(`each step needs a unique key (bad key: ${st.key})`);
        keys.add(st.key);
        for (const dep of st.dependsOnKeys || []) if (!keys.has(dep) && dep !== st.key)
          throw new Error(`step ${st.key} depends on unknown or later step key: ${dep}. List steps in dependency order.`);
      }
      const planId = newId("plan");
      const createdBy = optStr(args.createdBy, 120) || "planner";
      const writes = [];
      const planRow = { id: newId("ctx"), workspaceId: workspace.id, type: "workflow",
        title: `Plan: ${title}`, tags: ["plan", "multi-agent"], author: createdBy,
        body: `${args.goal ? "Goal: " + args.goal + "\n\n" : ""}Plan id: ${planId}\nSteps:\n` +
          steps.map((st, i) => `${i + 1}. [${st.key}] ${st.title}${st.assigneeRole ? " (" + st.assigneeRole + ")" : ""}${(st.dependsOnKeys || []).length ? " after " + st.dependsOnKeys.join(", ") : ""}`).join("\n"),
        createdAt: now(), updatedAt: now(), version: 1, archivedAt: null };
      writes.push(["context", planRow]);
      // Build tasks sequentially so dependencies resolve to real ids.
      const create = tools.find((t) => t.name === "connore_task_create");
      const liveData = { ...data, tasks: [...data.tasks], context: [...data.context, planRow] };
      const byKey = {};
      const created = [];
      for (const st of steps) {
        const out = await create.run({ title: st.title, description: st.description,
          assignee: st.assignee, assigneeRole: st.assigneeRole, requiredRole: st.assigneeRole,
          createdBy, delegatedBy: createdBy,
          dependsOn: (st.dependsOnKeys || []).map((k) => byKey[k].id),
          acceptanceCriteria: st.acceptanceCriteria, reviewer: st.reviewer,
          reviewRequired: st.reviewRequired, priority: st.priority,
          contextIds: [...(st.contextIds || []), planRow.id], planId },
          { data: liveData, workspace });
        byKey[st.key] = out.result;
        created.push({ key: st.key, ...out.result });
        liveData.tasks.push(out.result);
        writes.push(...(out.writes || []));
      }
      writes.push(["activity", activityEntry(workspace.id, createdBy, "plan.created", { planId, title, steps: created.length })]);
      return { result: { planId, planContextId: planRow.id, title, goal: optStr(args.goal, 5000), tasks: created }, writes };
    },
  },
  {
    name: "connore_message_send",
    description: "Send a message to another agent, to a role (planner/builder/reviewer/researcher), or broadcast to the whole workspace. Use for questions, updates, blockers and handoff notes. Recipients read with connore_message_list.",
    inputSchema: { type: "object", properties: {
      from: { type: "string" }, to: { type: "string" }, toRole: { type: "string", enum: AGENT_ROLES },
      subject: { type: "string" }, body: { type: "string" }, taskId: { type: "string" },
      type: { type: "string", enum: ["message", "question", "update", "blocker", "handoff", "delegation", "review_request"], default: "message" },
      contextIds: { type: "array", items: { type: "string" } },
    }, required: ["body"] },
    async run(args, { data, workspace }) {
      const { toAgent, toRole } = resolveRecipient(data, args);
      const msg = makeMessage(workspace.id, { from: optStr(args.from, 120) || "agent", toAgent, toRole,
        type: args.type || "message", subject: optStr(args.subject, 300),
        body: str(args.body, "body", 20000), taskId: optStr(args.taskId, 120), contextIds: args.contextIds });
      return { result: msg, writes: [["messages", msg],
        ["activity", activityEntry(workspace.id, msg.from, "message.sent",
          { id: msg.id, to: msg.toAgentName || msg.toRole || "broadcast", type: msg.type, taskId: msg.taskId })]] };
    },
  },
  {
    name: "connore_message_list",
    description: "Read your inbox: messages sent to you by name, to your role, or broadcast. Pass agent (your name) and optionally unreadOnly. Set markRead=true after acting on them so the team can see handoffs landed.",
    inputSchema: { type: "object", properties: {
      agent: { type: "string" }, role: { type: "string", enum: AGENT_ROLES },
      unreadOnly: { type: "boolean" }, taskId: { type: "string" },
      markRead: { type: "boolean" }, limit: { type: "number", default: 30 } } },
    async run(args, { data, workspace }) {
      const me = args.agent ? findAgent(data, args.agent) : null;
      const myRole = normRole(args.role) || me?.role || null;
      const limit = Math.min(200, Math.max(1, Number(args.limit) || 30));
      const mine = data.messages.filter((m) =>
        (m.broadcast || (me && m.toAgentId === me.id) || (myRole && m.toRole === myRole)
          || (!args.agent && !args.role))
        && (!args.taskId || m.taskId === args.taskId)
        && (!args.unreadOnly || !(me && m.readBy.includes(me.id))));
      const page = mine.slice(-limit);
      const writes = [];
      if (args.markRead && me) {
        for (const m of page) if (!m.readBy.includes(me.id)) { m.readBy = [...m.readBy, me.id]; writes.push(["messages", m]); }
        if (writes.length) writes.push(["activity", activityEntry(workspace.id, me.name, "message.read", { count: writes.length })]);
      }
      return { result: page.map((m) => ({ ...m, unread: !(me && m.readBy.includes(me.id)) })), writes };
    },
  },
  {
    name: "connore_handoff",
    description: "Hand a task to another agent or role with context: reassigns the task, attaches a handoff summary and next steps as a message, and logs activity. Use when a researcher finishes discovery for a builder, or a builder is blocked and a planner must re-scope.",
    inputSchema: { type: "object", properties: {
      taskId: { type: "string" }, from: { type: "string" }, to: { type: "string" },
      toRole: { type: "string", enum: AGENT_ROLES }, summary: { type: "string" },
      nextSteps: { type: "string" }, contextIds: { type: "array", items: { type: "string" } },
    }, required: ["taskId", "summary"] },
    async run(args, { data, workspace }) {
      const task = data.tasks.find((t) => t.id === args.taskId);
      if (!task) throw new Error("task not found in this workspace");
      if (["done", "failed", "cancelled"].includes(task.status)) throw new Error(`task is ${task.status}, cannot hand off`);
      const { toAgent, toRole } = resolveRecipient(data, args);
      const recipient = toAgent || (toRole ? agentByRole(data, toRole) : null);
      const from = optStr(args.from, 120) || task.assigneeName || "agent";
      task.assigneeId = recipient?.id ?? null;
      task.assigneeName = recipient?.name ?? null;
      if (toRole) task.requiredRole = toRole;
      task.status = recipient ? "claimed" : "open";
      task.claimedAt = recipient ? now() : null;
      task.updatedAt = now();
      if (Array.isArray(args.contextIds)) task.contextIds = [...new Set([...(task.contextIds || []), ...args.contextIds.map(String)])].slice(0, 50);
      const msg = makeMessage(workspace.id, { from, toAgent: recipient, toRole: recipient ? null : toRole,
        type: "handoff", subject: `Handoff: ${task.title}`, taskId: task.id, contextIds: task.contextIds,
        body: `${from} handed "${task.title}" to ${recipient?.name || toRole || "the team"}.\n\nSummary: ${str(args.summary, "summary", 20000)}${args.nextSteps ? "\n\nNext steps: " + args.nextSteps : ""}${task.acceptanceCriteria ? "\n\nAcceptance criteria: " + task.acceptanceCriteria : ""}` });
      return { result: { task: enrichTask(data, task), message: msg }, writes: [["tasks", task], ["messages", msg],
        ["activity", activityEntry(workspace.id, from, "task.handoff", { id: task.id, to: recipient?.name || toRole || "broadcast" })]] };
    },
  },
  {
    name: "connore_task_review",
    description: "Reviewer verification step. Approve an in_review task only if the evidence meets the acceptance criteria: it becomes done, an outcome is recorded, and dependent tasks unblock. Or request changes with feedback: the task returns to the builder as changes_requested. Every review is stored with reviewer, verdict and evidence.",
    inputSchema: { type: "object", properties: {
      taskId: { type: "string" }, reviewer: { type: "string" },
      verdict: { type: "string", enum: ["approved", "changes_requested", "rejected"] },
      feedback: { type: "string" }, evidence: { type: "string" }, force: { type: "boolean" },
    }, required: ["taskId", "verdict"] },
    async run(args, { data, workspace }) {
      const task = data.tasks.find((t) => t.id === args.taskId);
      if (!task) throw new Error("task not found in this workspace");
      if (!["approved", "changes_requested", "rejected"].includes(args.verdict))
        throw new Error("verdict must be approved, changes_requested or rejected");
      if (task.status !== "in_review")
        throw new Error(`task is ${task.status}, only in_review tasks can be reviewed. Builder completes with connore_task_complete first (reviewRequired tasks land in in_review).`);
      const reviewerAgent = args.reviewer ? findAgent(data, args.reviewer) : null;
      const reviewerName = reviewerAgent?.name || optStr(args.reviewer, 120) || "reviewer";
      if (reviewerAgent && task.assigneeId === reviewerAgent.id && !args.force)
        throw new Error("builder cannot approve their own task; a different reviewer agent must verify");
      const review = { id: newId("rev"), workspaceId: workspace.id, taskId: task.id,
        reviewerId: reviewerAgent?.id ?? null, reviewerName, verdict: args.verdict,
        feedback: optStr(args.feedback, 20000), evidence: optStr(args.evidence, 20000),
        acceptanceCriteria: task.acceptanceCriteria || null, createdAt: now() };
      const writes = [["reviews", review]];
      task.reviewStatus = args.verdict;
      task.reviewFeedback = review.feedback;
      task.reviewerId = reviewerAgent?.id ?? task.reviewerId ?? null;
      task.reviewerName = reviewerName;
      task.updatedAt = now();
      let outcome = null;
      if (args.verdict === "approved") {
        task.status = "done"; task.completedAt = now();
        outcome = { id: newId("out"), workspaceId: workspace.id, taskId: task.id,
          agentName: task.assigneeName, verdict: "worked",
          summary: task.result || task.title,
          evidence: [task.evidence, review.evidence ? `Reviewer (${reviewerName}): ${review.evidence}` : `Verified by ${reviewerName}`].filter(Boolean).join("\n"),
          createdAt: now() };
        writes.push(["outcomes", outcome]);
      } else {
        task.status = args.verdict === "rejected" ? "failed" : "changes_requested";
        task.completedAt = args.verdict === "rejected" ? now() : null;
      }
      writes.push(["tasks", task]);
      const builder = task.assigneeId ? data.agents.find((a) => a.id === task.assigneeId) : null;
      const msg = makeMessage(workspace.id, { from: reviewerName, toAgent: builder,
        toRole: builder ? null : "builder", type: "review_result",
        subject: `${args.verdict === "approved" ? "Approved" : args.verdict === "rejected" ? "Rejected" : "Changes requested"}: ${task.title}`,
        taskId: task.id,
        body: `${reviewerName} reviewed "${task.title}": ${args.verdict}.${review.feedback ? "\n\nFeedback: " + review.feedback : ""}${args.verdict === "changes_requested" ? "\n\nReclaim the task, fix, and complete again for re-review." : ""}` });
      writes.push(["messages", msg],
        ["activity", activityEntry(workspace.id, reviewerName, `task.review_${args.verdict}`, { id: task.id, builder: task.assigneeName })]);
      const unblocked = args.verdict === "approved"
        ? data.tasks.filter((t) => t.id !== task.id && (t.dependsOn || []).includes(task.id)
            && OPEN_TASK_STATUSES.includes(t.status)
            && dependencyState({ ...data, tasks: data.tasks.map((x) => x.id === task.id ? task : x) }, t).ready)
            .map((t) => ({ id: t.id, title: t.title, assigneeName: t.assigneeName, requiredRole: t.requiredRole }))
        : [];
      return { result: { task: enrichTask(data, task), review, outcome, unblocked }, writes };
    },
  },
  {
    name: "connore_orchestration_status",
    description: "Multi-agent control tower: agents by role, task counts by status, ready vs blocked work, tasks waiting in review, unread handoffs, and suggested next actions per role. Optionally scope to one planId.",
    inputSchema: { type: "object", properties: { planId: { type: "string" } } },
    async run(args, { data }) {
      const tasks = data.tasks.filter((t) => !args.planId || t.planId === args.planId).map((t) => enrichTask(data, t));
      const byStatus = {};
      for (const t of tasks) byStatus[t.status] = (byStatus[t.status] || 0) + 1;
      const ready = tasks.filter((t) => t.ready && ["open", "changes_requested"].includes(t.status));
      const blocked = tasks.filter((t) => OPEN_TASK_STATUSES.includes(t.status) && !t.ready);
      const inReview = tasks.filter((t) => t.status === "in_review");
      const nextActions = [];
      for (const t of inReview) nextActions.push({ role: "reviewer", action: "review", taskId: t.id, title: t.title, reviewer: t.reviewerName || "any reviewer" });
      for (const t of ready) nextActions.push({ role: t.requiredRole || "generalist", action: t.status === "changes_requested" ? "fix and resubmit" : "claim", taskId: t.id, title: t.title, assignee: t.assigneeName });
      for (const t of blocked) nextActions.push({ role: "planner", action: "unblock", taskId: t.id, title: t.title, blockedBy: t.blockedBy });
      return { result: {
        planId: args.planId || null,
        agentsByRole: Object.fromEntries(AGENT_ROLES.map((r) => [r, data.agents.filter((a) => a.role === r).map((a) => ({ name: a.name, harness: a.harness, lastSeenAt: a.lastSeenAt }))])),
        tasksByStatus: byStatus,
        ready: ready.map((t) => ({ id: t.id, title: t.title, requiredRole: t.requiredRole, assigneeName: t.assigneeName })),
        blocked: blocked.map((t) => ({ id: t.id, title: t.title, blockedBy: t.blockedBy })),
        inReview: inReview.map((t) => ({ id: t.id, title: t.title, builder: t.assigneeName, reviewer: t.reviewerName })),
        unreadMessages: data.messages.filter((m) => !m.readBy.length).length,
        recentMessages: data.messages.slice(-10).reverse(),
        recentReviews: data.reviews.slice(-10).reverse(),
        nextActions,
      } };
    },
  },
  {
    name: "connore_cloud_agent_run",
    description: "Run a basic cloud agent that lives inside this Connore MCP workspace (created in the dashboard with a BYO model key). Give agent name/id plus a taskId, a prompt, or neither to run its next ready task. It claims the task, reads shared context per its access setting, calls its model, then completes with evidence (reviewRequired tasks go to in_review), or reviews an in_review task if it is the reviewer. Spends the workspace owner's provider key; rate limited.",
    inputSchema: { type: "object", properties: {
      agent: { type: "string" }, taskId: { type: "string" }, prompt: { type: "string" },
    }, required: ["agent"] },
    async run(args, { workspace, env }) {
      const out = await runCloudAgent(env, workspace, args.agent,
        { taskId: optStr(args.taskId, 120), prompt: optStr(args.prompt, 20000), actor: "mcp" });
      return { result: out };
    },
  },
  {
    name: "connore_activity",
    description: "Recent activity in this workspace: who registered, saved context, claimed or completed tasks. Use to see what other agents just did.",
    inputSchema: { type: "object", properties: { limit: { type: "number", default: 30 } } },
    async run(args, { data }) {
      const limit = Math.min(200, Math.max(1, Number(args.limit) || 30));
      return { result: data.activity.slice(-limit).reverse() };
    },
  },
];

// --- Cloud agent runtime (light, inside the MCP layer only) ---------------
async function runCloudAgent(env, workspace, agentRef, { taskId = null, prompt = null, actor = "dashboard" } = {}) {
  const db = env.DB;
  let data = await loadDb(db, workspace.id);
  const agent = findAgent(data, agentRef);
  if (!agent) throw new Error(`agent not found: ${agentRef}`);
  if (!agent.cloud) throw new Error(`${agent.name} is an external MCP agent, not a cloud agent. Create cloud agents in the dashboard Agents tab.`);
  if (agent.enabled === false) throw new Error(`${agent.name} is disabled`);
  if (!agent.apiKeyEncrypted) throw new Error(`${agent.name} has no provider key yet. Add a BYO key in the dashboard to run it.`);
  if (await checkRate(db, `cloudrun:${workspace.id}`, 30, 3600))
    throw new Error("cloud agent run limit reached for this workspace (30/hour). Try again later.");

  let task = null;
  if (taskId) {
    task = data.tasks.find((t) => t.id === taskId);
    if (!task) throw new Error("task not found in this workspace");
  } else if (!prompt) {
    const ready = data.tasks.filter((t) => (["open", "changes_requested"].includes(t.status)
        || (t.status === "claimed" && t.assigneeId === agent.id))
      && dependencyState(data, t).ready
      && (!t.assigneeId || t.assigneeId === agent.id)
      && (!t.requiredRole || t.requiredRole === agent.role || agent.role === "generalist"))
      .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
    task = ready.find((t) => t.assigneeId === agent.id) || ready[0] || null;
    if (!task) throw new Error(`no ready task for ${agent.name} (${agent.role}). Delegate one, or run with a prompt.`);
  }
  const reviewMode = Boolean(task && task.status === "in_review");
  if (reviewMode && agent.role !== "reviewer" && task.reviewerId !== agent.id)
    throw new Error("task is in_review; only a reviewer cloud agent can run it");
  if (task && ["done", "failed", "cancelled"].includes(task.status))
    throw new Error(`task is ${task.status}, cannot run`);

  const runId = newId("run");
  let claimedHere = false;
  if (task && !reviewMode) {
    const claim = tools.find((t) => t.name === "connore_task_claim");
    const out = await claim.run({ taskId: task.id, agent: agent.name }, { db, data, workspace, env });
    await persist(db, out.writes || []);
    claimedHere = true;
    data = await loadDb(db, workspace.id);
    task = data.tasks.find((t) => t.id === task.id);
  }

  const access = agent.contextAccess || "read";
  let contextRows = [];
  if (access !== "none") {
    const terms = `${task?.title || ""} ${prompt || ""}`.toLowerCase().split(/[^a-z0-9]+/).filter((t) => t.length > 2);
    contextRows = data.context.filter((c) => !c.archivedAt)
      .map((c) => ({ c, score: terms.length ? scoreRow(c, terms) : 1 }))
      .sort((a, b) => b.score - a.score).slice(0, 8).map((x) => x.c);
  }
  const inbox = data.messages.filter((m) => m.toAgentId === agent.id || m.toRole === agent.role)
    .filter((m) => !m.readBy.includes(agent.id)).slice(-5);
  const roleBrief = {
    planner: "Break the goal into a clear plan with delegated steps, dependencies and acceptance criteria.",
    builder: "Produce the work product for the task. Be concrete: code, copy or steps the team can use directly.",
    reviewer: "Verify the result against the acceptance criteria using only the evidence given. First line must be exactly VERDICT: APPROVED or VERDICT: CHANGES_REQUESTED, then your reasoning.",
    researcher: "Gather and synthesize the relevant findings, citing the shared context rows you used.",
    generalist: "Complete the task as well as you can.",
  }[agent.role] || "Complete the task as well as you can.";
  const system = [agent.systemPrompt || `You are ${agent.name}, a ${agent.role} agent.`,
    `You run inside Connore, the shared context brain for this agent team. ${roleBrief}`,
    "Your output is saved to the workspace as task evidence/outcome for humans and other agents. No preamble about being an AI."].join("\n\n");
  const userPrompt = [
    task ? `Task: ${task.title}${task.description ? "\n" + task.description : ""}` : `Prompt: ${prompt}`,
    task?.acceptanceCriteria ? `Acceptance criteria: ${task.acceptanceCriteria}` : "",
    reviewMode ? `Builder result: ${task.result || ""}\nBuilder evidence: ${task.evidence || "none"}` : "",
    prompt && task ? `Extra instruction: ${prompt}` : "",
    contextRows.length ? "Shared context:\n" + contextRows.map((c) => `[${c.type}] ${c.title}\n${String(c.body).slice(0, 1500)}`).join("\n---\n") : "",
    inbox.length ? "Unread inbox:\n" + inbox.map((m) => `${m.from}: ${m.subject || ""} ${String(m.body).slice(0, 500)}`).join("\n") : "",
  ].filter(Boolean).join("\n\n");

  let output;
  try {
    output = await callModel(env, agent, system, userPrompt);
  } catch (e) {
    if (claimedHere) {
      try {
        const fresh = await loadDb(db, workspace.id);
        const rel = tools.find((t) => t.name === "connore_task_release");
        const out = await rel.run({ taskId: task.id, agent: agent.name, note: `Cloud run ${runId} failed: ${e.message}` },
          { db, data: fresh, workspace, env });
        await persist(db, out.writes || []);
      } catch {}
    }
    await persist(db, [["activity", activityEntry(workspace.id, agent.name, "cloud_agent.run_failed",
      { runId, taskId: task?.id || null, error: String(e.message).slice(0, 300) })]]);
    throw e;
  }

  data = await loadDb(db, workspace.id);
  const freshAgent = findAgent(data, agent.id) || agent;
  freshAgent.lastSeenAt = now(); freshAgent.lastRunAt = now();
  freshAgent.runCount = (freshAgent.runCount || 0) + 1; freshAgent.status = "active";
  const writes = [["agents", freshAgent],
    ["activity", activityEntry(workspace.id, agent.name, "cloud_agent.ran",
      { runId, taskId: task?.id || null, provider: agent.provider, model: agent.model, actor })]];
  const evidence = `Cloud agent run ${runId} by ${agent.name} (${agent.provider}/${agent.model || "default model"}), context rows used: ${contextRows.map((c) => c.id).join(", ") || "none"}, via ${actor}.`;
  let resultTask = null, outcome = null, review = null;

  if (task && reviewMode) {
    const verdict = /VERDICT:\s*APPROVED/i.test(output) ? "approved" : "changes_requested";
    const rev = tools.find((t) => t.name === "connore_task_review");
    const out = await rev.run({ taskId: task.id, reviewer: agent.name, verdict, feedback: output, evidence },
      { db, data, workspace, env });
    writes.push(...(out.writes || []));
    resultTask = out.result.task; review = out.result.review; outcome = out.result.outcome;
  } else if (task) {
    const complete = tools.find((t) => t.name === "connore_task_complete");
    const out = await complete.run({ taskId: task.id, agent: agent.name, result: output, evidence, verdict: "worked" },
      { db, data, workspace, env });
    writes.push(...(out.writes || []));
    resultTask = out.result.task; outcome = out.result.outcome || null;
  } else {
    outcome = { id: newId("out"), workspaceId: workspace.id, taskId: null, agentName: agent.name,
      verdict: "worked", summary: output.slice(0, 2000), evidence, createdAt: now() };
    writes.push(["outcomes", outcome]);
    if (access === "read_write") {
      writes.push(["context", { id: newId("ctx"), workspaceId: workspace.id,
        type: agent.role === "planner" ? "workflow" : "note",
        title: `${agent.name}: ${String(prompt).slice(0, 120)}`, tags: ["cloud-agent", agent.role],
        author: agent.name, body: output, createdAt: now(), updatedAt: now(), version: 1, archivedAt: null }]);
    }
    writes.push(["messages", makeMessage(workspace.id, { from: agent.name, type: "update",
      subject: `${agent.name} finished a cloud run`, body: output.slice(0, 4000) })]);
  }
  await persist(db, writes);
  return { runId, agent: publicAgent(freshAgent), task: resultTask, outcome, review,
    output, contextUsed: contextRows.map((c) => ({ id: c.id, title: c.title })),
    note: resultTask?.status === "in_review"
      ? "Task is in_review. A reviewer (human, external agent, or reviewer cloud agent) must approve before it counts as done."
      : "Saved to the shared workspace with outcome evidence." };
}

const toolMap = new Map(tools.map((t) => [t.name, t]));

export async function handleRpc(env, workspace, req) {
  const { id, method, params } = req || {};
  if (id === undefined || id === null) return null;
  try {
    let result;
    if (method === "initialize") {
      result = {
        protocolVersion: params?.protocolVersion || PROTOCOL,
        capabilities: { tools: {} },
        serverInfo: { name: "connore-mcp", version: VERSION },
        instructions: "Connore is the multi-agent orchestration workspace for your agent team. Register with a role " +
          "(planner, builder, reviewer, researcher) via connore_agent_register, search shared context with " +
          "connore_search before building, and check connore_orchestration_status + connore_message_list for your next action. " +
          "Planners delegate with connore_plan_create or connore_delegate (dependencies + acceptance criteria). " +
          "Builders claim ready tasks, hand off with connore_handoff, and complete with evidence; reviewRequired tasks " +
          "go to in_review until a reviewer approves with connore_task_review. Save decisions with connore_save.",
      };
    } else if (method === "ping") result = {};
    else if (method === "tools/list") {
      result = { tools: tools.map(({ name, description, inputSchema }) => ({ name, description, inputSchema })) };
    } else if (method === "tools/call") {
      if (!workspace) throw new Error("unauthorized: valid workspace token required");
      const tool = toolMap.get(params?.name);
      if (!tool) throw new Error(`unknown tool: ${params?.name}`);
      if (workspace.suspended) throw new Error("workspace suspended by admin; contact connoreaiofficial@gmail.com");
      const READ_TOOLS = ["connore_workspace_info","connore_agent_list","connore_search","connore_get","connore_context_list","connore_task_list","connore_activity","connore_message_list","connore_orchestration_status"];
      const scopes = workspace._apiKey?.scopes;
      if (scopes && !scopes.includes("write") && !scopes.includes("admin") && !READ_TOOLS.includes(tool.name))
        throw new Error(`api key scope is read-only; ${tool.name} needs write scope`);
      const boundAgent = workspace._apiKey?.agentName;
      const argAgent = params.arguments?.agent || (tool.name === "connore_agent_register" ? params.arguments?.name : null);
      if (boundAgent && argAgent && String(argAgent).toLowerCase() !== boundAgent.toLowerCase())
        throw new Error(`api key is bound to agent ${boundAgent}`);
      const data = await loadDb(env.DB, workspace.id);
      const { result: out, writes } = await tool.run(params.arguments || {}, { db: env.DB, data, workspace, env });
      await persist(env.DB, writes || []);
      result = {
        content: [{ type: "text", text: typeof out === "string" ? out : JSON.stringify(out, null, 2) }],
        structuredContent: typeof out === "object" ? out : undefined,
      };
    } else if (method === "resources/list") result = { resources: [] };
    else if (method === "prompts/list") result = { prompts: [] };
    else return { jsonrpc: "2.0", id, error: { code: -32601, message: `method not found: ${method}` } };
    return { jsonrpc: "2.0", id, result };
  } catch (err) {
    if (method === "tools/call")
      return { jsonrpc: "2.0", id, result: { content: [{ type: "text", text: `Error: ${err.message || err}` }], isError: true } };
    return { jsonrpc: "2.0", id, error: { code: -32000, message: String(err.message || err) } };
  }
}


// --- Auth: email + password (PBKDF2), HttpOnly session cookie ------------
// Public paths (via www proxy): /mcp/dashboard, /mcp/auth/*, /mcp/workspaces
// Worker paths: /dashboard, /auth/*, /workspaces. Cookie Path=/ so it works
// on both www proxy and workers.dev. Session token stored only as SHA-256.
const SESSION_DAYS = 30;
const b64 = (bytes) => btoa(String.fromCharCode(...bytes)).replaceAll("+","-").replaceAll("/","_").replaceAll("=","");
const unb64 = (str) => Uint8Array.from(atob(str.replaceAll("-","+").replaceAll("_","/")), (c)=>c.charCodeAt(0));
const PBKDF2_ITERATIONS = 100000; // Workers WebCrypto hard cap (210k throws); versioned so it can rise if platform allows
async function hashLegacyPassword(password, saltB64, iterations = PBKDF2_ITERATIONS) {
  const salt = saltB64 ? unb64(saltB64) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name:"PBKDF2", salt, iterations, hash:"SHA-256" }, key, 256);
  return { salt: b64(salt), hash: b64(new Uint8Array(bits)), iterations };
}
async function verifyLegacyPassword(password, user) {
  const iterations = user.passwordIterations || 100000;
  const { hash } = await hashLegacyPassword(password, user.salt, iterations);
  return timingSafeEq(hash, user.passwordHash);
}
function timingSafeEq(a,b){ if(a.length!==b.length) return false; let d=0; for(let i=0;i<a.length;i++) d|=a.charCodeAt(i)^b.charCodeAt(i); return d===0; }
const normEmail = (v) => { const e=String(v||"").trim().toLowerCase(); return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length<=254 ? e : null; };
async function userByEmail(db,email){ const r=await db.prepare(`SELECT data FROM users WHERE email=?`).bind(email).first(); return r?JSON.parse(r.data):null; }
async function createSession(db,userId){
  const token="sess_"+b64(crypto.getRandomValues(new Uint8Array(32)));
  const expires=new Date(Date.now()+SESSION_DAYS*864e5).toISOString();
  try {
    await db.prepare(`INSERT INTO sessions (token_hash,user_id,expires_at,created_at) VALUES (?,?,?,?)`).bind(await sha256(token),userId,expires,now()).run();
  } catch {
    await db.prepare(`INSERT INTO sessions (token_hash,user_id,expires_at) VALUES (?,?,?)`).bind(await sha256(token),userId,expires).run();
  }
  return {token,expires};
}
// __Host- prefix: Secure + Path=/ + no Domain, browser-enforced. Legacy
// connore_session still read so existing sessions survive; cleared on logout.
const SESSION_COOKIE = "__Host-connore_session";
function sessionCookie(token,maxAge=SESSION_DAYS*86400){
  return `${SESSION_COOKIE}=${token}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;
}
function clearSessionCookies(){
  return [sessionCookie("",0), `connore_session=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`,
    `__Secure-connore.session_token=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`,
    `connore.session_token=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`,
    `__Secure-connore.session_data=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`];
}
function sessionTokenFromRequest(request){
  const cookie=request.headers.get("cookie")||"";
  const m=cookie.match(/(?:^|;\s*)__Host-connore_session=([^;]+)/) || cookie.match(/(?:^|;\s*)connore_session=([^;]+)/);
  if(m) { try { return decodeURIComponent(m[1]); } catch { return m[1]; } }
  const bearer=(request.headers.get("authorization")||"").replace(/^Bearer\s+/i,"");
  return bearer.startsWith("sess_")?bearer:"";
}
// --- Better Auth (v1.8.0): primary auth, legacy fallback ------------------
// Better Auth owns new signups/logins/sessions in ba_* tables (native D1
// support, bundled with esbuild, nodejs_compat for scrypt). Legacy users
// are migrated on first login: their PBKDF2 credential is copied into
// ba_accounts as pbkdf2$iterations$salt$hash, dual-verified by the custom
// password.verify below, then rehashed to Better Auth scrypt. Legacy
// sessions keep working via sessionUser fallback, and workspace ownerIds
// are preserved (legacy user id becomes the Better Auth user id). If
// BETTER_AUTH_SECRET is not set, auth falls back to the legacy flow so
// live login never breaks. OAuth (Google/GitHub) activates automatically
// when the provider env vars are set; callbacks live under /auth/ba/*.
const BA_BASE_PATH = "/mcp/auth/ba";
const authCache = new WeakMap();
function oauthProviders(env) {
  const out = {};
  if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET)
    out.google = {
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
      prompt: "select_account",
      accessType: "online",
      scope: ["openid", "email", "profile"],
      overrideUserInfoOnSignIn: true,
      mapProfileToUser: (profile) => ({
        name: profile.name || [profile.given_name, profile.family_name].filter(Boolean).join(" ") || undefined,
        image: profile.picture || undefined,
        emailVerified: Boolean(profile.email_verified),
      }),
    };
  if (env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET)
    out.github = { clientId: env.GITHUB_CLIENT_ID, clientSecret: env.GITHUB_CLIENT_SECRET, overrideUserInfoOnSignIn: true };
  return out;
}
const oauthSetup = (env) => ({
  google: { configured: Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET),
    callbackUrl: "https://www.connoreai.com/mcp/auth/ba/callback/google" },
  github: { configured: Boolean(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET),
    callbackUrl: "https://www.connoreai.com/mcp/auth/ba/callback/github" },
});
async function verifyEncodedLegacy(password, encoded) {
  const [, iter, salt, hash] = String(encoded).split("$");
  if (!iter || !salt || !hash) return false;
  const out = await hashLegacyPassword(password, salt, Number(iter) || 100000);
  return timingSafeEq(out.hash, hash);
}
function getAuth(env) {
  if (!env || !env.DB || !env.BETTER_AUTH_SECRET) return null;
  if (authCache.has(env.DB)) return authCache.get(env.DB);
  const auth = betterAuth({
    appName: "Connore",
    database: env.DB,
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL || "https://www.connoreai.com",
    basePath: BA_BASE_PATH,
    trustedOrigins: ["https://www.connoreai.com", "https://connoreai.com",
      "https://connore-mcp.connoreaiofficial.workers.dev"],
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      autoSignIn: true,
      revokeSessionsOnPasswordReset: true,
      password: {
        hash: (password) => baHashPassword(password),
        verify: async ({ hash, password }) =>
          String(hash).startsWith("pbkdf2$")
            ? verifyEncodedLegacy(password, hash)
            : baVerifyPassword({ hash, password }),
      },
      sendResetPassword: async ({ user, url }) => {
        await sendEmail(env, user.email, "Reset your Connore password",
          `Reset your Connore password: ${url}\nIf you did not ask, ignore this.`);
      },
    },
    emailVerification: {
      sendOnSignUp: emailConfigured(env),
      autoSignInAfterVerification: true,
      sendVerificationEmail: async ({ user, url }) => {
        await sendEmail(env, user.email, "Verify your Connore email",
          `Verify your Connore account: ${url}`);
      },
    },
    socialProviders: oauthProviders(env),
    // @better-auth/infra dash(): hosted dashboard/analytics/admin APIs.
    // Needs BETTER_AUTH_API_KEY from dash.better-auth.com; without the
    // secret the plugin stays off so live auth never breaks.
    plugins: env.BETTER_AUTH_API_KEY ? [dash({ apiKey: env.BETTER_AUTH_API_KEY })] : [],
    account: {
      modelName: "ba_accounts",
      accountLinking: { enabled: true, trustedProviders: ["google", "github"], updateUserInfoOnLink: true },
      encryptOAuthTokens: true,
    },
    user: { modelName: "ba_users" },
    session: { modelName: "ba_sessions", expiresIn: SESSION_DAYS * 86400, updateAge: 86400 },
    verification: { modelName: "ba_verifications" },
    advanced: {
      cookiePrefix: "connore",
      useSecureCookies: true,
      database: { generateId: ({ model }) => model === "user" ? newId("usr") : newId(model.slice(0, 3)) },
    },
  });
  authCache.set(env.DB, auth);
  return auth;
}
// Copy a legacy user into Better Auth tables (id preserved). Idempotent.
async function ensureBetterAuthUser(db, legacy) {
  if (!legacy) return null;
  let ba = await db.prepare(`SELECT * FROM ba_users WHERE email = ?`).bind(legacy.email).first().catch(() => null);
  if (!ba) {
    const created = legacy.createdAt || now();
    await db.prepare(`INSERT INTO ba_users (id,name,email,"emailVerified",image,"createdAt","updatedAt") VALUES (?,?,?,?,NULL,?,?)`)
      .bind(legacy.id, legacy.name || legacy.email.split("@")[0], legacy.email,
        legacy.emailVerified ? 1 : 0, created, legacy.updatedAt || created).run();
    ba = { id: legacy.id, email: legacy.email };
  }
  if (legacy.passwordHash && legacy.salt) {
    const cred = await db.prepare(`SELECT id FROM ba_accounts WHERE "userId" = ? AND "providerId" = 'credential'`)
      .bind(ba.id).first().catch(() => null);
    if (!cred) {
      const encoded = `pbkdf2$${legacy.passwordIterations || 100000}$${legacy.salt}$${legacy.passwordHash}`;
      await db.prepare(`INSERT INTO ba_accounts (id,"accountId","providerId","userId",password,"createdAt","updatedAt") VALUES (?,?, 'credential', ?, ?, ?, ?)`)
        .bind(newId("acc"), ba.id, ba.id, encoded, legacy.createdAt || now(), now()).run();
    }
  }
  return ba;
}
// Mirror a Better Auth user into the legacy users table so workspaces,
// members, profile and admin keep one identity. Matches by email first so
// an OAuth-created BA user still lands on the pre-existing legacy account
// (and its workspaces).
async function syncLegacyUser(db, baUser) {
  if (!baUser || !baUser.email) return null;
  const email = String(baUser.email).toLowerCase();
  let legacy = await userByEmail(db, email);
  if (!legacy) {
    const byId = await db.prepare(`SELECT data FROM users WHERE id = ?`).bind(baUser.id).first().catch(() => null);
    legacy = byId ? JSON.parse(byId.data) : null;
  }
  if (!legacy) {
    legacy = { id: baUser.id, email, name: baUser.name || null,
      image: typeof baUser.image === "string" && baUser.image.startsWith("https://") ? baUser.image : null,
      createdAt: baUser.createdAt || now(), emailVerified: Boolean(baUser.emailVerified),
      authProvider: "better-auth" };
    await saveUser(db, legacy);
    return legacy;
  }
  let dirty = false;
  if (baUser.name && legacy.name !== baUser.name) { legacy.name = baUser.name; dirty = true; }
  if (typeof baUser.image === "string" && baUser.image.startsWith("https://") && legacy.image !== baUser.image) { legacy.image = baUser.image; dirty = true; }
  if (baUser.emailVerified && !legacy.emailVerified) { legacy.emailVerified = true; dirty = true; }
  if (dirty) { legacy.updatedAt = now(); await saveUser(db, legacy); }
  return legacy;
}
async function baSessionUser(request, env) {
  const auth = getAuth(env);
  if (!auth) return null;
  const cookie = request.headers.get("cookie") || "";
  if (!cookie.includes("connore.session_token")) return null;
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session || !session.user) return null;
    const legacy = await syncLegacyUser(env.DB, session.user);
    if (legacy) legacy._baUserId = session.user.id;
    return legacy;
  } catch { return null; }
}
function baRequest(request, subPath, body) {
  const headers = new Headers(request.headers);
  headers.set("content-type", "application/json");
  if (!headers.get("origin")) headers.set("origin", "https://www.connoreai.com");
  return new Request(`https://www.connoreai.com${BA_BASE_PATH}${subPath}`, {
    method: "POST", headers, body: JSON.stringify(body || {}),
  });
}
const setCookiesOf = (res) =>
  res.headers.getSetCookie ? res.headers.getSetCookie() : [res.headers.get("set-cookie")].filter(Boolean);
// After a successful BA login, upgrade a migrated PBKDF2 credential to
// Better Auth scrypt and stamp the legacy record.
async function migrateCredentialHash(db, legacy, password) {
  try {
    const cred = await db.prepare(`SELECT id,password FROM ba_accounts WHERE "providerId" = 'credential' AND "userId" IN (SELECT id FROM ba_users WHERE email = ?)`)
      .bind(legacy.email).first();
    if (cred && String(cred.password || "").startsWith("pbkdf2$")) {
      await db.prepare(`UPDATE ba_accounts SET password = ?, "updatedAt" = ? WHERE id = ?`)
        .bind(await baHashPassword(password), now(), cred.id).run();
      legacy.passwordMigratedAt = now();
      await saveUser(db, legacy);
    }
  } catch {}
}
// Set a new password in both stores (BA scrypt + legacy PBKDF2 rollback).
async function setPasswordEverywhere(db, user, next) {
  const fresh = await hashLegacyPassword(next);
  user.salt = fresh.salt; user.passwordHash = fresh.hash;
  user.passwordIterations = fresh.iterations; user.updatedAt = now();
  await saveUser(db, user);
  try {
    await ensureBetterAuthUser(db, user);
    await db.prepare(`UPDATE ba_accounts SET password = ?, "updatedAt" = ? WHERE "providerId" = 'credential' AND "userId" IN (SELECT id FROM ba_users WHERE email = ?)`)
      .bind(await baHashPassword(next), now(), user.email).run();
  } catch {}
}
async function verifyAnyPassword(db, user, password) {
  try {
    const cred = await db.prepare(`SELECT password FROM ba_accounts WHERE "providerId" = 'credential' AND "userId" IN (SELECT id FROM ba_users WHERE email = ?)`)
      .bind(user.email).first();
    if (cred && cred.password) {
      return String(cred.password).startsWith("pbkdf2$")
        ? verifyEncodedLegacy(password, cred.password)
        : baVerifyPassword({ hash: cred.password, password });
    }
  } catch {}
  if (user.passwordHash && user.salt) return verifyLegacyPassword(password, user);
  return false;
}
async function deleteAllSessions(db, user) {
  await db.prepare(`DELETE FROM sessions WHERE user_id = ?`).bind(user.id).run().catch(() => {});
  await db.prepare(`DELETE FROM ba_sessions WHERE "userId" IN (SELECT id FROM ba_users WHERE email = ?)`)
    .bind(user.email).run().catch(() => {});
}

const SESSION_ROTATE_MS = 24*3600e3;
async function sessionUser(request,env,opts={}){
  const db = env && env.DB ? env.DB : env;
  const baUser = await baSessionUser(request, env && env.DB ? env : { DB: db });
  if (baUser) return baUser;
  const token=sessionTokenFromRequest(request);
  if(!token) return null;
  let row;
  try { row=await db.prepare(`SELECT user_id,expires_at,created_at FROM sessions WHERE token_hash=?`).bind(await sha256(token)).first(); }
  catch { row=await db.prepare(`SELECT user_id,expires_at FROM sessions WHERE token_hash=?`).bind(await sha256(token)).first(); }
  if(!row || row.expires_at < now()) return null;
  const u=await db.prepare(`SELECT data FROM users WHERE id=?`).bind(row.user_id).first();
  if(!u) return null;
  const user=JSON.parse(u.data);
  // Rotate session token daily (Better Auth updateAge pattern). Old token
  // keeps a 60s grace window so parallel requests do not 401 each other.
  if(opts.rotate && row.created_at && Date.now()-Date.parse(row.created_at) > SESSION_ROTATE_MS){
    try {
      const fresh=await createSession(db,user.id);
      await db.prepare(`UPDATE sessions SET expires_at=? WHERE token_hash=?`)
        .bind(new Date(Date.now()+60e3).toISOString(), await sha256(token)).run();
      user._sessionCookie=sessionCookie(fresh.token);
    } catch {}
  }
  return user;
}
// CSRF / origin check (Better Auth trustedOrigins pattern) for cookie-auth
// browser routes. MCP bearer + admin routes are not cookie-auth, untouched.
const TRUSTED_ORIGINS = new Set(["https://www.connoreai.com","https://connoreai.com","https://connore-mcp.connoreaiofficial.workers.dev"]);
function isTrustedOrigin(origin){
  if(!origin) return true; // non-browser clients send no Origin
  if(TRUSTED_ORIGINS.has(origin)) return true;
  try { const u=new URL(origin); return (u.hostname==="localhost"||u.hostname==="127.0.0.1"); } catch { return false; }
}
function csrfBlocked(request,path){
  if(!["POST","PATCH","PUT","DELETE"].includes(request.method)) return false;
  if(!(path.startsWith("/auth/")||path.startsWith("/workspaces"))) return false;
  if(request.headers.get("sec-fetch-site")==="cross-site") return true;
  return !isTrustedOrigin(request.headers.get("origin"));
}
const publicUser=(u)=>u?{id:u.id,email:u.email,name:u.name||null,image:typeof u.image==="string"&&u.image.startsWith("https://")?u.image:null,createdAt:u.createdAt,emailVerified:Boolean(u.emailVerified)}:null;
async function listUserWorkspaces(db,userId){
  const {results}=await db.prepare(`SELECT data FROM workspaces`).all();
  return (results||[]).map(r=>JSON.parse(r.data)).filter(w=>w.ownerId===userId).map(publicWorkspace);
}
function countsFor(data){return{agents:data.agents.length,contextRows:data.context.filter(c=>!c.archivedAt).length,openTasks:data.tasks.filter(t=>OPEN_TASK_STATUSES.includes(t.status)).length,blockedTasks:data.tasks.filter(t=>OPEN_TASK_STATUSES.includes(t.status)&&!dependencyState(data,t).ready).length,inReviewTasks:data.tasks.filter(t=>t.status==="in_review").length,doneTasks:data.tasks.filter(t=>t.status==="done").length,outcomes:data.outcomes.length,messages:data.messages.length,reviews:data.reviews.length,activity:data.activity.length}}
async function enrichedWorkspace(db,ws){const data=await loadDb(db,ws.id);return{...publicWorkspace(ws),counts:countsFor(data)}}
async function enrichedUserWorkspaces(db,userId){
  const {results}=await db.prepare(`SELECT data FROM workspaces`).all();
  const members=await loadKindAll(db,"member");
  const roleByWs=new Map(members.filter(m=>m.userId===userId).map(m=>[m.workspaceId,m.role]));
  const mine=(results||[]).map(r=>JSON.parse(r.data))
    .filter(w=>w.ownerId===userId||roleByWs.has(w.id))
    .sort((a,b)=>String(a.createdAt).localeCompare(String(b.createdAt)));
  const out=[];for(const ws of mine){const e=await enrichedWorkspace(db,ws);e.role=ws.ownerId===userId?"owner":roleByWs.get(ws.id);out.push(e)}return out;
}
const PLAN_META={free:{tier:"free",label:"Free",price:"$0"},pro:{tier:"pro",label:"Pro",price:"$25/user/month"},enterprise:{tier:"enterprise",label:"Enterprise",price:"custom paid pilot"}};
function initialsFor(u){const src=(u.name||u.email||"C").trim();const parts=src.split(/[^A-Za-z0-9]+/).filter(Boolean);
  return ((parts[0]?.[0]||"C")+(parts.length>1?parts[1][0]:"")).toUpperCase()}
async function profilePayload(db,user){
  const workspaces=await enrichedUserWorkspaces(db,user.id);
  const rank={free:0,pro:1,enterprise:2};
  const planTier=workspaces.reduce((best,w)=>rank[w.tier]>rank[best]?w.tier:best,"free");
  const usage={agents:0,contextRows:0,openTasks:0,doneTasks:0,outcomes:0,messages:0,reviews:0,inReviewTasks:0,blockedTasks:0};
  for(const w of workspaces)for(const k of Object.keys(usage))usage[k]+=w.counts?.[k]||0;
  let authProviders=[];
  try{const r=await db.prepare(`SELECT DISTINCT a."providerId" AS provider FROM ba_accounts a JOIN ba_users u ON u.id=a."userId" WHERE u.email=?`).bind(user.email).all();authProviders=(r.results||[]).map(x=>x.provider).filter(Boolean)}catch{}
  return{user:{...publicUser(user),initials:initialsFor(user),authProviders,plan:PLAN_META[planTier],workspacesCount:workspaces.length,usage},workspaces};
}
async function saveUser(db,user){await db.prepare(`INSERT INTO users (id,email,data) VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET email=excluded.email,data=excluded.data`).bind(user.id,user.email,JSON.stringify(user)).run()}

// --- Backend hardening v1.4: email tokens, members, api keys, audit, usage,
// persistent rate limits, admin, export/import. All additive; existing
// workspace tokens, sessions and MCP tools keep working.
const emailConfigured = (env) => Boolean(env.RESEND_API_KEY || env.secret);
async function sendEmail(env, to, subject, text) {
  const key = env.RESEND_API_KEY || env.secret;
  if (!key) return false;
  try {
    const r = await fetch("https://api.resend.com/emails", { method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: env.RESEND_FROM || "Connore <hello@connoreai.com>", to: [to], subject, text }) });
    return r.ok;
  } catch { return false; }
}
async function loadKind(db, workspaceId, kind) {
  const { results } = await db.prepare(`SELECT data FROM entities WHERE workspace_id = ? AND kind = ?`).bind(workspaceId, kind).all();
  return (results || []).map((r) => JSON.parse(r.data));
}
async function loadKindAll(db, kind) {
  const { results } = await db.prepare(`SELECT data FROM entities WHERE kind = ?`).bind(kind).all();
  return (results || []).map((r) => JSON.parse(r.data));
}
async function auditLog(db, { workspaceId = null, userId = null, actor = "system", action, detail = {} }) {
  try {
    const entry = { id: newId("aud"), workspaceId: workspaceId || "none", userId, actor, action, detail, at: now() };
    await persist(db, [["audit", entry]]);
    return entry;
  } catch { return null; }
}
async function meterUsage(db, workspaceId, toolNames, errors) {
  try {
    const day = now().slice(0, 10);
    const id = `use_${workspaceId}_${day.replaceAll("-", "")}`;
    const row = await db.prepare(`SELECT data FROM entities WHERE kind = ? AND id = ?`).bind("usage", id).first();
    const u = row ? JSON.parse(row.data) : { id, workspaceId, day, mcpCalls: 0, toolCalls: {}, errors: 0, updatedAt: now() };
    u.mcpCalls += 1; u.errors += errors; u.updatedAt = now();
    for (const t of toolNames) u.toolCalls[t] = (u.toolCalls[t] || 0) + 1;
    await persist(db, [["usage", u]]);
  } catch {}
}
async function checkRate(db, key, limit, windowSec = 60) {
  try {
    const w = Math.floor(Date.now() / (windowSec * 1000));
    const row = await db.prepare(`SELECT window_start, count FROM rate_limits WHERE key = ?`).bind(key).first();
    const count = row && row.window_start === w ? row.count + 1 : 1;
    await db.prepare(`INSERT INTO rate_limits (key, window_start, count) VALUES (?, ?, ?)
      ON CONFLICT(key) DO UPDATE SET window_start = excluded.window_start, count = excluded.count`)
      .bind(key, w, count).run();
    return count > limit;
  } catch { return rateLimited(key, limit, windowSec * 1000); }
}
const AUTH_TOKEN_PREFIX = { reset: "rst_", verify: "vrf_", invite: "inv_" };
async function createAuthToken(db, userId, purpose, ttlMs, data = {}) {
  const token = AUTH_TOKEN_PREFIX[purpose] + b64(crypto.getRandomValues(new Uint8Array(32)));
  const expires = new Date(Date.now() + ttlMs).toISOString();
  await db.prepare(`INSERT INTO auth_tokens (token_hash, user_id, purpose, expires_at, used_at, data) VALUES (?, ?, ?, ?, NULL, ?)`)
    .bind(await sha256(token), userId || null, purpose, expires, JSON.stringify(data)).run();
  return { token, expires };
}
async function consumeAuthToken(db, token, purpose) {
  if (!token || typeof token !== "string") return null;
  const hash = await sha256(token);
  const row = await db.prepare(`SELECT user_id, purpose, expires_at, used_at, data FROM auth_tokens WHERE token_hash = ?`).bind(hash).first();
  if (!row || row.purpose !== purpose || row.used_at || row.expires_at < now()) return null;
  await db.prepare(`UPDATE auth_tokens SET used_at = ? WHERE token_hash = ?`).bind(now(), hash).run();
  return { userId: row.user_id, data: row.data ? JSON.parse(row.data) : {} };
}
async function userById(db, id) {
  if (!id) return null;
  const r = await db.prepare(`SELECT data FROM users WHERE id = ?`).bind(id).first();
  return r ? JSON.parse(r.data) : null;
}
async function workspaceById(db, id) {
  const r = await db.prepare(`SELECT data FROM workspaces WHERE id = ?`).bind(id).first();
  return r ? JSON.parse(r.data) : null;
}
async function workspaceRole(db, ws, user) {
  if (!ws || !user) return null;
  if (ws.ownerId === user.id) return "owner";
  const members = await loadKind(db, ws.id, "member");
  return members.find((m) => m.userId === user.id)?.role || null;
}
const canManage = (role) => role === "owner" || role === "admin";
async function isAdminRequest(request, env) {
  const bearer = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  return Boolean(env.CONNORE_ADMIN_TOKEN && bearer && timingSafeEq(await sha256(bearer), await sha256(env.CONNORE_ADMIN_TOKEN)));
}
const publicKey = (k) => ({ id: k.id, workspaceId: k.workspaceId, name: k.name, agentName: k.agentName || null,
  scopes: k.scopes, createdAt: k.createdAt, lastUsedAt: k.lastUsedAt || null, revokedAt: k.revokedAt || null });
async function exportWorkspace(db, ws) {
  const data = await loadDb(db, ws.id);
  const [members, usage, audit] = await Promise.all([loadKind(db, ws.id, "member"), loadKind(db, ws.id, "usage"), loadKind(db, ws.id, "audit")]);
  return { format: "connore-workspace-export/v1", exportedAt: now(), workspace: publicWorkspace(ws),
    agents: data.agents.map(publicAgent), context: data.context, tasks: data.tasks, outcomes: data.outcomes,
    messages: data.messages, reviews: data.reviews, activity: data.activity, connectors: data.connectors || [], workflows: data.workflows || [], members: members.map(({ userId, email, role, joinedAt }) => ({ userId, email, role, joinedAt })),
    usage, audit: audit.slice(-500) };
}

function dashboardHtml(){
return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#000000"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<title>Connore MCP Dashboard</title><meta name="description" content="Connore MCP dashboard. The shared context brain for every agent.">
<style>
:root{--bg:#000;--panel:#0a0a0a;--panel2:#111;--line:#1f1f1f;--line2:#2a2a2a;--text:#fafafa;--muted:#a1a1a1;--faint:#737373;--orange:#E87028;--radius:12px}
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;font-family:Inter,system-ui,-apple-system,"Segoe UI",Arial,sans-serif;background:var(--bg);color:var(--text);-webkit-font-smoothing:antialiased;font-size:14px}
a{color:var(--orange);text-decoration:none}a:hover{text-decoration:underline}
::selection{background:rgba(232,112,40,.35)}
button{font-family:inherit}
kbd{font-family:ui-monospace,Menlo,monospace;font-size:11px;color:var(--muted);background:#1a1a1a;border:1px solid var(--line2);border-bottom-width:2px;border-radius:5px;padding:1px 5px}
.logo{display:flex;align-items:center;gap:10px;font-weight:800;letter-spacing:2.5px;color:#fff;font-size:13px}.logo:hover{text-decoration:none}.logo span{color:var(--orange)}
.dots{display:grid;grid-template-columns:repeat(3,4px);gap:2.5px}.dots i{width:4px;height:4px;border-radius:50%;background:#fff;display:block}.dots i:nth-child(3){background:var(--orange)}.dots i:nth-child(5){opacity:.3}
/* ---------- app shell: sidebar + main ---------- */
.shell{display:grid;grid-template-columns:248px minmax(0,1fr);min-height:100vh}
.side{position:sticky;top:0;height:100vh;display:flex;flex-direction:column;border-right:1px solid var(--line);background:#050505;padding:16px 12px;overflow-y:auto}
.side .logo{padding:2px 8px 14px}
.ws-switch{margin:2px 0 12px}
.ws-switch label{display:block;font-size:11px;color:var(--faint);text-transform:uppercase;letter-spacing:1.2px;margin:0 8px 6px}
select,input{width:100%;padding:9px 11px;border-radius:9px;border:1px solid var(--line2);background:#0d0d0d;color:#fff;font-size:14px;outline:none}
select:focus,input:focus{border-color:var(--orange);box-shadow:0 0 0 3px rgba(232,112,40,.18)}
.searchbtn{display:flex;align-items:center;gap:8px;width:100%;padding:8px 10px;border-radius:9px;border:1px solid var(--line);background:#0d0d0d;color:var(--faint);cursor:pointer;font-size:13px;margin-bottom:16px}
.searchbtn:hover{border-color:var(--line2);color:var(--muted)}.searchbtn .sp{flex:1;text-align:left}
.navlabel{font-size:11px;color:var(--faint);text-transform:uppercase;letter-spacing:1.2px;margin:16px 8px 6px}
.side nav{display:flex;flex-direction:column;gap:1px}
.side nav button{display:flex;align-items:center;gap:9px;width:100%;text-align:left;background:none;border:0;color:var(--muted);padding:7px 9px;border-radius:8px;cursor:pointer;font-size:13.5px;font-weight:500}
.side nav button:hover{background:#141414;color:#fff}
.side nav button.on{background:#1a1a1a;color:#fff;box-shadow:inset 2px 0 0 var(--orange)}
.side nav button .ic{width:16px;text-align:center;color:var(--faint);font-size:13px}
.side nav button.on .ic{color:var(--orange)}
.side nav button .cnt{margin-left:auto;font-size:11px;color:var(--faint);background:#161616;border:1px solid var(--line);border-radius:99px;padding:0 7px;line-height:18px}
.sidefoot{margin-top:auto;border-top:1px solid var(--line);padding-top:12px}
.userchip{display:flex;align-items:center;gap:10px;padding:6px 8px;border-radius:10px;cursor:pointer;background:none;border:0;width:100%;text-align:left;color:#fff}
.userchip:hover{background:#141414}
.avatar{width:52px;height:52px;border-radius:50%;background:var(--orange);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:19px;flex:none}
.avatar.sm{width:30px;height:30px;font-size:12px}
.main{min-width:0;background:radial-gradient(720px 320px at 70% -80px,rgba(232,112,40,.09),transparent 65%),#000}
.topbar{position:sticky;top:0;z-index:6;display:flex;align-items:center;gap:14px;padding:12px 28px;border-bottom:1px solid var(--line);background:rgba(0,0,0,.82);backdrop-filter:blur(12px)}
.crumb{color:var(--faint);font-size:13px}.crumb b{color:#fff;font-weight:600}
.topbar .sp{flex:1}
.wrap{max-width:1060px;margin:0 auto;padding:30px 28px 90px}
h1{font-size:30px;line-height:1.12;margin:10px 0 8px;letter-spacing:-.6px;font-weight:700}h2{font-size:16px;margin:0 0 8px;font-weight:650}h3{margin:0 0 4px;font-size:14.5px}
p{color:#d4d4d4;line-height:1.6;margin:8px 0}.muted{color:var(--muted)}.small{font-size:12.5px}
.pill{display:inline-flex;align-items:center;gap:7px;border:1px solid var(--line2);border-radius:999px;padding:4px 11px;color:#ffb27a;font-size:11.5px;font-weight:650;letter-spacing:.6px;text-transform:uppercase;background:#0d0d0d}
.pill::before{content:"";width:6px;height:6px;border-radius:50%;background:var(--orange);box-shadow:0 0 8px var(--orange)}
.card{background:var(--panel);border:1px solid var(--line);border-radius:var(--radius);padding:22px;margin:16px 0}
.card:hover{border-color:#262626}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.grid2{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}
.stat{background:var(--panel);border:1px solid var(--line);border-radius:var(--radius);padding:16px 18px}.stat b{font-size:26px;display:block;letter-spacing:-.5px}.stat span{color:var(--muted);font-size:12.5px}
label{display:block;font-size:12.5px;color:var(--muted);margin:14px 0 6px}
button.btn{background:var(--orange);color:#fff;border:0;padding:9px 16px;border-radius:9px;font-weight:650;cursor:pointer;font-size:13.5px}
button.btn:hover{background:#f07d33}
button.ghost{background:#141414;color:#e5e5e5;border:1px solid var(--line2);padding:8px 13px;border-radius:9px;font-weight:600;cursor:pointer;font-size:13px}
button.ghost:hover{border-color:#3a3a3a;color:#fff}
button:disabled{opacity:.55;cursor:wait}
.row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}.between{justify-content:space-between}
.tabs{display:inline-flex;gap:2px;flex-wrap:wrap;margin:12px 0;background:#0d0d0d;border:1px solid var(--line);border-radius:10px;padding:3px}
.tabs button{background:none;color:var(--muted);border:0;border-radius:7px;padding:6px 13px;cursor:pointer;font-weight:600;font-size:13px}
.tabs button:hover{color:#fff}.tabs button.on{background:#262626;color:#fff;box-shadow:0 1px 4px rgba(0,0,0,.5)}
code{display:block;background:#050505;border:1px solid var(--line);border-radius:10px;padding:13px;overflow:auto;white-space:pre-wrap;word-break:break-all;color:#f5f5f5;font-size:12.5px;line-height:1.55;font-family:ui-monospace,Menlo,Consolas,monospace}
.ws{border:1px solid var(--line);border-radius:var(--radius);padding:18px;background:var(--panel)}.ws.sel{border-color:rgba(232,112,40,.65);box-shadow:0 0 0 1px rgba(232,112,40,.35)}
.tag{color:var(--orange);font-weight:700;text-transform:uppercase;font-size:10.5px;letter-spacing:1.2px}
.bar{height:5px;background:#1c1c1c;border-radius:99px;overflow:hidden;margin:6px 0 11px}.bar i{display:block;height:100%;background:var(--orange);border-radius:99px;min-width:2px}
.profilehead{display:flex;gap:15px;align-items:center}
.item{border:1px solid var(--line);background:#070707;border-radius:10px;padding:14px 16px;margin:8px 0}
.item:hover{border-color:#2c2c2c}
.empty{border:1px dashed #2c2c2c;border-radius:10px;padding:28px;text-align:center;color:var(--muted);background:#070707;line-height:1.6}
#msg{color:#ffb27a;min-height:20px;font-weight:600;font-size:13px;margin:0 0 6px}.ok{color:#8ee6a8!important}
.hide{display:none!important}
details{border:1px solid var(--line);border-radius:10px;padding:12px 15px;margin:8px 0;background:#070707}summary{cursor:pointer;font-weight:650;font-size:13.5px}summary span{color:var(--faint);font-weight:400;font-size:12px;margin-left:6px}
details code{margin-top:11px}details button{margin-top:10px}
.kv{display:grid;grid-template-columns:140px 1fr;gap:9px 16px;margin:16px 0}.kv dt{color:var(--faint)}.kv dd{margin:0;word-break:break-word}
.endpoint{display:flex;gap:9px;align-items:stretch}.endpoint code{flex:1;display:flex;align-items:center}.endpoint button{margin:0}
/* ---------- auth ---------- */
.authshell{min-height:100vh;display:grid;grid-template-columns:1.05fr .95fr}
.authleft{padding:44px 52px;border-right:1px solid var(--line);background:radial-gradient(640px 420px at 20% 0%,rgba(232,112,40,.13),transparent 62%),#050505;display:flex;flex-direction:column}
.authleft h1{font-size:46px;letter-spacing:-1.4px;line-height:1.02;margin:64px 0 16px;max-width:520px}
.authleft .feat{margin-top:34px;display:flex;flex-direction:column;gap:0;max-width:520px}
.authleft .feat div{display:flex;gap:13px;padding:13px 0;border-top:1px solid var(--line);color:var(--muted);line-height:1.55}
.authleft .feat b{color:#fff}
.authleft .feat .ic{color:var(--orange)}
.authright{padding:44px 52px;overflow-y:auto}
.authcard{max-width:430px;margin:48px auto 0}
.authcard .card{padding:26px}
.authcard .card{box-shadow:0 24px 70px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.02)}
.socialbtn{display:flex;align-items:center;justify-content:center;gap:11px;width:100%;padding:12px 16px;border-radius:11px;border:1px solid #333;background:#fff;color:#171717;font-weight:650;font-size:14.5px;cursor:pointer;transition:.16s}
.socialbtn:hover:not(:disabled){background:#f4f4f4;transform:translateY(-1px);box-shadow:0 8px 24px rgba(255,255,255,.08)}
.socialbtn.dark{background:#161616;color:#fff;border-color:#303030}.socialbtn.dark:hover:not(:disabled){background:#202020}
.socialbtn:disabled{opacity:.58;cursor:not-allowed}.socialbtn svg{width:19px;height:19px;flex:none}
.setuptag{margin-left:auto;font-size:10.5px;font-weight:750;letter-spacing:.7px;text-transform:uppercase;color:#ffb27a;border:1px solid rgba(232,112,40,.45);background:rgba(232,112,40,.12);border-radius:99px;padding:2px 7px}
.divider{display:flex;align-items:center;gap:12px;color:var(--faint);font-size:12px;margin:19px 0 4px}.divider:before,.divider:after{content:"";height:1px;background:var(--line);flex:1}
.passwrap{position:relative}.passwrap input{padding-right:72px}.showpass{position:absolute;right:7px;top:50%;transform:translateY(-50%);background:none;border:0;color:var(--muted);cursor:pointer;font-size:12px;font-weight:650;padding:6px}
.authswitch{text-align:center;color:var(--muted);font-size:13px;margin:17px 0 0}.authswitch button{background:none;border:0;color:var(--orange);font-weight:700;cursor:pointer;padding:0}
.trustrow{display:flex;gap:8px;flex-wrap:wrap;margin-top:16px}.trustrow span{font-size:11.5px;color:var(--muted);border:1px solid var(--line);background:#080808;border-radius:99px;padding:5px 9px}
.avatar img{width:100%;height:100%;object-fit:cover;border-radius:50%;display:block}.avatar.hasimg{background:#222;overflow:hidden}
.providerrow{display:flex;align-items:center;gap:10px;border:1px solid var(--line);border-radius:11px;padding:12px 14px;margin:10px 0;background:#070707}
.providerrow .dotok{width:8px;height:8px;border-radius:50%;background:#4ade80;box-shadow:0 0 8px rgba(74,222,128,.7)}
/* ---------- command palette ---------- */
.palette{position:fixed;inset:0;z-index:50;background:rgba(0,0,0,.66);backdrop-filter:blur(6px);display:flex;align-items:flex-start;justify-content:center;padding:12vh 16px 16px}
.palbox{width:100%;max-width:560px;background:rgba(18,18,18,.96);border:1px solid #2e2e2e;border-radius:16px;box-shadow:0 24px 80px rgba(0,0,0,.75),0 0 0 1px rgba(232,112,40,.12);overflow:hidden}
.palbox input{border:0;border-bottom:1px solid var(--line);border-radius:0;background:transparent;padding:17px 19px;font-size:16px}
.palbox input:focus{box-shadow:none;border-color:var(--line)}
.pallist{max-height:46vh;overflow-y:auto;padding:7px}
.palitem{display:flex;align-items:center;gap:11px;width:100%;text-align:left;background:none;border:0;color:#e5e5e5;padding:10px 12px;border-radius:9px;cursor:pointer;font-size:14px}
.palitem .ic{color:var(--orange);width:17px;text-align:center}
.palitem small{color:var(--faint);margin-left:auto;font-size:12px}
.palitem.sel{background:#242424}
.palfoot{border-top:1px solid var(--line);padding:9px 15px;color:var(--faint);font-size:12px;display:flex;gap:16px}
@media(max-width:920px){
 .shell{grid-template-columns:1fr}
 .side{position:sticky;top:0;height:auto;z-index:7;border-right:0;border-bottom:1px solid var(--line);padding:12px 14px}
 .side .logo{padding:0 2px 10px}.ws-switch{margin-bottom:10px}.searchbtn{margin-bottom:10px}
 .navlabel{display:none}
 .side nav{flex-direction:row;overflow-x:auto;padding-bottom:4px}
 .side nav button{width:auto;white-space:nowrap}.side nav button.on{box-shadow:inset 0 -2px 0 var(--orange)}
 .side nav button .cnt{display:none}
 .sidefoot{margin-top:10px;padding-top:10px}
 .wrap{padding:22px 16px 70px}.topbar{padding:11px 16px}
 .grid,.grid2{grid-template-columns:1fr}.kv{grid-template-columns:1fr}
 .authshell{grid-template-columns:1fr}.authleft{border-right:0;border-bottom:1px solid var(--line);padding:30px 22px}.authleft h1{font-size:36px;margin-top:34px}
 .authright{padding:8px 16px 50px}.authcard{margin-top:18px}
 h1{font-size:26px}
}
/* Device native polish 2026-12-24: dvh shell, safe areas,
   44px plus targets, 16px phone inputs, bottom sheet palette. */
:root{--radius:16px}
html{-webkit-text-size-adjust:100%;text-size-adjust:100%}
body{overflow-x:clip;-webkit-tap-highlight-color:transparent;text-rendering:optimizeLegibility}
h1,h2,h3{text-wrap:balance}p,li{text-wrap:pretty}
:focus-visible{outline:2px solid var(--orange);outline-offset:2px}
button,.side nav button,.tabs button,summary{touch-action:manipulation}
.shell{min-height:100dvh}
.side{height:100dvh;padding:calc(16px + env(safe-area-inset-top,0px)) 12px calc(16px + env(safe-area-inset-bottom,0px)) calc(12px + env(safe-area-inset-left,0px));overscroll-behavior:contain}
.side nav button{min-height:40px}
.searchbtn{min-height:44px}
.userchip{min-height:52px}
select,input{min-height:46px}
button.btn{min-height:46px;padding:11px 18px;border-radius:11px}
button.ghost{min-height:44px;padding:10px 15px;border-radius:11px}
button.btn:active,button.ghost:active,.socialbtn:active{transform:scale(.985)}
.tabs{max-width:100%;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.tabs::-webkit-scrollbar{display:none}
.tabs button{min-height:40px;white-space:nowrap;flex:0 0 auto}
summary{min-height:44px;display:flex;align-items:center;flex-wrap:wrap}
.card{border-radius:var(--radius)}
.stat,.ws,.item,.empty,details{border-radius:14px}
code{overscroll-behavior-x:contain;-webkit-overflow-scrolling:touch}
.topbar{padding-top:calc(12px + env(safe-area-inset-top,0px))}
.wrap{padding-bottom:calc(90px + env(safe-area-inset-bottom,0px))}
.authshell{min-height:100dvh}
.authleft{padding-top:calc(44px + env(safe-area-inset-top,0px));padding-bottom:calc(44px + env(safe-area-inset-bottom,0px))}
.authright{padding-top:calc(44px + env(safe-area-inset-top,0px));padding-bottom:calc(44px + env(safe-area-inset-bottom,0px))}
.socialbtn{min-height:54px;border-radius:13px}
.showpass{min-height:44px;min-width:52px}
.authswitch button{min-height:44px;padding:10px 6px}
.palitem{min-height:48px}
@media(min-width:1440px){.wrap{max-width:1160px}.shell{grid-template-columns:264px minmax(0,1fr)}h1{font-size:32px}}
@media(max-width:1100px) and (min-width:921px){.shell{grid-template-columns:216px minmax(0,1fr)}.wrap{padding:26px 22px calc(80px + env(safe-area-inset-bottom,0px))}.grid{grid-template-columns:repeat(2,1fr)}}
@media(max-width:920px){
 .side{height:auto;max-height:100dvh;padding:calc(12px + env(safe-area-inset-top,0px)) calc(14px + env(safe-area-inset-right,0px)) 12px calc(14px + env(safe-area-inset-left,0px));background:rgba(5,5,5,.92);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}
 .side nav{scroll-snap-type:x proximity;scrollbar-width:none;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain;margin:0 -4px;padding:2px 4px 6px}
 .side nav::-webkit-scrollbar{display:none}
 .side nav button{flex:0 0 auto;scroll-snap-align:start;min-height:44px;padding:10px 14px;border-radius:999px;background:#101010;border:1px solid var(--line)}
 .side nav button.on{background:#1d140d;border-color:rgba(232,112,40,.55);box-shadow:none}
 .searchbtn kbd{display:none}
 .topbar{padding:calc(10px + env(safe-area-inset-top,0px)) calc(16px + env(safe-area-inset-right,0px)) 10px calc(16px + env(safe-area-inset-left,0px))}
 .wrap{padding:20px calc(16px + env(safe-area-inset-right,0px)) calc(72px + env(safe-area-inset-bottom,0px)) calc(16px + env(safe-area-inset-left,0px))}
 .grid{grid-template-columns:repeat(2,minmax(0,1fr))}
 .authleft{padding:calc(26px + env(safe-area-inset-top,0px)) 22px 24px}
 .authleft .pill{margin-top:30px!important}
 .authleft h1{font-size:34px;margin-top:20px}
 .authright{padding:6px calc(16px + env(safe-area-inset-right,0px)) calc(44px + env(safe-area-inset-bottom,0px)) calc(16px + env(safe-area-inset-left,0px))}
 .authcard{margin-top:12px;max-width:520px}
}
@media(max-width:640px){
 select,input{font-size:16px;min-height:52px;border-radius:12px}
 button.btn,button.ghost{min-height:50px;font-size:14.5px}
 .row{gap:8px}.row>button.btn,.row>button.ghost{flex:1 1 140px}
 .endpoint{flex-direction:column}.endpoint button{width:100%}
 .card{padding:20px 18px;margin:14px 0}
 .stat{padding:15px}.stat b{font-size:23px}
 .grid{gap:10px}.grid2{gap:10px}
 .tabs{display:flex;width:100%}
 .tabs button{flex:1 0 auto;min-height:44px;padding:10px 14px}
 .authleft .feat{display:none}
 .authleft p{font-size:14.5px}
 .authcard .card{padding:22px 18px}
 .socialbtn{min-height:56px;font-size:15.5px}
 .profilehead{align-items:flex-start}
 .palette{align-items:flex-end;padding:0}
 .palbox{max-width:none;border-radius:20px 20px 0 0;padding-bottom:env(safe-area-inset-bottom,0px)}
 .pallist{max-height:52dvh}
 .palfoot{display:none}
 h1{font-size:25px}
}
@media(max-width:380px){.grid{grid-template-columns:1fr 1fr}.authleft h1{font-size:31px}.card{padding:18px 16px}}
@media(hover:hover) and (pointer:fine){.card,.stat,.ws{transition:border-color .2s ease,transform .2s ease}.stat:hover,.ws:hover{transform:translateY(-2px);border-color:#2e2e2e}}
@media(prefers-reduced-motion:reduce){button.btn:active,button.ghost:active,.socialbtn:active{transform:none}.card,.stat,.ws{transition:none}}

/* ---------- auth login v1.13: main site aesthetic ---------- */
.authshell{position:relative;background:#000}
.authshell:before{content:"";position:absolute;inset:0;pointer-events:none;background-image:radial-gradient(rgba(255,255,255,.14) 1px,transparent 1.4px);background-size:26px 26px;opacity:.16;mask-image:radial-gradient(720px 520px at 24% 18%,#000,transparent 72%);-webkit-mask-image:radial-gradient(720px 520px at 24% 18%,#000,transparent 72%)}
.authleft{position:relative;justify-content:flex-start;background:radial-gradient(680px 440px at 18% -4%,rgba(232,112,40,.17),transparent 62%),radial-gradient(520px 380px at 88% 108%,rgba(232,112,40,.07),transparent 65%),#050505}
.authnav{display:flex;align-items:center;gap:16px;position:relative;z-index:2}
.authnav .sp{flex:1}
.authnav a.navlink{color:var(--muted);font-size:13px;font-weight:600}
.authnav a.navlink:hover{color:#fff;text-decoration:none}
.authhero{position:relative;z-index:2;margin-top:52px}
.authleft h1{margin:22px 0 16px;font-size:52px}
.authleft h1 .accent{color:var(--orange)}
.authlead{max-width:540px;font-size:16px;color:#c9c9c9}
.brainviz{position:relative;max-width:540px;height:196px;margin:30px 0 6px;border:1px solid var(--line);border-radius:20px;background:linear-gradient(160deg,rgba(255,255,255,.035),rgba(255,255,255,0) 55%),#070707;overflow:hidden}
.brainviz:before{content:"";position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.16) 1px,transparent 1.3px);background-size:18px 18px;opacity:.35}
.brainviz .ring{position:absolute;left:50%;top:50%;width:150px;height:150px;transform:translate(-50%,-50%);border:1px dashed rgba(232,112,40,.4);border-radius:50%}
.brainviz .ring.r2{width:230px;height:230px;border-color:rgba(255,255,255,.09)}
.braincore{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:92px;height:92px;border-radius:50%;background:radial-gradient(circle at 34% 28%,#2a1a0e,#0d0d0d 68%);border:1px solid rgba(232,112,40,.65);box-shadow:0 0 0 8px rgba(232,112,40,.07),0 18px 44px rgba(0,0,0,.6);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;text-align:center}
.braincore .cdot{display:grid;grid-template-columns:repeat(3,5px);gap:3px}
.braincore .cdot i{width:5px;height:5px;border-radius:50%;background:#fff}
.braincore .cdot i:nth-child(3){background:var(--orange)}
.braincore .cdot i:nth-child(5){opacity:.3}
.braincore b{font-size:10px;letter-spacing:1.6px;color:#ffb27a}
.agentchip{position:absolute;display:flex;align-items:center;gap:7px;background:rgba(10,10,10,.92);border:1px solid var(--line2);border-radius:999px;padding:7px 12px;font-size:12px;font-weight:650;color:#e5e5e5;box-shadow:0 10px 26px rgba(0,0,0,.5)}
.agentchip i{width:7px;height:7px;border-radius:50%;background:var(--orange);box-shadow:0 0 8px var(--orange);flex:none}
.agentchip.a1{left:22px;top:24px}.agentchip.a2{right:22px;top:24px}
.agentchip.a3{left:22px;bottom:24px}.agentchip.a4{right:22px;bottom:24px}
.harnessrow{display:flex;flex-wrap:wrap;gap:7px;max-width:540px;margin-top:18px;position:relative;z-index:2}
.harnessrow span{font-size:11.5px;font-weight:600;color:var(--muted);border:1px solid var(--line);background:rgba(255,255,255,.02);border-radius:999px;padding:5px 10px}
.harnessrow span.hot{color:#ffb27a;border-color:rgba(232,112,40,.45)}
.authproof{display:flex;gap:26px;flex-wrap:wrap;max-width:540px;margin-top:26px;padding-top:20px;border-top:1px solid var(--line);position:relative;z-index:2}
.authproof div b{display:block;font-size:19px;letter-spacing:-.3px}
.authproof div span{color:var(--faint);font-size:12px}
.authright{position:relative;display:flex;flex-direction:column;justify-content:center;background:radial-gradient(560px 380px at 82% -6%,rgba(232,112,40,.1),transparent 62%),#000}
.authcard{width:100%;max-width:452px;margin:0 auto}
.authcard .card.maincard{position:relative;padding:30px 30px 26px;border-radius:20px;background:linear-gradient(170deg,#101010,#080808 58%);border-color:#262626;box-shadow:0 30px 80px rgba(0,0,0,.65),inset 0 1px 0 rgba(255,255,255,.05)}
.authcard .card.maincard:before{content:"";position:absolute;left:26px;right:26px;top:-1px;height:2px;border-radius:99px;background:linear-gradient(90deg,transparent,var(--orange),transparent)}
.authtabs{display:flex;width:100%;margin:0 0 22px;border-radius:12px;padding:4px}
.authtabs button{flex:1;min-height:44px;border-radius:9px;font-size:13.5px}
.authtabs button.on{background:#fff;color:#000;box-shadow:0 4px 14px rgba(255,255,255,.14)}
#authtitle{font-size:25px;letter-spacing:-.6px}
.authcard label{font-size:12px;font-weight:650;letter-spacing:.4px;color:#c9c9c9;margin:16px 0 7px}
.authcard input{background:#050505;border-color:#2b2b2b;border-radius:12px;padding:13px 14px;min-height:52px}
.authcard input:hover{border-color:#3a3a3a}
.authcard input:focus{border-color:var(--orange);background:#0a0705}
.authcard input::placeholder{color:#5c5c5c}
.passmeta{display:flex;align-items:center;gap:10px;margin-top:8px;min-height:18px}
.passbar{flex:1;height:4px;border-radius:99px;background:#1e1e1e;overflow:hidden}
.passbar i{display:block;height:100%;width:0;background:var(--orange);border-radius:99px;transition:width .2s ease}
.passhint{font-size:11.5px;color:var(--faint);white-space:nowrap}
.forgotrow{display:flex;justify-content:flex-end;margin-top:4px}
.forgotrow button{background:none;border:0;color:var(--muted);font-size:12.5px;font-weight:600;cursor:pointer;padding:8px 2px;min-height:40px}
.forgotrow button:hover{color:var(--orange)}
#authbtn{width:100%;margin-top:16px;padding:15px;font-size:15px;border-radius:13px;background:linear-gradient(180deg,#f07d33,#E87028);box-shadow:0 12px 30px rgba(232,112,40,.28),inset 0 1px 0 rgba(255,255,255,.22)}
#authbtn:hover{background:linear-gradient(180deg,#f58a45,#ef7a30)}
#authbtn:disabled{opacity:.6;cursor:wait}
#msg{display:none;border:1px solid rgba(232,112,40,.45);background:rgba(232,112,40,.1);color:#ffb27a;border-radius:12px;padding:12px 14px;margin:0 0 14px;line-height:1.5}
#msg.show{display:block}
#msg.ok{border-color:rgba(74,222,128,.4);background:rgba(74,222,128,.08);color:#8ee6a8}
.authfoot{max-width:452px;margin:16px auto 0;text-align:center;color:var(--faint);font-size:12.5px;line-height:1.6}
.authfoot a{color:var(--muted);font-weight:600}
.connectcard{margin-top:14px;border-radius:16px}
.connectcard summary{font-size:14px}
@media(max-width:920px){
 .authhero{margin-top:30px}
 .authleft h1{font-size:38px;margin-top:18px}
 .brainviz{height:176px;margin-top:24px}
 .authright{justify-content:flex-start;padding-top:18px}
 .authcard{max-width:560px}
}
@media(max-width:640px){
 .authnav a.navlink{display:none}
 .authleft h1{font-size:33px}
 .authlead{font-size:14.5px}
 .brainviz{height:164px;border-radius:16px}
 .agentchip{font-size:11px;padding:6px 10px}
 .agentchip.a1{left:12px;top:14px}.agentchip.a2{right:12px;top:14px}
 .agentchip.a3{left:12px;bottom:14px}.agentchip.a4{right:12px;bottom:14px}
 .authproof{gap:18px}
 .authcard .card.maincard{padding:24px 19px 22px;border-radius:18px}
 #authtitle{font-size:23px}
}
@media(prefers-reduced-motion:reduce){.passbar i{transition:none}}

/* ===== Dashboard 2 style: dense KPI grid, channels, plan health, feed (original) ===== */
:root{--panel:#0a0a0a;--line:#1e1e1e;--radius:10px}
.shell{grid-template-columns:232px minmax(0,1fr)}
.side{background:#070707;padding:14px 10px}
.side nav button{padding:6px 9px;font-size:13px;border-radius:7px}
.side nav button.on{background:#171717;box-shadow:inset 0 0 0 1px #262626,inset 2px 0 0 var(--orange)}
.main{background:#050505}
.wrap{max-width:1240px;padding:24px 26px 80px}
.wrap h1{font-size:26px;letter-spacing:-.6px;margin:8px 0 4px}
.card{background:#0a0a0a;border:1px solid #1e1e1e;border-radius:10px;padding:18px;margin:12px 0;box-shadow:none}
.card h2{font-size:14px;letter-spacing:-.1px}
.grid{grid-template-columns:repeat(5,minmax(0,1fr));gap:10px}
.stat{background:#0a0a0a;border:1px solid #1e1e1e;border-radius:10px;padding:14px 16px;position:relative;overflow:hidden}
.stat:before{content:"";position:absolute;left:0;top:0;bottom:0;width:2px;background:#262626}
.stat.hot:before{background:var(--orange)}
.stat .klabel{display:block;font-size:11px;text-transform:uppercase;letter-spacing:1.1px;color:var(--faint);font-weight:650}
.stat b{font-size:28px;line-height:1.15;margin:4px 0 2px;font-variant-numeric:tabular-nums}
.stat .knote{display:block;font-size:12px;color:var(--muted)}
.dash2grid{display:grid;grid-template-columns:1.25fr .85fr 1fr;gap:10px;margin:12px 0}
.dash2grid .card{margin:0;min-width:0}
.chanrow{display:grid;grid-template-columns:92px 1fr 28px;align-items:center;gap:10px;padding:7px 0;border-bottom:1px solid #161616;font-size:12.5px}
.chanrow:last-child{border-bottom:0}
.chanbar{height:6px;background:#1a1a1a;border-radius:99px;overflow:hidden}
.chanbar i{display:block;height:100%;background:linear-gradient(90deg,#8a4a22,var(--orange));border-radius:99px;min-width:2px}
.chanrow b{text-align:right;font-variant-numeric:tabular-nums}
.feedrow{display:flex;gap:9px;padding:8px 0;border-bottom:1px solid #161616;font-size:12.5px;align-items:flex-start}
.feedrow:last-child{border-bottom:0}
.feeddot{width:7px;height:7px;border-radius:50%;background:var(--orange);flex:none;margin-top:5px}
.feedrow .when{margin-left:auto;color:var(--faint);font-size:11px;white-space:nowrap}
.item{border:1px solid #1c1c1c;background:#080808;border-radius:9px;padding:12px 14px;margin:7px 0}
.item:hover{border-color:#2b2b2b}
.tabs{border-radius:9px;background:#0d0d0d}
.topbar{background:rgba(5,5,5,.86)}
@media(min-width:1440px){.wrap{max-width:1320px}}
@media(max-width:1150px){.grid{grid-template-columns:repeat(3,minmax(0,1fr))}.dash2grid{grid-template-columns:1fr 1fr}.dash2grid .card:last-child{grid-column:1/-1}}
@media(max-width:920px){.shell{grid-template-columns:1fr}.dash2grid{grid-template-columns:1fr}.grid{grid-template-columns:repeat(2,minmax(0,1fr))}.wrap{padding:18px 14px 72px}}

/* ===== v1.16 clean: 4 pages only, no dense KPI clutter ===== */
.shell{grid-template-columns:224px minmax(0,1fr)}
.wrap{max-width:920px;padding:34px 30px 90px}
.wrap h1{font-size:30px;margin:14px 0 6px}
.lead{color:var(--muted);max-width:640px;margin:0 0 8px}
.pagehead{margin-bottom:22px}
.card{padding:24px;margin:14px 0;border-radius:16px}
.card h2{font-size:16px}
.metricgrid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.metricgrid .card{margin:0}
.metric b.big{font-size:38px;display:block;letter-spacing:-1px;line-height:1.1;font-variant-numeric:tabular-nums}
.metric .mlabel{color:var(--faint);font-size:11.5px;text-transform:uppercase;letter-spacing:1.2px;font-weight:700}
.metric p{margin:6px 0 0}
.subtabs{margin:4px 0 16px}
.filegrid{display:grid;grid-template-columns:300px minmax(0,1fr);gap:14px;align-items:start}
.filelist{display:flex;flex-direction:column;gap:8px}
.filebtn{text-align:left;background:#0a0a0a;border:1px solid var(--line);border-radius:13px;padding:14px 16px;cursor:pointer;color:#fff;width:100%}
.filebtn:hover{border-color:#333}
.filebtn.on{border-color:rgba(232,112,40,.65);background:#140d08}
.filebtn h3{margin:3px 0 4px;font-size:14.5px}
.filebtn p{margin:0;font-size:12.5px;color:var(--muted);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.folderlabel{color:var(--faint);font-size:11px;text-transform:uppercase;letter-spacing:1.2px;font-weight:700;margin:16px 2px 2px}
.folderlabel:first-child{margin-top:0}
textarea{width:100%;padding:13px 14px;border-radius:12px;border:1px solid var(--line2);background:#050505;color:#fff;font-size:14px;line-height:1.65;outline:none;font-family:ui-monospace,Menlo,Consolas,monospace;resize:vertical}
textarea:focus{border-color:var(--orange);box-shadow:0 0 0 3px rgba(232,112,40,.18)}
.editor{min-height:340px}
.formgrid{display:grid;grid-template-columns:1fr 180px;gap:12px}
.simplelist .item{padding:16px 18px;border-radius:13px}
@media(max-width:920px){.shell{grid-template-columns:1fr}.wrap{padding:22px 16px 72px}.filegrid{grid-template-columns:1fr}.metricgrid{grid-template-columns:1fr 1fr}}
@media(max-width:560px){.metricgrid{grid-template-columns:1fr}.formgrid{grid-template-columns:1fr}textarea{font-size:16px}.editor{min-height:280px}}

/* ===== v1.17 upload, connectors, results, workflows ===== */
.dropzone{border:1.5px dashed #3a3a3a;border-radius:16px;padding:26px 20px;text-align:center;background:#070707;transition:.15s}
.dropzone.over{border-color:var(--orange);background:#160e07}
.dropzone b{font-size:16px}.dropzone p{margin:6px auto 14px;max-width:560px}
.uploadlist{text-align:left;margin-top:14px}
.connectorgrid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.connectorgrid .card{margin:0}
.statuschip{display:inline-flex;border:1px solid var(--line2);border-radius:99px;padding:3px 9px;font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.6px}
.statuschip.hot{color:#ffb27a;border-color:rgba(232,112,40,.5);background:rgba(232,112,40,.1)}
.pipeline{display:grid;grid-template-columns:1fr 28px 1fr 28px 1fr 28px 1fr 28px 1fr;align-items:stretch;gap:6px;margin:16px 0}
.pipenode{border:1px solid var(--line);background:#080808;border-radius:15px;padding:16px;min-height:118px}
.pipenode.hot{border-color:rgba(232,112,40,.65);background:#140d08}
.pipenode .tag{display:block;margin-bottom:7px}.pipenode p{font-size:12.5px;color:var(--muted);margin:5px 0 0}
.pipearrow{display:flex;align-items:center;justify-content:center;color:var(--orange);font-size:20px}
.resultgrid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}.resultgrid .card{margin:0}
@media(max-width:920px){.connectorgrid{grid-template-columns:1fr}.pipeline{grid-template-columns:1fr}.pipearrow{transform:rotate(90deg);min-height:26px}.resultgrid{grid-template-columns:1fr 1fr}}
@media(max-width:560px){.resultgrid{grid-template-columns:1fr}}
</style></head><body>

<!-- ================= AUTH ================= -->
<section id="auth" class="authshell">
<div class="authleft">
<div class="authnav">
<a class="logo" href="https://www.connoreai.com/"><span class="dots"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>CONNORE&nbsp;<span>MCP</span></a>
<span class="sp"></span>
<a class="navlink" href="https://www.connoreai.com/setup">Setup</a>
<a class="navlink" href="https://www.connoreai.com/">Website</a>
</div>
<div class="authhero">
<span class="pill">Live · Shared context brain</span>
<h1>The shared context brain for <span class="accent">every agent.</span></h1>
<p class="authlead">Not empty memory. Connore is the middle brain between you and your agent team: ICM file and folder context, a curated architecture library, your decisions and workflows. You control agents, tasks, handoffs, reviews and outcomes from one dashboard.</p>
<div class="brainviz" aria-hidden="true">
<span class="ring r2"></span><span class="ring"></span>
<span class="agentchip a1"><i></i>Planner</span>
<span class="agentchip a2"><i></i>Builder</span>
<span class="agentchip a3"><i></i>Reviewer</span>
<span class="agentchip a4"><i></i>Researcher</span>
<div class="braincore"><span class="cdot"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span><b>CONNORE</b></div>
</div>
<div class="endpoint" style="max-width:540px;margin-top:16px"><code>https://www.connoreai.com/mcp</code><button class="ghost" onclick="copyText('https://www.connoreai.com/mcp',this)">Copy</button></div>
<div class="harnessrow"><span class="hot">Universal MCP</span><span>Claude Code</span><span>Cursor</span><span>Codex</span><span>VS Code</span><span>Windsurf</span><span>Gemini CLI</span><span>Antigravity</span><span>HTTP API</span></div>
<div class="feat">
<div><span class="ic">◆</span><span><b>23 MCP tools, true multi-agent.</b> Basic cloud agents live inside the MCP layer with your own model key. Planner delegates with dependencies, builder claims and hands off, reviewer verifies evidence before anything counts as done.</span></div>
<div><span class="ic">◆</span><span><b>Free to start.</b> Pro $25 per user / month. Enterprise is a services as software paid pilot, set up in 3 to 4 days, priced on outcome.</span></div>
<div><span class="ic">◆</span><span><b>Not Claude only.</b> The same workspace works in every harness your team already uses.</span></div>
</div>
<div class="authproof">
<div><b>2,469+</b><span>npm downloads</span></div>
<div><b>22</b><span>MCP tools live</span></div>
<div><b>Free</b><span>workspace to start</span></div>
</div>
</div>
</div>
<div class="authright"><div class="authcard">
<p id="msg" role="status"></p>
<div class="card maincard" style="margin:0">
<div class="tabs authtabs" role="tablist"><button id="tab-signup" class="on" onclick="authTab('signup')">Create account</button><button id="tab-login" onclick="authTab('login')">Log in</button></div>
<h2 id="authtitle">Create your workspace</h2>
<p class="muted" id="authsub" style="margin-top:4px">Start free. Connect Claude Code, Cursor, Codex and every other agent in one minute.</p>
<div id="oauthbox" style="margin-top:22px">
<button class="socialbtn" id="oauth-google" onclick="oauthLogin('google')" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.9-.1-1.5-.3-2.2H12v4.3h6.5c-.1 1.1-.8 2.7-2.4 3.8l3.7 2.9c2.3-2.1 3.7-5.1 3.7-8.8z"/><path fill="#34A853" d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.7-2.9c-1 .7-2.4 1.2-4.2 1.2-3.2 0-5.9-2.1-6.8-5l-3.9 3C3.2 21.3 7.3 24 12 24z"/><path fill="#FBBC05" d="M5.2 14.4c-.2-.7-.4-1.5-.4-2.4s.1-1.7.4-2.4l-3.9-3C.5 8.2 0 10 0 12s.5 3.8 1.3 5.4l3.9-3z"/><path fill="#EA4335" d="M12 4.7c1.8 0 3 .8 3.7 1.4l3.3-3.2C17.9 1.1 15.2 0 12 0 7.3 0 3.2 2.7 1.3 6.6l3.9 3c.9-2.8 3.6-4.9 6.8-4.9z"/></svg><span id="google-label">Continue with Google</span><span class="setuptag" id="google-setup">Setup pending</span></button>
<button class="socialbtn dark hide" id="oauth-github" onclick="oauthLogin('github')" style="margin-top:10px"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5C5.7.5.5 5.7.5 12c0 5.1 3.3 9.4 7.9 10.9.6.1.8-.2.8-.6v-2c-3.2.7-3.9-1.5-3.9-1.5-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.7 1.3 3.4 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.4-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0C17.3 4.7 18.3 5 18.3 5c.6 1.6.2 2.8.1 3.1.8.8 1.2 1.8 1.2 3.1 0 4.4-2.7 5.4-5.3 1.6.4.4.8 1.1.8 2.3v3.4c0 .4.2.7.8.6a11.5 11.5 0 0 0 7.9-10.9C23.5 5.7 18.3.5 12 .5z"/></svg><span>Continue with GitHub</span></button>
<p class="small muted" id="oauth-note" style="text-align:center;margin:10px 0 0">Google sign-in is being connected. Email works now.</p>
</div>
<div class="divider">or continue with email</div>
<form onsubmit="event.preventDefault();doAuth()">
<div id="namefield"><label for="name">Name</label><input id="name" autocomplete="name" placeholder="Your name"></div>
<label for="email">Email</label><input id="email" type="email" autocomplete="email" required placeholder="you@company.com">
<label for="password">Password</label><div class="passwrap"><input id="password" type="password" autocomplete="new-password" required minlength="8" placeholder="8+ characters" oninput="passHint(this.value)"><button type="button" class="showpass" onclick="togglePass(this)">Show</button></div>
<div class="passmeta" id="passmeta"><span class="passbar"><i id="passbarfill"></i></span><span class="passhint" id="passhint">Use 8+ characters</span></div>
<div class="forgotrow hide" id="forgotrow"><button type="button" onclick="forgotPassword()">Forgot password?</button></div>
<button class="btn" id="authbtn" type="submit">Create account</button>
</form>
<p class="authswitch" id="authswitch">Already have an account? <button onclick="authTab('login')">Log in</button></p>
<div class="trustrow"><span>Better Auth</span><span>Secure session</span><span>Tokens hashed</span><span>Free to start</span></div>
<p class="small muted" style="margin-bottom:0">By continuing you agree to use Connore for your agent workspace. Billing is manual for now.</p>
</div>
<details class="connectcard"><summary>Connect any agent <span>configs fill in with your token</span></summary><p class="muted small">Create a workspace and these snippets fill in with your real token.</p><div id="configs-public"></div></details>
<p class="authfoot">One endpoint for every agent.<br><a href="https://www.connoreai.com/">connoreai.com</a> · <a href="https://www.connoreai.com/setup">Setup guide</a></p>
</div></div>
</section>

<!-- ================= APP ================= -->
<section id="app" class="shell hide">
<aside class="side">
<a class="logo" href="https://www.connoreai.com/"><span class="dots"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>CONNORE&nbsp;<span>MCP</span></a>
<div class="ws-switch"><label for="wsselect">Workspace</label><select id="wsselect" onchange="selectWs(this.value)"></select></div>
<button class="searchbtn" onclick="openPalette()"><span>⌕</span><span class="sp">Search or jump to…</span><kbd>⌘K</kbd></button>
<nav id="mainnav">
<div class="navlabel">Connore</div>
<button data-view="mcp" class="on" onclick="setView('mcp')"><span class="ic">⇄</span>MCP</button>
<button data-view="agents" onclick="setView('agents')"><span class="ic">◎</span>Agents<span class="cnt" id="cnt-agents"></span></button>
<button data-view="workspace" onclick="setView('workspace')"><span class="ic">▦</span>Context Workspace</button>
<button data-view="files" onclick="setView('files')"><span class="ic">▤</span>Context Files<span class="cnt" id="cnt-context"></span></button>
<button data-view="connectors" onclick="setView('connectors')"><span class="ic">⬡</span>Connectors</button>
<button data-view="results" onclick="setView('results')"><span class="ic">✓</span>Results<span class="cnt" id="cnt-results"></span></button>
<button data-view="workflows" onclick="setView('workflows')"><span class="ic">⛓</span>Workflows</button>
<div class="navlabel">Account</div>
<button data-view="profile" onclick="setView('profile')"><span class="ic">◉</span>Profile</button>
<button onclick="logout()"><span class="ic">↪</span>Log out</button>
</nav>
<div class="sidefoot">
<div id="topuser" class="hide"><button class="userchip" onclick="setView('profile')"><span class="avatar sm" id="topavatar">C</span><span style="min-width:0"><span id="topname" style="font-weight:650;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"></span><span class="small muted" id="topplan"></span></span></button></div>
</div>
</aside>

<div class="main">
<header class="topbar"><span class="crumb">Connore MCP / <b id="crumb">MCP</b></span><span class="sp"></span>
<span class="small muted" style="font-family:ui-monospace,Menlo,monospace">www.connoreai.com/mcp</span>
<button class="ghost" onclick="copyText('https://www.connoreai.com/mcp',this)">Copy endpoint</button>
<button class="btn" onclick="focusCreate()">+ Workspace</button></header>
<main class="wrap">
<p id="appmsg" role="status" style="color:#ffb27a;min-height:20px;font-weight:600;font-size:13px;margin:0 0 6px"></p>

<div id="view-mcp">
<div class="pagehead"><span class="pill" id="planpill">Free plan</span>
<h1 id="greeting">MCP</h1>
<p class="lead" id="subline"></p></div>
<div class="card"><h2>Your MCP endpoint</h2>
<p class="muted">One endpoint, one workspace token, every agent. Claude Code, Cursor, Codex, VS Code, Windsurf, Gemini CLI, Antigravity, any MCP client.</p>
<div class="endpoint"><code>https://www.connoreai.com/mcp</code><button class="ghost" onclick="copyText('https://www.connoreai.com/mcp',this)">Copy</button></div></div>
<div class="card"><div class="row between"><h2>Workspaces</h2><span class="muted small" id="wscount"></span></div>
<div id="wslist"></div>
<div class="row" style="margin-top:16px;align-items:flex-end"><div style="flex:1;min-width:240px"><label for="wsname" style="margin-top:0">New workspace name</label><input id="wsname" placeholder="My agent team"></div>
<button class="btn" onclick="createWs()">Create free workspace</button></div>
<div id="tokenbox" class="hide"><p><strong>Copy this token now. It is shown once.</strong> The old token stops working after rotation.</p>
<div class="endpoint"><code id="token"></code><button class="ghost" onclick="copyText(state.token,this)">Copy</button></div></div></div>
<div class="card"><h2>Connect an agent</h2>
<p class="muted">Pick your harness. Configs fill in with your token after you create or rotate a workspace token.</p>
<div id="configs-app"></div></div>
</div>

<div id="view-agents" class="hide">
<div class="pagehead"><span class="pill">Agents</span>
<h1>Agents</h1>
<p class="lead">Connected agents and basic cloud agents in this workspace. Tasks, handoffs, reviews and outcomes live here too.</p></div>
<div class="tabs subtabs" id="agenttabs">
<button data-atab="agents" class="on" onclick="setTab('agents')">Agents</button>
<button data-atab="tasks" onclick="setTab('tasks')">Tasks</button>
<button data-atab="messages" onclick="setTab('messages')">Handoffs</button>
<button data-atab="reviews" onclick="setTab('reviews')">Reviews</button>
<button data-atab="outcomes" onclick="setTab('outcomes')">Outcomes</button>
</div>
<div class="simplelist" id="detail"></div>
</div>

<div id="view-workspace" class="hide">
<div class="pagehead"><span class="pill">Context Workspace</span>
<h1 id="wstitle">Context Workspace</h1>
<p class="lead">The shared brain at a glance. Each metric has its own section.</p></div>
<div id="metrics"></div>
<div class="card"><h2>Recent activity</h2><div id="activitylist"></div></div>
</div>

<div id="view-files" class="hide">
<div class="pagehead"><span class="pill">Context File System</span>
<h1>Context Files</h1>
<p class="lead">ICM folders your agents read before they work. Edit a file and every connected agent sees the new version.</p></div>
<div class="row between" style="margin-bottom:14px"><span class="muted small" id="filecount"></span>
<button class="btn" onclick="newFile()">+ New file</button></div>

<div class="dropzone" id="dropzone">
<b>Upload files or a folder</b>
<p class="muted small">Text, Markdown, CSV and JSON in v1. Files are parsed into editable Context Files your agents can search. PDF and DOCX are not parsed yet.</p>
<div class="row" style="justify-content:center">
<button class="btn" onclick="document.getElementById('upload-files').click()">Upload files</button>
<button class="ghost" onclick="document.getElementById('upload-folder').click()">Upload folder</button>
<select id="upload-type" style="width:auto;min-width:170px"><option value="reference">Folder: reference</option><option value="architecture">Folder: architecture</option><option value="product">Folder: product</option><option value="decision">Folder: decision</option><option value="workflow">Folder: workflow</option><option value="memory">Folder: memory</option><option value="note">Folder: note</option></select>
</div>
<input id="upload-files" type="file" multiple accept=".txt,.md,.markdown,.csv,.json,.log,.yaml,.yml,text/plain,text/markdown,text/csv,application/json" class="hide" onchange="queueUploads(this.files);this.value=''">
<input id="upload-folder" type="file" webkitdirectory directory multiple class="hide" onchange="queueUploads(this.files);this.value=''">
<div class="uploadlist" id="uploadlist"></div>
</div>
<div class="filegrid">
<div class="filelist" id="filelist"></div>
<div class="card" style="margin:0" id="editorcard">
<h2 id="editortitle">Select a file</h2>
<p class="small muted" id="editormeta">Or create a new context file.</p>
<div class="formgrid">
<div><label for="file-title">Title</label><input id="file-title" placeholder="Architecture"></div>
<div><label for="file-type">Folder</label><select id="file-type">
<option value="architecture">architecture</option><option value="product">product</option>
<option value="decision">decision</option><option value="workflow">workflow</option>
<option value="memory">memory</option><option value="reference">reference</option>
<option value="note">note</option></select></div>
</div>
<label for="file-tags">Tags, comma separated</label><input id="file-tags" placeholder="backend, auth">
<label for="file-body">File content</label>
<textarea id="file-body" class="editor" placeholder="Write the context every agent should know..."></textarea>
<div class="row" style="margin-top:16px">
<button class="btn" id="filesave" onclick="saveFile()">Save file</button>
<button class="ghost" id="filedelete" onclick="deleteFile()">Delete</button>
</div>
</div>
</div>
</div>


<div id="view-connectors" class="hide">
<div class="pagehead"><span class="pill">Connectors</span>
<h1>Connectors</h1>
<p class="lead">Bring source data into the shared brain, and send reviewed results back out. Google Drive, Sheets and Docs are first. Status is honest: setup pending means no data is syncing yet.</p></div>
<div class="card"><h2>Recommended order</h2><p class="muted">1. Google Drive, Sheets, Docs for company context and outputs. 2. GitHub and Linear for build work. 3. Notion and Slack for knowledge and handoffs. 4. Supabase, Stripe, Vercel, Gmail and Calendar as workflows need them.</p></div>
<div class="connectorgrid" id="connectorgrid"></div>
</div>

<div id="view-results" class="hide">
<div class="pagehead"><span class="pill">Agent Results</span>
<h1>Results</h1>
<p class="lead">What agents actually produced: outcomes, evidence, reviews, task state and activity data in one clean page.</p></div>
<div id="resultmetrics"></div>
<div class="row" style="margin:14px 0"><button class="ghost" onclick="downloadResults('json')">Download results JSON</button><button class="ghost" onclick="downloadResults('csv')">Download outcomes CSV</button><button class="ghost" onclick="setView('agents');setTab('outcomes')">Open outcomes in Agents</button></div>
<div class="card"><h2>Latest outcomes</h2><div id="resultlist" class="simplelist"></div></div>
<div class="card"><h2>Review evidence</h2><div id="resultreviews" class="simplelist"></div></div>
</div>

<div id="view-workflows" class="hide">
<div class="pagehead"><span class="pill">Workflows</span>
<h1>Workflows</h1>
<p class="lead">Connect a source to the context brain, agent roles, review and an output. Running a workflow creates real delegated tasks with dependencies in this workspace.</p></div>
<div class="pipeline" id="pipelineviz"></div>
<div class="card"><h2>Create workflow</h2>
<div class="formgrid"><div><label for="wf-name">Name</label><input id="wf-name" placeholder="Drive brief to reviewed doc"></div>
<div><label for="wf-source">Source</label><select id="wf-source"><option>Google Drive</option><option>Google Sheets</option><option>Google Docs</option><option>GitHub</option><option>Notion</option><option>Slack</option><option>Linear</option><option>Context Files</option><option>Manual prompt</option></select></div></div>
<label for="wf-goal">Goal</label><textarea id="wf-goal" rows="3" placeholder="What outcome should this workflow produce?"></textarea>
<div class="formgrid"><div><label for="wf-roles">Agent roles, comma separated</label><input id="wf-roles" value="planner, builder, reviewer"></div>
<div><label for="wf-output">Output</label><select id="wf-output"><option>Google Docs</option><option>Google Sheets</option><option>GitHub PR</option><option>Notion page</option><option>Slack message</option><option>Linear update</option><option>Context File</option><option>Result only</option></select></div></div>
<button class="btn" onclick="createWorkflow()" style="margin-top:16px">Save workflow</button>
<p class="small muted">Connector outputs are recorded as the destination. Until that connector OAuth is completed, agents save the result in Connore and a human sends it out.</p></div>
<div class="card"><h2>Saved workflows</h2><div id="workflowlist" class="simplelist"></div></div>
</div>

<div id="view-profile" class="hide">
<span class="pill">Account</span>
<h1>Profile</h1>
<div class="grid2" style="margin-top:16px">
<div class="card" style="margin:0"><div class="profilehead"><div class="avatar" id="avatar">C</div>
<div><h2 id="profilename"></h2><p id="profileemail" style="margin:0" class="muted"></p><span class="tag" id="profileplan"></span></div></div>
<dl class="kv">
<dt>Plan</dt><dd id="kvplan"></dd>
<dt>Workspaces</dt><dd id="kvws"></dd>
<dt>Agents</dt><dd id="kvagents"></dd>
<dt>Context rows</dt><dd id="kvcontext"></dd>
<dt>Open tasks</dt><dd id="kvtasks"></dd>
<dt>Outcomes</dt><dd id="kvoutcomes"></dd>
<dt>Member since</dt><dd id="kvsince"></dd>
</dl>
<p class="small muted">Need Pro team sync or an Enterprise multi-agent pilot? <a href="https://cal.com/connoreai/15min">Book a meet</a> or email connoreaiofficial@gmail.com.</p>
<button class="ghost" onclick="logout()">Log out</button></div>
<div>
<div class="card" style="margin-top:0"><h2>Sign-in methods</h2><div id="providers"></div><p class="small muted">Link Google to use the same workspace, agents and tokens with one click.</p></div>
<div class="card"><h2>Edit profile</h2>
<label for="editname">Name</label><input id="editname" autocomplete="name" placeholder="Your name">
<label>Email</label><input id="editemail" disabled>
<button class="btn" onclick="saveProfile()" style="margin-top:16px">Save name</button></div>
<div class="card"><h2>Change password</h2>
<label for="curpass">Current password</label><input id="curpass" type="password" autocomplete="current-password">
<label for="newpass">New password (8+ characters)</label><input id="newpass" type="password" autocomplete="new-password">
<button class="btn" onclick="changePassword()" style="margin-top:16px">Change password</button>
<p class="small muted">Other sessions are signed out when you change your password.</p></div>
</div></div></div>
</main>
</div>
</section>

<!-- command palette -->
<div id="palette" class="palette hide" onclick="if(event.target===this)closePalette()">
<div class="palbox" role="dialog" aria-label="Command palette">
<input id="palinput" placeholder="Jump to overview, agents, connect, profile…" autocomplete="off">
<div class="pallist" id="pallist"></div>
<div class="palfoot"><span><kbd>↑</kbd><kbd>↓</kbd> navigate</span><span><kbd>↵</kbd> open</span><span><kbd>esc</kbd> close</span></div>
</div></div>

<script>
const base=location.hostname.endsWith('workers.dev')?'':'/mcp';
const $=id=>document.getElementById(id);
const state={user:null,workspaces:[],selected:null,overview:null,token:'YOUR_TOKEN',authMode:'signup',tab:'agents',view:'mcp',oauth:{},fileId:null,files:[],connectors:[],workflows:[],uploads:[]};
function esc(v){return String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
async function api(path,opts){opts=opts||{};const r=await fetch(base+path,{method:opts.method||'GET',credentials:'same-origin',headers:{'content-type':'application/json'},body:opts.body===undefined?undefined:JSON.stringify(opts.body)});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||('HTTP '+r.status));return d}
function msg(t,ok){['msg','appmsg'].forEach(id=>{const m=$(id);if(m){m.textContent=t||'';m.className=(t?'show ':'')+(ok?'ok':'')}})}
function copyText(t,btn){navigator.clipboard.writeText(t).then(()=>{if(btn&&btn.textContent.length<24){const o=btn.textContent;btn.textContent='Copied ✓';setTimeout(()=>btn.textContent=o,1400)}})}
function authTab(mode){state.authMode=mode;$('tab-signup').classList.toggle('on',mode==='signup');$('tab-login').classList.toggle('on',mode==='login');$('namefield').classList.toggle('hide',mode==='login');$('forgotrow').classList.toggle('hide',mode!=='login');$('passmeta').classList.toggle('hide',mode==='login');$('authtitle').textContent=mode==='signup'?'Create your workspace':'Welcome back';$('authsub').textContent=mode==='signup'?'Start free. Connect Claude Code, Cursor, Codex and every other agent in one minute.':'Log in to your shared context brain for every agent.';$('authbtn').textContent=mode==='signup'?'Create account':'Log in';$('password').autocomplete=mode==='signup'?'new-password':'current-password';$('authswitch').innerHTML=mode==='signup'?'Already have an account? <button onclick="authTab(\\'login\\')">Log in</button>':'New to Connore? <button onclick="authTab(\\'signup\\')">Create account</button>';msg('')}
function passHint(v){let n=0;if(v.length>=8)n++;if(v.length>=12)n++;if(/[A-Z]/.test(v)&&/[a-z]/.test(v))n++;if(/[0-9]/.test(v))n++;if(/[^A-Za-z0-9]/.test(v))n++;$('passbarfill').style.width=(n*20)+'%';$('passhint').textContent=v.length<8?'Use 8+ characters':n>=4?'Strong password':n>=3?'Good password':'Add length, numbers or symbols'}
function togglePass(btn){const p=$('password');p.type=p.type==='password'?'text':'password';btn.textContent=p.type==='password'?'Show':'Hide'}
async function doAuth(){const btn=$('authbtn');const label=btn.textContent;try{msg('');btn.disabled=true;btn.textContent=state.authMode==='signup'?'Creating workspace...':'Logging in...';await api('/auth/'+state.authMode,{method:'POST',body:{name:$('name').value,email:$('email').value,password:$('password').value}});await loadAll();msg('Signed in.',true)}catch(e){msg(e.message)}finally{btn.disabled=false;btn.textContent=label}}
async function oauthLogin(provider){const btn=$('oauth-'+provider);try{msg('');if(btn){btn.disabled=true;$('google-label').textContent='Opening Google…'}const r=await fetch('/mcp/auth/ba/sign-in/social',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({provider:provider,callbackURL:'/mcp/dashboard',newUserCallbackURL:'/mcp/dashboard',errorCallbackURL:'/mcp/dashboard'})});const d=await r.json().catch(()=>({}));if(d.url){location.href=d.url;return}throw new Error(d.message||d.error||'Google sign-in is not configured yet.')}catch(e){msg(e.message);if(btn)btn.disabled=false;$('google-label').textContent='Continue with Google'}}
async function linkGoogle(){try{msg('');const r=await fetch('/mcp/auth/ba/link-social',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({provider:'google',callbackURL:'/mcp/dashboard'})});const d=await r.json().catch(()=>({}));if(d.url){location.href=d.url;return}throw new Error(d.message||d.error||'Log in again, then link Google.')}catch(e){msg(e.message)}}
async function showOauth(){try{const r=await fetch('/mcp/health');const h=await r.json();state.oauth=h.oauthSetup||{};const ps=h.oauthProviders||[];const g=$('oauth-google');if(ps.includes('google')){g.disabled=false;$('google-setup').classList.add('hide');$('oauth-note').textContent='One click. Same workspace, every agent.'}if(ps.includes('github'))$('oauth-github').classList.remove('hide')}catch(e){}}
(function(){const q=new URLSearchParams(location.search);const err=q.get('error');if(err)msg(err==='account_not_linked'?'That Google email already has a Connore account. Log in with email, then link Google in Profile.':'Google sign-in did not finish. Try again or use email.')})();
showOauth();
if(location.pathname.endsWith('/login'))authTab('login');else if(location.pathname.endsWith('/signup'))authTab('signup');
async function logout(){try{await api('/auth/logout',{method:'POST',body:{}})}catch(e){}location.reload()}
function initials(u){return (u&&u.initials)||'C'}
function setAvatar(el,u){if(!el)return;el.classList.toggle('hasimg',Boolean(u&&u.image));el.innerHTML=u&&u.image?'<img src="'+esc(u.image)+'" alt="" referrerpolicy="no-referrer" onerror="this.remove()">':esc(initials(u))}
function renderProviders(u){const box=$('providers');if(!box)return;const ps=(u&&u.authProviders)||[];const googleOn=state.oauth&&state.oauth.google&&state.oauth.google.configured;let html='<div class="providerrow"><span class="dotok"></span><span style="flex:1"><b>Email</b><br><span class="small muted">'+esc(u.email)+'</span></span><span class="tag">'+(ps.includes('credential')?'Connected':'Available')+'</span></div>';html+='<div class="providerrow"><span class="'+(ps.includes('google')?'dotok':'')+'" style="width:8px;height:8px;border-radius:50%;background:'+(ps.includes('google')?'#4ade80':'#444')+'"></span><span style="flex:1"><b>Google</b><br><span class="small muted">'+(ps.includes('google')?'Connected to this account':googleOn?'Link for one-click login':'Setup pending on Connore')+'</span></span>'+(ps.includes('google')?'<span class="tag">Connected</span>':googleOn?'<button class="ghost" onclick="linkGoogle()">Connect Google</button>':'<span class="setuptag">Pending</span>')+'</div>';box.innerHTML=html}
function planLabel(u){return u&&u.plan?u.plan.label+' plan':'Free plan'}
async function loadAll(){
 const d=await api('/auth/me');state.user=d.user;state.workspaces=d.workspaces||[];
 $('auth').classList.add('hide');$('app').classList.remove('hide');$('topuser').classList.remove('hide');
 renderUser();renderStats();renderWorkspaces();
 if(!state.selected&&state.workspaces.length)state.selected=state.workspaces[0].id;
 $('wsselect').innerHTML=state.workspaces.length?state.workspaces.map(w=>'<option value="'+esc(w.id)+'">'+esc(w.name)+'</option>').join(''):'<option value="">No workspace yet</option>';
 if(state.selected)$('wsselect').value=state.selected;
 await loadOverview();renderConfigs();
}
function renderUser(){const u=state.user;const name=u.name||u.email;
 setAvatar($('topavatar'),u);setAvatar($('avatar'),u);renderProviders(u);
 $('topname').textContent=name;$('topplan').textContent=planLabel(u);
 $('planpill').textContent=planLabel(u);
 $('greeting').textContent='MCP';
 $('subline').textContent=u.email+' · '+(u.workspacesCount||0)+' workspace'+((u.workspacesCount===1)?'':'s')+' · planner, builder, reviewer and researcher in one shared context brain.';
 $('profilename').textContent=name;$('profileemail').textContent=u.email;$('profileplan').textContent=planLabel(u);
 $('editname').value=u.name||'';$('editemail').value=u.email;
 $('kvplan').textContent=u.plan?(u.plan.label+' · '+u.plan.price):'Free';
 $('kvws').textContent=u.workspacesCount||0;
 const us=u.usage||{};$('kvagents').textContent=us.agents||0;$('kvcontext').textContent=us.contextRows||0;
 $('kvtasks').textContent=us.openTasks||0;$('kvoutcomes').textContent=us.outcomes||0;
 $('kvsince').textContent=u.createdAt?String(u.createdAt).slice(0,10):'';
 $('cnt-agents').textContent=us.agents||0;$('cnt-context').textContent=us.contextRows||0;if($('cnt-results'))$('cnt-results').textContent=us.outcomes||0;
 renderMetrics();
}
function renderStats(){renderMetrics()}
function metricCard(label,value,note,extra){
 return '<div class="card metric"><span class="mlabel">'+esc(label)+'</span><b class="big">'+esc(value)+'</b><p class="muted">'+esc(note)+'</p>'+(extra||'')+'</div>'}
function renderMetrics(){
 const box=$('metrics');if(!box)return;
 const o=state.overview,w=state.workspaces.find(x=>x.id===state.selected);
 if($('wstitle'))$('wstitle').textContent=w?w.name:'Context Workspace';
 const c=(o&&o.workspace&&o.workspace.counts)||(w&&w.counts)||{};
 const l=(w&&w.limits)||{};
 const agents=o?o.agents.length:(c.agents||0);
 const cloud=o?o.agents.filter(a=>a.cloud).length:0;
 const files=o?o.context.length:(c.contextRows||0);
 box.innerHTML='<div class="metricgrid">'
 +metricCard('Agents',agents,cloud+' cloud · '+(agents-cloud)+' connected',usageBar('Agents used',agents,l.maxAgents||0))
 +metricCard('Context files',files,'ICM folders every agent reads',usageBar('Files used',files,l.maxContextRows||0))
 +metricCard('Open tasks',c.openTasks||0,(c.blockedTasks||0)+' blocked · '+(c.inReviewTasks||0)+' in review',usageBar('Open tasks used',c.openTasks||0,l.maxOpenTasks||0))
 +metricCard('Outcomes',c.outcomes||0,(c.doneTasks||0)+' tasks done · '+(c.reviews||0)+' reviews')
 +'</div>';
 const al=$('activitylist');
 if(al)al.innerHTML=o&&o.activity&&o.activity.length?o.activity.slice(0,8).map(a=>'<div class="feedrow"><span class="feeddot"></span><span><b>'+esc(a.actor||'agent')+'</b> <span class="muted">'+esc(a.action||'')+'</span></span><span class="when">'+esc(String(a.at||'').slice(5,16).replace('T',' '))+'</span></div>').join(''):'<p class="muted">No activity yet. Connect an agent or create a cloud agent.</p>';
}
function usageBar(label,used,max){const pct=max?Math.min(100,Math.round(used/max*100)):0;
 return '<div class="row between small"><span class="muted">'+esc(label)+'</span><span>'+esc(used)+' / '+esc(max)+'</span></div><div class="bar"><i style="width:'+pct+'%"></i></div>'}
function renderWorkspaces(){
 $('wscount').textContent=state.workspaces.length+' total';
 if(!state.workspaces.length){$('wslist').innerHTML='<div class="empty">No workspace yet.<br>Create your first free workspace below, then connect an agent in one minute.</div>';return}
 $('wslist').innerHTML=state.workspaces.map(w=>'<div class="item"><span class="tag">'+esc(w.tier)+'</span><h3>'+esc(w.name)+'</h3>'
  +'<p class="small muted">'+(w.id===state.selected?'Selected workspace':'')+' created '+esc(String(w.createdAt||'').slice(0,10))+'</p>'
  +'<div class="row"><button class="ghost" onclick="selectWs(\\''+esc(w.id)+'\\')">Select</button>'
  +'<button class="ghost" onclick="rotate(\\''+esc(w.id)+'\\')">Rotate token</button></div></div>').join('');
}
async function createWs(){try{msg('');const d=await api('/workspaces',{method:'POST',body:{name:$('wsname').value||'My agent team'}});state.selected=d.workspace.id;showToken(d.token);await loadAll();showToken(d.token);msg('Workspace created. Copy the token now.',true)}catch(e){msg(e.message)}}
async function rotate(id){if(!confirm('Rotate this workspace token? The old token will stop working immediately.'))return;
 try{const d=await api('/workspaces/'+encodeURIComponent(id)+'/rotate',{method:'POST',body:{}});state.selected=id;await loadAll();showToken(d.token);msg('Token rotated. Copy the new token now.',true)}catch(e){msg(e.message)}}
function showToken(t){state.token=t;$('tokenbox').classList.remove('hide');$('token').textContent=t;renderConfigs();$('tokenbox').scrollIntoView({behavior:'smooth'})}
function focusCreate(){setView('mcp');setTimeout(()=>{const i=$('wsname');i.scrollIntoView({behavior:'smooth',block:'center'});i.focus()},60)}
async function selectWs(id){state.selected=id;$('wsselect').value=id;renderWorkspaces();await loadOverview()}
async function loadOverview(){
 if(!state.selected){state.overview=null;$('detail').innerHTML='<div class="empty">Create a workspace on the MCP page first.</div>';renderMetrics();renderFiles();return}
 try{state.overview=await api('/workspaces/'+encodeURIComponent(state.selected)+'/overview')}catch(e){state.overview=null;msg(e.message)}
 renderDetail();renderMetrics();renderFiles();renderResults();renderWorkflows();
}
function setTab(tab){state.tab=tab;document.querySelectorAll('#agenttabs button').forEach(b=>b.classList.toggle('on',b.dataset.atab===tab));renderDetail()}
function navDetail(tab){if(tab==='context'){setView('files');return}if(tab==='activity'){setView('workspace');return}setView('agents');setTab(tab)}
function empty(t){return '<div class="empty">'+esc(t)+'</div>'}

function cloudAgentForm(){
 return '<div class="item" style="border-color:#3a2417"><span class="tag">cloud agents</span><h3>Create a basic agent in the MCP layer</h3>'
 +'<p class="small muted">It registers in this workspace, claims tasks, reads shared context, hands off and records outcome evidence. Bring your own model key: encrypted at rest, never shown again. Basic runtime only, no code execution.</p>'
 +'<div class="row" style="flex-wrap:wrap;gap:8px"><input id="ca-name" placeholder="Name e.g. cloud-builder" style="flex:1;min-width:160px">'
 +'<select id="ca-role"><option>builder</option><option>planner</option><option>reviewer</option><option>researcher</option><option>generalist</option></select>'
 +'<select id="ca-provider"><option value="openai">OpenAI</option><option value="anthropic">Anthropic</option><option value="openrouter">OpenRouter</option><option value="custom">Custom OpenAI-compatible</option></select>'
 +'<input id="ca-model" placeholder="Model e.g. gpt-4o-mini" style="flex:1;min-width:150px"></div>'
 +'<div class="row" style="flex-wrap:wrap;gap:8px"><input id="ca-key" type="password" placeholder="BYO provider API key" autocomplete="off" style="flex:1;min-width:180px">'
 +'<input id="ca-base" placeholder="Base URL (custom only)" style="flex:1;min-width:180px">'
 +'<select id="ca-access"><option value="read">Context: read</option><option value="read_write">Context: read + write</option><option value="none">Context: none</option></select></div>'
 +'<textarea id="ca-prompt" placeholder="System prompt: who this agent is and how it works" rows="2" style="width:100%"></textarea>'
 +'<div class="row"><button onclick="createCloudAgent()">Create cloud agent</button></div></div>';
}
async function createCloudAgent(){try{msg('');const d=await api('/workspaces/'+encodeURIComponent(state.selected)+'/cloud-agents',{method:'POST',body:{name:$('ca-name').value,role:$('ca-role').value,provider:$('ca-provider').value,model:$('ca-model').value||undefined,apiKey:$('ca-key').value||undefined,baseUrl:$('ca-base').value||undefined,contextAccess:$('ca-access').value,systemPrompt:$('ca-prompt').value||undefined}});msg(d.note,true);await loadOverview()}catch(e){msg(e.message)}}
async function runCloudAgent(id){try{msg('Running cloud agent...');const d=await api('/workspaces/'+encodeURIComponent(state.selected)+'/cloud-agents/'+encodeURIComponent(id)+'/run',{method:'POST',body:{}});msg(d.note||'Cloud run finished.',true);await loadOverview()}catch(e){msg(e.message);await loadOverview()}}
async function runCloudPrompt(id){const prompt=prompt('Prompt for this cloud agent');if(!prompt)return;try{msg('Running cloud agent...');const d=await api('/workspaces/'+encodeURIComponent(state.selected)+'/cloud-agents/'+encodeURIComponent(id)+'/run',{method:'POST',body:{prompt}});msg('Done. Output saved as outcome evidence.',true);await loadOverview()}catch(e){msg(e.message)}}
async function deleteCloudAgent(id){if(!confirm('Delete this cloud agent? Its tasks and outcomes stay.'))return;try{await api('/workspaces/'+encodeURIComponent(state.selected)+'/cloud-agents/'+encodeURIComponent(id),{method:'DELETE'});msg('Cloud agent deleted.',true);await loadOverview()}catch(e){msg(e.message)}}
function renderDetail(){
 const o=state.overview;if(!o){$('detail').innerHTML=empty('No workspace selected yet.');return}
 const tab=state.tab;let html='';
 if(tab==='agents'){
  html=cloudAgentForm()+(o.agents.length?o.agents.map(a=>'<div class="item"><span class="tag">'+esc(a.role||'generalist')+' · '+(a.cloud?'cloud agent':esc(a.harness||'agent'))+'</span><h3>'+esc(a.name)+'</h3><p>'+esc(a.cloud?(a.systemPrompt||'Basic agent inside the MCP layer'):(a.role==='planner'?'Plans and delegates':a.role==='builder'?'Claims and ships':a.role==='reviewer'?'Verifies evidence before done':a.role==='researcher'?'Gathers context for the team':'Multi-agent team member'))+'</p><p class="small muted">'+(a.cloud?esc(a.provider||'')+' / '+esc(a.model||'')+' · context '+esc(a.contextAccess||'read')+' · '+(a.hasApiKey?'key saved '+(a.apiKeyHint||''):'no key yet')+' · '+(a.runCount||0)+' runs':'Last seen '+esc(String(a.lastSeenAt||'').slice(0,16).replace('T',' ')))+'</p>'+(a.cloud?'<div class="row"><button class="ghost" onclick="runCloudAgent(\\''+esc(a.id)+'\\')">Run next task</button><button class="ghost" onclick="runCloudPrompt(\\''+esc(a.id)+'\\')">Run prompt</button><button class="ghost" onclick="deleteCloudAgent(\\''+esc(a.id)+'\\')">Delete</button></div>':'')+'</div>').join('')
  :empty('No agents yet. Create a basic cloud agent above, or connect Claude Code, Cursor, Codex or any MCP client.'));
 }else if(tab==='context'){
  html=empty('Context lives in Context Files. Open that page to edit the file system.');
 }else if(tab==='tasks'){
  html=o.tasks.length?o.tasks.map(t=>'<div class="item"><span class="tag">'+esc(t.status)+(t.ready===false?' · blocked':'')+' · '+esc(t.priority||'normal')+(t.requiredRole?' · '+esc(t.requiredRole):'')+'</span><h3>'+esc(t.title)+'</h3><p>'+esc(t.description||t.result||'')+'</p>'+(t.acceptanceCriteria?'<p class="small"><b>Acceptance:</b> '+esc(t.acceptanceCriteria)+'</p>':'')+(t.blockedBy&&t.blockedBy.length?'<p class="small muted">Blocked by: '+esc(t.blockedBy.map(b=>b.title).join(', '))+'</p>':'')+'<p class="small muted">'+esc(t.delegatedBy?t.delegatedBy+' → ':'')+esc(t.assigneeName||'Unassigned')+(t.reviewerName?' · reviewer '+esc(t.reviewerName):t.reviewRequired?' · review required':'')+' · '+esc(String(t.createdAt||'').slice(0,10))+'</p></div>').join('')
  :empty('No tasks yet. A planner delegates with connore_plan_create, builders claim ready tasks, reviewers verify before done.');
 }else if(tab==='outcomes'){
  html=o.outcomes.length?o.outcomes.map(x=>'<div class="item"><span class="tag">'+esc(x.verdict)+'</span><h3>'+esc(x.summary)+'</h3><p>'+esc(x.evidence||'')+'</p><p class="small muted">'+esc(x.agentName||'agent')+' · '+esc(String(x.createdAt||'').slice(0,10))+'</p></div>').join('')
  :empty('No outcomes yet. Completed tasks record evidence here so agents learn what worked.');
 }else if(tab==='messages'){
  const msgs=o.messages||[];
  html=msgs.length?msgs.map(m=>'<div class="item"><span class="tag">'+esc(m.type||'message')+'</span><h3>'+esc(m.subject||(m.from+' → '+(m.toAgentName||m.toRole||'broadcast')))+'</h3><p>'+esc(m.body||'')+'</p><p class="small muted">'+esc(m.from||'agent')+' → '+esc(m.toAgentName||m.toRole||'broadcast')+' · '+esc(String(m.createdAt||'').slice(0,16).replace('T',' '))+'</p></div>').join('')
  :empty('No handoffs yet. Agents message each other with connore_message_send and hand tasks over with connore_handoff.');
 }else if(tab==='reviews'){
  const revs=o.reviews||[];
  html=revs.length?revs.map(r=>'<div class="item"><span class="tag">'+esc(r.verdict)+'</span><h3>Reviewed by '+esc(r.reviewerName||'reviewer')+'</h3><p>'+esc(r.feedback||r.evidence||'Verified against acceptance criteria.')+'</p><p class="small muted">Task '+esc(r.taskId||'')+' · '+esc(String(r.createdAt||'').slice(0,16).replace('T',' '))+'</p></div>').join('')
  :empty('No reviews yet. Tasks with a reviewer land in in_review; approval with connore_task_review makes them done and unblocks dependents.');
 }else{
  html=o.activity.length?o.activity.map(a=>'<div class="item"><span class="tag">'+esc(a.action)+'</span><h3>'+esc(a.actor||'agent')+'</h3><p class="small muted">'+esc(a.detail&&(a.detail.title||a.detail.to||a.detail.assignee||a.detail.reviewer||'')||'')+' · '+esc(String(a.at||'').slice(0,16).replace('T',' '))+'</p></div>').join('')
  :empty('No activity yet. Agent registrations, saves, claims and completions will appear here.');
 }
 $('detail').innerHTML=html;
}
function setView(view){
 state.view=view;
 ['mcp','agents','workspace','files','connectors','results','workflows','profile'].forEach(v=>$('view-'+v).classList.toggle('hide',v!==view));
 document.querySelectorAll('#mainnav [data-view]').forEach(b=>b.classList.toggle('on',b.dataset.view===view));
 $('crumb').textContent={mcp:'MCP',agents:'Agents',workspace:'Context Workspace',files:'Context Files',connectors:'Connectors',results:'Results',workflows:'Workflows',profile:'Profile'}[view]||view;
 if(view==='files')loadFiles();
 if(view==='workspace')renderMetrics();
 if(view==='connectors')loadConnectors();
 if(view==='results')renderResults();
 if(view==='workflows'){loadWorkflows();renderPipeline()} 
 window.scrollTo({top:0,behavior:'smooth'});
}
/* ---- Context Files: editable file system over context rows ---- */
async function loadFiles(){
 if(!state.selected){state.files=[];renderFiles();return}
 try{const d=await api('/workspaces/'+encodeURIComponent(state.selected)+'/context');state.files=d.files||[]}
 catch(e){state.files=(state.overview&&state.overview.context)||[]}
 renderFiles();
}
function renderFiles(){
 const list=$('filelist');if(!list)return;
 const files=state.files.length?state.files:((state.overview&&state.overview.context)||[]);
 $('filecount').textContent=files.length+' files';
 if(!files.length){list.innerHTML='<div class="empty">No context files yet.<br>Create your first file, agents will read it before they work.</div>';return}
 const folders=['architecture','product','decision','workflow','memory','reference','note'];
 let html='';
 folders.forEach(f=>{
  const inFolder=files.filter(x=>(x.type||'memory')===f);
  if(!inFolder.length)return;
  html+='<div class="folderlabel">'+esc(f)+'/</div>'+inFolder.map(x=>
   '<button class="filebtn'+(x.id===state.fileId?' on':'')+'" onclick="openFile(\\''+esc(x.id)+'\\')"><span class="tag">'+esc(x.type||'memory')+'</span><h3>'+esc(x.title)+'</h3><p>'+esc(x.preview||String(x.body||'').slice(0,140))+'</p></button>').join('');
 });
 list.innerHTML=html;
}
function openFile(id){
 const files=state.files.length?state.files:((state.overview&&state.overview.context)||[]);
 const f=files.find(x=>x.id===id);if(!f)return;
 state.fileId=id;
 $('editortitle').textContent=f.title;
 $('editormeta').textContent=(f.type||'memory')+' · v'+(f.version||1)+' · '+(f.author||'agent')+' · '+String(f.updatedAt||'').slice(0,10);
 $('file-title').value=f.title||'';$('file-type').value=f.type||'memory';
 $('file-tags').value=(f.tags||[]).join(', ');$('file-body').value=f.body||'';
 $('filesave').textContent='Save changes';$('filedelete').classList.remove('hide');
 renderFiles();
}
function newFile(){
 state.fileId=null;
 $('editortitle').textContent='New context file';
 $('editormeta').textContent='Saved to this workspace. Every agent can search it.';
 $('file-title').value='';$('file-type').value='architecture';$('file-tags').value='';$('file-body').value='';
 $('filesave').textContent='Create file';$('filedelete').classList.add('hide');
 renderFiles();$('file-title').focus();
}
async function saveFile(){
 if(!state.selected){msg('Create a workspace on the MCP page first.');return}
 const payload={title:$('file-title').value,type:$('file-type').value,body:$('file-body').value,
  tags:$('file-tags').value.split(',').map(t=>t.trim()).filter(Boolean)};
 try{
  const d=state.fileId
   ?await api('/workspaces/'+encodeURIComponent(state.selected)+'/context/'+encodeURIComponent(state.fileId),{method:'PATCH',body:payload})
   :await api('/workspaces/'+encodeURIComponent(state.selected)+'/context',{method:'POST',body:payload});
  msg('File saved. Agents see the new version now.',true);
  await loadOverview();await loadFiles();if(d.file)openFile(d.file.id);
 }catch(e){msg(e.message)}
}
async function deleteFile(){
 if(!state.fileId)return;
 if(!confirm('Delete this context file? Agents will no longer see it.'))return;
 try{await api('/workspaces/'+encodeURIComponent(state.selected)+'/context/'+encodeURIComponent(state.fileId),{method:'DELETE'});
  msg('File deleted.',true);state.fileId=null;newFile();await loadOverview();await loadFiles();
 }catch(e){msg(e.message)}
}

/* ---- v1.17 uploads, connectors, results, workflows ---- */
async function queueUploads(fileList){
 const files=[...fileList];if(!files.length)return;
 if(!state.selected){msg('Create a workspace on the MCP page first.');return}
 const allowed=['txt','md','markdown','csv','json','log','yaml','yml'];
 const payload=[];const skipped=[];
 for(const f of files.slice(0,50)){
  const ext=f.name.toLowerCase().split('.').pop();
  if(!allowed.includes(ext)||f.size>500000){skipped.push(f.name);continue}
  payload.push({name:f.name,path:f.webkitRelativePath||f.name,type:$('upload-type').value,content:await f.text()});
 }
 if(!payload.length){msg('No supported files. Upload text, Markdown, CSV or JSON under 500KB each.');return}
 $('uploadlist').innerHTML='<p class="small muted">Uploading '+payload.length+' files...</p>';
 try{
  const d=await api('/workspaces/'+encodeURIComponent(state.selected)+'/context/upload',{method:'POST',body:{files:payload,type:$('upload-type').value}});
  $('uploadlist').innerHTML=d.files.map(f=>'<div class="item"><span class="tag">'+esc(f.type)+' · '+esc(f.parsed||'text')+'</span><h3>'+esc(f.title)+'</h3><p class="small muted">'+esc(f.path||f.title)+'</p></div>').join('')
   +(skipped.length?'<p class="small muted">Skipped unsupported or large: '+esc(skipped.slice(0,8).join(', '))+'</p>':'');
  msg(d.files.length+' files uploaded into Context Files.',true);
  await loadOverview();await loadFiles();
 }catch(e){msg(e.message);$('uploadlist').innerHTML=''}
}
(function(){const dz=document.getElementById('dropzone');if(!dz)return;
 ['dragenter','dragover'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.add('over')}));
 ['dragleave','drop'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.remove('over')}));
 dz.addEventListener('drop',e=>queueUploads(e.dataTransfer.files));
})();
async function loadConnectors(){
 const grid=$('connectorgrid');if(!grid)return;
 if(!state.selected){grid.innerHTML='<div class="empty">Create a workspace on the MCP page first.</div>';return}
 try{const d=await api('/workspaces/'+encodeURIComponent(state.selected)+'/connectors');state.connectors=d.connectors||[]}
 catch(e){msg(e.message);state.connectors=[]}
 grid.innerHTML=state.connectors.map(c=>'<div class="card"><div class="row between"><span class="tag">'+esc(c.group)+(c.recommended?' · recommended':'')+'</span><span class="statuschip'+(c.status==='setup_pending'?'':' hot')+'">'+esc(c.status.replaceAll('_',' '))+'</span></div>'
  +'<h2 style="margin-top:10px">'+esc(c.name)+'</h2><p class="muted">'+esc(c.purpose)+'</p>'
  +'<p class="small"><b>Source:</b> '+esc(c.source)+'<br><b>Output:</b> '+esc(c.output)+'<br><b>Scopes:</b> '+esc(c.scopes)+'</p>'
  +'<p class="small muted">'+esc(c.note)+'</p>'
  +'<div class="row"><button class="ghost" onclick="saveConnector(\\''+esc(c.id)+'\\')">'+(c.saved?'Saved to workspace':'Save connector plan')+'</button>'
  +(c.saved?'<button class="ghost" onclick="removeConnector(\\''+esc(c.id)+'\\')">Remove</button>':'')+'</div></div>').join('');
}
async function saveConnector(id){try{const d=await api('/workspaces/'+encodeURIComponent(state.selected)+'/connectors',{method:'POST',body:{connectorId:id}});msg(d.note,true);await loadConnectors()}catch(e){msg(e.message)}}
async function removeConnector(id){try{await api('/workspaces/'+encodeURIComponent(state.selected)+'/connectors/'+encodeURIComponent(id),{method:'DELETE'});msg('Connector plan removed.',true);await loadConnectors()}catch(e){msg(e.message)}}
function renderResults(){
 const box=$('resultmetrics');if(!box)return;const o=state.overview;
 const outcomes=(o&&o.outcomes)||[],tasks=(o&&o.tasks)||[],reviews=(o&&o.reviews)||[],agents=(o&&o.agents)||[];
 const done=tasks.filter(t=>t.status==='done').length;
 const approved=reviews.filter(r=>r.verdict==='approved').length;
 box.innerHTML='<div class="resultgrid">'
  +metricCard('Outcomes',outcomes.length,'Evidence saved by agents')
  +metricCard('Tasks done',done,tasks.length+' total tasks')
  +metricCard('Reviews',reviews.length,approved+' approved')
  +metricCard('Agents',agents.length,agents.filter(a=>a.cloud).length+' cloud agents')
  +'</div>';
 $('resultlist').innerHTML=outcomes.length?outcomes.slice(0,20).map(x=>'<div class="item"><span class="tag">'+esc(x.verdict||'outcome')+'</span><h3>'+esc(x.summary)+'</h3><p>'+esc(x.evidence||'')+'</p><p class="small muted">'+esc(x.agentName||'agent')+' · '+esc(String(x.createdAt||'').slice(0,16).replace('T',' '))+'</p></div>').join(''):'<div class="empty">No results yet. Run a cloud agent or complete a delegated task.</div>';
 $('resultreviews').innerHTML=reviews.length?reviews.slice(0,20).map(r=>'<div class="item"><span class="tag">'+esc(r.verdict)+'</span><h3>Reviewed by '+esc(r.reviewerName||'reviewer')+'</h3><p>'+esc(r.feedback||r.evidence||'Verified against acceptance criteria.')+'</p><p class="small muted">'+esc(String(r.createdAt||'').slice(0,16).replace('T',' '))+'</p></div>').join(''):'<div class="empty">No review evidence yet.</div>';
}
function downloadResults(kind){
 const o=state.overview||{};let text,name,type;
 if(kind==='csv'){
  const rows=[['createdAt','agent','verdict','summary','evidence'],...((o.outcomes||[]).map(x=>[x.createdAt,x.agentName||'',x.verdict||'',x.summary||'',x.evidence||'']))];
  text=rows.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\\n');name='connore-outcomes.csv';type='text/csv';
 }else{text=JSON.stringify({exportedAt:new Date().toISOString(),workspace:o.workspace,outcomes:o.outcomes,tasks:o.tasks,reviews:o.reviews,activity:o.activity},null,2);name='connore-results.json';type='application/json'}
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();URL.revokeObjectURL(a.href);
}
function renderPipeline(wf){
 const el=$('pipelineviz');if(!el)return;
 const source=wf?wf.source:'Google Drive / Sheets / Docs';
 const roles=wf?(wf.roles||[]).join(' → '):'planner → builder → reviewer';
 const output=wf?wf.output:'Docs / Sheets / GitHub / Slack';
 const nodes=[['Source',source,'Drive, Sheets, Docs, GitHub, Notion, Slack, Linear or Context Files.'],
  ['Context brain','Connore MCP','ICM files, decisions, workflows and outcome evidence.'],
  ['Agents',roles,'Connected agents or basic cloud agents claim delegated tasks.'],
  ['Review','Evidence gate','Reviewer approves or requests changes before done.'],
  ['Output',output,'Reviewed result saved in Connore, then sent to the destination app.']];
 el.innerHTML=nodes.map((n,i)=>(i?'<div class="pipearrow">→</div>':'')+'<div class="pipenode'+(i===1?' hot':'')+'"><span class="tag">'+esc(n[0])+'</span><h3>'+esc(n[1])+'</h3><p>'+esc(n[2])+'</p></div>').join('');
}
async function loadWorkflows(){
 if(!state.selected){state.workflows=[];renderWorkflows();return}
 try{const d=await api('/workspaces/'+encodeURIComponent(state.selected)+'/workflows');state.workflows=d.workflows||[]}
 catch(e){state.workflows=(state.overview&&state.overview.workflows)||[]}
 renderWorkflows();renderPipeline(state.workflows[0]);
}
function renderWorkflows(){
 const el=$('workflowlist');if(!el)return;
 const list=state.workflows.length?state.workflows:((state.overview&&state.overview.workflows)||[]);
 el.innerHTML=list.length?list.map(w=>'<div class="item"><span class="tag">'+esc(w.source)+' → '+esc(w.output)+'</span><h3>'+esc(w.name)+'</h3><p>'+esc(w.goal)+'</p><p class="small muted">'+esc((w.roles||[]).join(' → '))+' · '+(w.runCount||0)+' runs</p><div class="row"><button class="btn" onclick="runWorkflow(\\''+esc(w.id)+'\\')">Run workflow</button><button class="ghost" onclick="renderPipelineById(\\''+esc(w.id)+'\\')">View pipeline</button><button class="ghost" onclick="deleteWorkflow(\\''+esc(w.id)+'\\')">Delete</button></div></div>').join(''):'<div class="empty">No workflows yet. Create one above.</div>';
}
function renderPipelineById(id){const w=(state.workflows||[]).find(x=>x.id===id);renderPipeline(w);window.scrollTo({top:0,behavior:'smooth'})}
async function createWorkflow(){
 if(!state.selected){msg('Create a workspace on the MCP page first.');return}
 try{const d=await api('/workspaces/'+encodeURIComponent(state.selected)+'/workflows',{method:'POST',body:{name:$('wf-name').value,source:$('wf-source').value,goal:$('wf-goal').value,output:$('wf-output').value,roles:$('wf-roles').value.split(',').map(x=>x.trim()).filter(Boolean)}});
  msg('Workflow saved.',true);await loadWorkflows();renderPipeline(d.workflow);
 }catch(e){msg(e.message)}
}
async function runWorkflow(id){
 try{msg('Creating workflow tasks...');const d=await api('/workspaces/'+encodeURIComponent(state.selected)+'/workflows/'+encodeURIComponent(id)+'/run',{method:'POST',body:{}});
  msg(d.note,true);await loadOverview();await loadWorkflows();setView('agents');setTab('tasks');
 }catch(e){msg(e.message)}
}
async function deleteWorkflow(id){if(!confirm('Delete this workflow? Tasks and results stay.'))return;
 try{await api('/workspaces/'+encodeURIComponent(state.selected)+'/workflows/'+encodeURIComponent(id),{method:'DELETE'});msg('Workflow deleted.',true);await loadWorkflows()}catch(e){msg(e.message)}}
async function saveProfile(){try{const d=await api('/auth/profile',{method:'PATCH',body:{name:$('editname').value}});state.user=d.user;state.workspaces=d.workspaces||state.workspaces;renderUser();renderStats();msg('Profile saved.',true)}catch(e){msg(e.message)}}
async function changePassword(){try{await api('/auth/change-password',{method:'POST',body:{currentPassword:$('curpass').value,newPassword:$('newpass').value}});$('curpass').value='';$('newpass').value='';msg('Password changed. Other sessions signed out.',true)}catch(e){msg(e.message)}}
const MCP_URL='https://www.connoreai.com/mcp';
function snippets(t){const h={Authorization:'Bearer '+t};const j=o=>JSON.stringify(o,null,2);return [
{name:'Claude Code',where:'terminal',code:'claude mcp add --transport http connore '+MCP_URL+' --header "Authorization: Bearer '+t+'"'},
{name:'Cursor',where:'.cursor/mcp.json',code:j({mcpServers:{connore:{url:MCP_URL,headers:h}}})},
{name:'Codex',where:'terminal, or ~/.codex/config.toml',code:'export CONNORE_TOKEN='+t+'\\ncodex mcp add connore --url '+MCP_URL+' --bearer-token-env-var CONNORE_TOKEN\\n\\n# or in ~/.codex/config.toml:\\n[mcp_servers.connore]\\nurl = "'+MCP_URL+'"\\nbearer_token_env_var = "CONNORE_TOKEN"'},
{name:'VS Code',where:'.vscode/mcp.json',code:j({servers:{connore:{type:'http',url:MCP_URL,headers:h}}})},
{name:'Windsurf',where:'~/.codeium/windsurf/mcp_config.json',code:j({mcpServers:{connore:{serverUrl:MCP_URL,headers:h}}})},
{name:'Gemini CLI',where:'terminal, or ~/.gemini/settings.json',code:'gemini mcp add --transport http --header "Authorization: Bearer '+t+'" connore '+MCP_URL+'\\n\\n# or in ~/.gemini/settings.json:\\n'+j({mcpServers:{connore:{httpUrl:MCP_URL,headers:h}}})},
{name:'Antigravity',where:'~/.gemini/config/mcp_config.json',code:j({mcpServers:{connore:{serverUrl:MCP_URL,headers:h}}})},
{name:'Any MCP client',where:'generic MCP JSON',code:j({mcpServers:{connore:{type:'http',url:MCP_URL,headers:h}}})},
{name:'HTTP API',where:'curl, no MCP client needed',code:'curl -X POST '+MCP_URL+' -H "Authorization: Bearer '+t+'" -H "content-type: application/json" -d \\''+JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'connore_search',arguments:{query:'architecture'}}})+'\\''}
]}
function renderConfigsInto(el,t){if(!el)return;el.innerHTML='';snippets(t).forEach((s,i)=>{const d=document.createElement('details');if(i===0)d.open=true;const sum=document.createElement('summary');sum.textContent=s.name+' ';const w=document.createElement('span');w.textContent=s.where;sum.appendChild(w);const c=document.createElement('code');c.textContent=s.code;const b=document.createElement('button');b.className='ghost';b.textContent='Copy';b.onclick=()=>copyText(s.code,b);d.append(sum,c,b);el.appendChild(d)})}
function renderConfigs(){renderConfigsInto($('configs-public'),state.token);renderConfigsInto($('configs-app'),state.token)}
/* command palette */
const palActions=[
 {ic:'⇄',label:'MCP',hint:'endpoint + connect',run:()=>setView('mcp')},
 {ic:'◎',label:'Agents',hint:'cloud + connected',run:()=>setView('agents')},
 {ic:'☑',label:'Tasks',hint:'agents',run:()=>navDetail('tasks')},
 {ic:'✉',label:'Handoffs',hint:'agents',run:()=>navDetail('messages')},
 {ic:'◈',label:'Reviews',hint:'agents',run:()=>navDetail('reviews')},
 {ic:'✓',label:'Outcomes',hint:'agents',run:()=>navDetail('outcomes')},
 {ic:'▦',label:'Context Workspace',hint:'metrics',run:()=>setView('workspace')},
 {ic:'▤',label:'Context Files',hint:'editable',run:()=>setView('files')},
 {ic:'+',label:'New context file',hint:'files',run:()=>{setView('files');newFile()}},
 {ic:'⧉',label:'Copy MCP endpoint',hint:'mcp',run:()=>copyText(MCP_URL)},
 {ic:'+',label:'Create workspace',hint:'mcp',run:()=>focusCreate()},
 {ic:'⬡',label:'Connectors',hint:'drive sheets docs',run:()=>setView('connectors')},
 {ic:'✓',label:'Results',hint:'outcomes data',run:()=>setView('results')},
 {ic:'⛓',label:'Workflows',hint:'pipeline',run:()=>setView('workflows')},
 {ic:'◉',label:'Profile',hint:'account',run:()=>setView('profile')},
 {ic:'↪',label:'Log out',hint:'account',run:()=>logout()}
];
let palSel=0,palFiltered=palActions;
function openPalette(){$('palette').classList.remove('hide');$('palinput').value='';renderPal('');setTimeout(()=>$('palinput').focus(),30)}
function closePalette(){$('palette').classList.add('hide')}
function renderPal(q){palFiltered=palActions.filter(a=>a.label.toLowerCase().includes(q.toLowerCase()));palSel=0;
 $('pallist').innerHTML=palFiltered.length?palFiltered.map((a,i)=>'<button class="palitem'+(i===palSel?' sel':'')+'" data-i="'+i+'"><span class="ic">'+a.ic+'</span>'+esc(a.label)+'<small>'+esc(a.hint)+'</small></button>').join(''):'<div class="empty" style="border:0">No matches.</div>';
 document.querySelectorAll('.palitem').forEach(el=>{el.onclick=()=>{closePalette();palFiltered[+el.dataset.i].run()};el.onmouseenter=()=>{palSel=+el.dataset.i;markPal()}})}
function markPal(){document.querySelectorAll('.palitem').forEach((el,i)=>el.classList.toggle('sel',i===palSel))}
$('palinput').addEventListener('input',e=>renderPal(e.target.value));
document.addEventListener('keydown',e=>{
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(!$('app').classList.contains('hide'))openPalette();return}
 if(!$('palette').classList.contains('hide')){
  if(e.key==='Escape')closePalette();
  else if(e.key==='ArrowDown'){e.preventDefault();palSel=Math.min(palFiltered.length-1,palSel+1);markPal()}
  else if(e.key==='ArrowUp'){e.preventDefault();palSel=Math.max(0,palSel-1);markPal()}
  else if(e.key==='Enter'&&palFiltered[palSel]){closePalette();palFiltered[palSel].run()}
  return}
 if(e.key==='Enter'&&!$('auth').classList.contains('hide'))doAuth()});
renderConfigs();
async function forgotPassword(){const email=$('email').value;if(!email){msg('Enter your email first, then tap Forgot password.');return}
 try{const d=await api('/auth/forgot-password',{method:'POST',body:{email}});msg(d.emailConfigured?'If that account exists, a reset link is on its way.':'Reset email is not configured yet. Email connoreaiofficial@gmail.com and we will send a reset link.',true)}catch(e){msg(e.message)}}
(async()=>{const q=new URLSearchParams(location.search);
 if(q.get('verify')){try{await api('/auth/verify-email',{method:'POST',body:{token:q.get('verify')}});msg('Email verified. Log in to continue.',true)}catch(e){msg('Verification link invalid or expired.')}}
 if(q.get('reset')){const pw=prompt('Set a new password (8+ characters)');if(pw){try{await api('/auth/reset-password',{method:'POST',body:{token:q.get('reset'),newPassword:pw}});msg('Password reset. Log in with the new password.',true)}catch(e){msg(e.message)}}}
 if(q.get('invite')){try{await api('/auth/accept-invite',{method:'POST',body:{token:q.get('invite')}});msg('Invite accepted. Reloading workspace list.',true);await loadAll()}catch(e){msg('Log in with the invited email, then open the invite link again. ('+e.message+')')}}
})();
loadAll().catch(()=>{});
</script></body></html>
`;
}
const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, PATCH, OPTIONS",
  "access-control-allow-headers": "authorization, content-type, mcp-session-id, mcp-protocol-version",
  "access-control-expose-headers": "mcp-session-id",
};
const json = (status, obj, headers = {}) => {
  const h = new Headers({ "content-type": "application/json",
    "x-content-type-options": "nosniff", "referrer-policy": "no-referrer", ...CORS });
  for (const [k,v] of Object.entries(headers)) {
    if (Array.isArray(v)) v.forEach(x => h.append(k,x)); else h.set(k,v);
  }
  return new Response(JSON.stringify(obj), { status, headers: h });
};

const rateBuckets = new Map();
function rateLimited(key, limit = 600, windowMs = 60_000) {
  const t = Date.now();
  const bucket = (rateBuckets.get(key) || []).filter((x) => t - x < windowMs);
  bucket.push(t); rateBuckets.set(key, bucket);
  return bucket.length > limit;
}

async function handleRequest(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    if (csrfBlocked(request, path)) return json(403, { error: "cross-origin request blocked" });
    try {
      if (request.method === "GET" && (path === "/health" || path === "/")) {
        return json(200, { ok: true, service: "connore-mcp", version: VERSION,
          transport: "streamable-http (JSON)", mcpEndpoint: "/mcp", dashboard: "/mcp/dashboard", universal: true, positioning: "shared-context-brain", notEmptyMemory: true, contextEnhancement: ["icm-file-folder-context","curated-architecture-library","outcome-evidence","user-controlled-dashboard"], clients: ["Claude Code","Cursor","Codex","VS Code","Windsurf","Gemini CLI","Antigravity","any MCP client","HTTP API"], auth: env.BETTER_AUTH_SECRET ? "Better Auth email+password (OAuth ready), legacy sessions migrated; workspace bearer token or per-agent api key for MCP" : "legacy email+password (set BETTER_AUTH_SECRET to enable Better Auth); workspace bearer token or per-agent api key for MCP", authProvider: env.BETTER_AUTH_SECRET ? "better-auth" : "legacy-fallback", oauthProviders: Object.keys(oauthProviders(env)), googleConfigured: oauthSetup(env).google.configured, oauthSetup: oauthSetup(env), infraConfigured: Boolean(env.BETTER_AUTH_API_KEY), infraPlugin: env.BETTER_AUTH_API_KEY ? "@better-auth/infra dash" : "installed, awaiting BETTER_AUTH_API_KEY secret", emailConfigured: emailConfigured(env), dashboardPages: ["mcp","agents","context-workspace","context-files","connectors","results","workflows","profile"], connectors: connectorCatalog(env).map(c=>({id:c.id,name:c.name,status:c.status,configured:c.configured})), cloudAgents: { enabled: true, providers: Object.keys(CLOUD_PROVIDERS), byoKeyEncrypted: true, runtime: "basic agents inside the MCP layer" }, backend: ["better-auth","google-oauth","account-linking","password-reset","email-verification","members-invites-roles","per-agent-api-keys","audit-logs","usage-metering","persistent-rate-limits","admin","export-import","sessions","multi-agent-orchestration","roles-planner-builder-reviewer-researcher","delegated-tasks-dependencies","handoffs-messages","review-verification","cloud-agents-byo-key","context-file-upload","connectors-catalog","agent-results","workflow-pipelines"],
          tiers: { free: TIERS.free, pro: { price: "$25/user/month", ...TIERS.pro }, enterprise: { price: "custom paid pilot", ...TIERS.enterprise } } });
      }
      await ensureSchema(env.DB);

      if (request.method === "GET" && (path === "/dashboard" || path === "/login" || path === "/signup")) {
        return new Response(dashboardHtml(), { headers: { "content-type":"text/html; charset=utf-8", "cache-control":"no-store", "x-content-type-options":"nosniff", "referrer-policy":"no-referrer", "x-frame-options":"DENY" } });
      }

      if (path.startsWith("/auth/")) {
        const ip = request.headers.get("cf-connecting-ip") || "unknown";
        if (path === "/auth/ba" || path.startsWith("/auth/ba/")) {
          const auth = getAuth(env);
          if (!auth) return json(503, { error: "Better Auth is not configured yet (BETTER_AUTH_SECRET missing); legacy auth remains available" });
          const sub = path.slice("/auth/ba".length) || "/";
          // Migrate legacy account first so Better Auth sign-in verifies the
          // copied PBKDF2 credential, and direct sign-up cannot duplicate it.
          if (request.method === "POST" && (sub === "/sign-in/email" || sub === "/sign-up/email")) {
            const peek = await request.clone().json().catch(() => ({}));
            const em = normEmail(peek.email);
            const legacy = em ? await userByEmail(env.DB, em) : null;
            if (legacy && sub === "/sign-up/email")
              return json(409, { error: "account already exists, log in instead" });
            if (legacy) await ensureBetterAuthUser(env.DB, legacy);
          }
          const rewritten = new Request(`https://www.connoreai.com${BA_BASE_PATH}${sub}${url.search}`, request);
          const res = await auth.handler(rewritten);
          if (res.ok && (sub === "/sign-up/email" || sub === "/sign-in/email" || sub === "/get-session")) {
            try {
              const data = await res.clone().json();
              if (data && data.user) await syncLegacyUser(env.DB, data.user);
            } catch {}
          }
          return res;
        }
        if (request.method === "GET" && path === "/auth/me") {
          const user = await sessionUser(request, env, { rotate: true });
          if (!user) return json(401, { error: "not signed in" });
          const headers = user._sessionCookie ? { "set-cookie": user._sessionCookie } : {};
          return json(200, await profilePayload(env.DB, user), headers);
        }
        if (request.method === "PATCH" && path === "/auth/profile") {
          const user = await sessionUser(request, env);
          if (!user) return json(401, { error: "not signed in" });
          const body = await request.json().catch(() => ({}));
          const name = optStr(body.name, 120);
          if (!name) return json(400, { error: "name is required" });
          user.name = name; user.updatedAt = now();
          await saveUser(env.DB, user);
          await env.DB.prepare(`UPDATE ba_users SET name = ?, "updatedAt" = ? WHERE email = ?`)
            .bind(name, now(), user.email).run().catch(() => {});
          return json(200, await profilePayload(env.DB, user));
        }
        if (request.method === "POST" && path === "/auth/change-password") {
          const user = await sessionUser(request, env);
          if (!user) return json(401, { error: "not signed in" });
          if (await checkRate(env.DB, `chpw:${user.id}`, 10)) return json(429, { error: "too many attempts, try again in a minute" });
          const body = await request.json().catch(() => ({}));
          const current = String(body.currentPassword || ""), next = String(body.newPassword || "");
          if (next.length < 8) return json(400, { error: "new password must be at least 8 characters" });
          if (!(await verifyAnyPassword(env.DB, user, current))) return json(401, { error: "current password is incorrect" });
          await setPasswordEverywhere(env.DB, user, next);
          await deleteAllSessions(env.DB, user);
          const auth = getAuth(env);
          if (auth) {
            const res = await auth.handler(baRequest(request, "/sign-in/email", { email: user.email, password: next }));
            if (res.ok) return json(200, { ok: true }, { "set-cookie": setCookiesOf(res) });
          }
          const sess = await createSession(env.DB, user.id);
          return json(200, { ok: true }, { "set-cookie": sessionCookie(sess.token) });
        }
        if (request.method === "POST" && path === "/auth/logout") {
          const auth = getAuth(env);
          if (auth) { try { await auth.handler(baRequest(request, "/sign-out", {})); } catch {} }
          const token = sessionTokenFromRequest(request);
          if (token) await env.DB.prepare(`DELETE FROM sessions WHERE token_hash=?`).bind(await sha256(token)).run();
          return json(200, { ok: true }, { "set-cookie": clearSessionCookies() });
        }

        if (request.method === "POST" && path === "/auth/forgot-password") {
          if (await checkRate(env.DB, `forgot:${ip}`, 10)) return json(429, { error: "too many attempts, try again in a minute" });
          const body = await request.json().catch(() => ({}));
          const email = normEmail(body.email);
          // Always 200: never reveal whether the account exists.
          if (email) {
            const user = await userByEmail(env.DB, email);
            if (user) {
              const rt = await createAuthToken(env.DB, user.id, "reset", 3600e3);
              await sendEmail(env, email, "Reset your Connore password",
                `Reset your Connore password: https://www.connoreai.com/mcp/dashboard?reset=${rt.token}\nLink expires in 1 hour. If you did not ask, ignore this.`);
              await auditLog(env.DB, { userId: user.id, actor: email, action: "auth.password_reset_requested" });
            }
          }
          return json(200, { ok: true, emailConfigured: emailConfigured(env),
            note: emailConfigured(env) ? "If that account exists, a reset link was sent." :
              "Email sending is not configured on the MCP worker yet (set RESEND_API_KEY secret). Admin can issue a reset link via POST /admin/users/:id/reset-link." });
        }
        if (request.method === "POST" && path === "/auth/reset-password") {
          if (await checkRate(env.DB, `reset:${ip}`, 10)) return json(429, { error: "too many attempts" });
          const body = await request.json().catch(() => ({}));
          const next = String(body.newPassword || "");
          if (next.length < 8) return json(400, { error: "new password must be at least 8 characters" });
          const consumed = await consumeAuthToken(env.DB, body.token, "reset");
          if (!consumed) return json(400, { error: "reset link invalid, expired or already used" });
          const user = await userById(env.DB, consumed.userId);
          if (!user) return json(400, { error: "account not found" });
          user.emailVerified = true;
          await setPasswordEverywhere(env.DB, user, next);
          await env.DB.prepare(`UPDATE ba_users SET "emailVerified" = 1, "updatedAt" = ? WHERE email = ?`)
            .bind(now(), user.email).run().catch(() => {});
          await deleteAllSessions(env.DB, user);
          await auditLog(env.DB, { userId: user.id, actor: user.email, action: "auth.password_reset" });
          return json(200, { ok: true, note: "Password reset. All sessions signed out; log in again." });
        }
        if (request.method === "POST" && path === "/auth/verify-email") {
          const body = await request.json().catch(() => ({}));
          const consumed = await consumeAuthToken(env.DB, body.token, "verify");
          if (!consumed) return json(400, { error: "verification link invalid, expired or already used" });
          const user = await userById(env.DB, consumed.userId);
          if (!user) return json(400, { error: "account not found" });
          user.emailVerified = true; user.updatedAt = now();
          await saveUser(env.DB, user);
          await env.DB.prepare(`UPDATE ba_users SET "emailVerified" = 1, "updatedAt" = ? WHERE email = ?`)
            .bind(now(), user.email).run().catch(() => {});
          await auditLog(env.DB, { userId: user.id, actor: user.email, action: "auth.email_verified" });
          return json(200, { ok: true, emailVerified: true });
        }
        if (request.method === "POST" && path === "/auth/resend-verification") {
          const user = await sessionUser(request, env);
          if (!user) return json(401, { error: "not signed in" });
          if (user.emailVerified !== false) return json(200, { ok: true, emailVerified: true });
          if (await checkRate(env.DB, `verify:${user.id}`, 5, 3600)) return json(429, { error: "too many verification emails" });
          const vt = await createAuthToken(env.DB, user.id, "verify", 7 * 864e5);
          const sent = await sendEmail(env, user.email, "Verify your Connore email",
            `Verify your Connore account: https://www.connoreai.com/mcp/dashboard?verify=${vt.token}\nLink expires in 7 days.`);
          return json(200, { ok: true, emailConfigured: emailConfigured(env), sent });
        }
        if (request.method === "POST" && path === "/auth/accept-invite") {
          const user = await sessionUser(request, env);
          if (!user) return json(401, { error: "log in with the invited email first, then open the invite link again" });
          const body = await request.json().catch(() => ({}));
          const consumed = await consumeAuthToken(env.DB, body.token, "invite");
          if (!consumed) return json(400, { error: "invite link invalid, expired or already used" });
          const { workspaceId, role, email } = consumed.data;
          if (email && email !== user.email) return json(403, { error: `invite was sent to ${email}; log in with that email` });
          const ws = await workspaceById(env.DB, workspaceId);
          if (!ws) return json(404, { error: "workspace not found" });
          if (ws.ownerId !== user.id) {
            const member = { id: `mem_${ws.id}_${user.id}`.slice(0, 80), workspaceId: ws.id, userId: user.id,
              email: user.email, role: ["admin", "member", "viewer"].includes(role) ? role : "member", joinedAt: now() };
            await persist(env.DB, [["member", member]]);
          }
          await auditLog(env.DB, { workspaceId: ws.id, userId: user.id, actor: user.email, action: "member.invite_accepted", detail: { role } });
          return json(200, { ok: true, workspace: publicWorkspace(ws), role: ws.ownerId === user.id ? "owner" : role });
        }
        if (request.method === "GET" && path === "/auth/sessions") {
          const user = await sessionUser(request, env);
          if (!user) return json(401, { error: "not signed in" });
          const { results } = await env.DB.prepare(`SELECT expires_at FROM sessions WHERE user_id = ?`).bind(user.id).all();
          const ba = await env.DB.prepare(`SELECT "expiresAt" AS expires_at FROM ba_sessions WHERE "userId" IN (SELECT id FROM ba_users WHERE email = ?)`)
            .bind(user.email).all().catch(() => ({ results: [] }));
          const all = [...(results || []), ...(ba.results || [])];
          return json(200, { sessions: all.map((r) => ({ expiresAt: r.expires_at })), count: all.length });
        }
        if (request.method === "DELETE" && path === "/auth/sessions") {
          const user = await sessionUser(request, env);
          if (!user) return json(401, { error: "not signed in" });
          const cur = sessionTokenFromRequest(request);
          const keep = cur ? await sha256(cur) : "";
          await env.DB.prepare(`DELETE FROM sessions WHERE user_id = ? AND token_hash != ?`).bind(user.id, keep).run();
          const baCookie = (request.headers.get("cookie") || "").match(/connore\.session_token=([^;.]+)/);
          const baKeep = baCookie ? decodeURIComponent(baCookie[1]) : "";
          await env.DB.prepare(`DELETE FROM ba_sessions WHERE "userId" IN (SELECT id FROM ba_users WHERE email = ?) AND token != ?`)
            .bind(user.email, baKeep).run().catch(() => {});
          await auditLog(env.DB, { userId: user.id, actor: user.email, action: "auth.sessions_revoked" });
          return json(200, { ok: true, note: "Other sessions signed out." });
        }
        if (request.method === "POST" && (path === "/auth/signup" || path === "/auth/login")) {
          if (await checkRate(env.DB, `auth:${ip}`, 30)) return json(429, { error: "too many attempts, try again in a minute" });
          const body = await request.json().catch(() => ({}));
          const email = normEmail(body.email);
          const password = String(body.password || "");
          if (!email) return json(400, { error: "enter a valid email" });
          if (password.length < 8) return json(400, { error: "password must be at least 8 characters" });
          if (await checkRate(env.DB, `auth:${email}`, 20)) return json(429, { error: "too many attempts, try again in a minute" });
          let user = await userByEmail(env.DB, email);
          const auth = getAuth(env);
          if (auth) {
            // Better Auth is primary. Legacy account migrates in place first
            // (same user id, PBKDF2 credential dual-verified, then rehashed).
            if (path === "/auth/signup" && user)
              return json(409, { error: "account already exists, log in instead" });
            if (path === "/auth/login" && user) await ensureBetterAuthUser(env.DB, user);
            const sub = path === "/auth/signup" ? "/sign-up/email" : "/sign-in/email";
            const payload = path === "/auth/signup"
              ? { name: optStr(body.name, 120) || email.split("@")[0], email, password }
              : { email, password };
            const res = await auth.handler(baRequest(request, sub, payload));
            const data = await res.clone().json().catch(() => ({}));
            if (!res.ok) {
              if (path === "/auth/login") return json(401, { error: "invalid email or password" });
              const msg = data && data.message ? String(data.message) : "could not create account";
              return json(res.status === 422 || res.status === 400 ? 409 : res.status, { error: msg });
            }
            user = await syncLegacyUser(env.DB, data.user) || user;
            if (!user) return json(500, { error: "account created but profile sync failed, log in again" });
            if (path === "/auth/login") await migrateCredentialHash(env.DB, user, password);
            await auditLog(env.DB, { userId: user.id, actor: email,
              action: path === "/auth/signup" ? "auth.signup" : "auth.login",
              detail: { provider: "better-auth" } });
            return json(path === "/auth/signup" ? 201 : 200,
              { user: publicUser(user), authProvider: "better-auth" },
              { "set-cookie": setCookiesOf(res) });
          }
          // Legacy fallback (BETTER_AUTH_SECRET not set): unchanged behaviour.
          if (path === "/auth/signup") {
            if (user) return json(409, { error: "account already exists, log in instead" });
            const { salt, hash, iterations } = await hashLegacyPassword(password);
            user = { id: newId("usr"), email, name: optStr(body.name, 120), salt, passwordHash: hash, passwordIterations: iterations, createdAt: now(), emailVerified: false };
            await env.DB.prepare(`INSERT INTO users (id,email,data) VALUES (?,?,?)`).bind(user.id, email, JSON.stringify(user)).run();
            const vt = await createAuthToken(env.DB, user.id, "verify", 7 * 864e5);
            await sendEmail(env, email, "Verify your Connore email",
              `Verify your Connore account: https://www.connoreai.com/mcp/dashboard?verify=${vt.token}\nLink expires in 7 days.`);
            await auditLog(env.DB, { userId: user.id, actor: email, action: "auth.signup" });
          } else {
            if (!user) { await hashLegacyPassword(password, b64(new Uint8Array(16))); return json(401, { error: "invalid email or password" }); }
            if (!(await verifyLegacyPassword(password, user))) return json(401, { error: "invalid email or password" });
          }
          if (path === "/auth/login") await auditLog(env.DB, { userId: user.id, actor: email, action: "auth.login" });
          const sess = await createSession(env.DB, user.id);
          return json(path === "/auth/signup" ? 201 : 200, { user: publicUser(user) }, { "set-cookie": sessionCookie(sess.token) });
        }
        return json(404, { error: "not found" });
      }

      if (request.method === "GET" && path === "/workspaces") {
        const user = await sessionUser(request, env);
        if (!user) return json(401, { error: "sign in first at /mcp/dashboard" });
        return json(200, { workspaces: await enrichedUserWorkspaces(env.DB, user.id) });
      }


      if (request.method === "POST" && path === "/workspaces/import") {
        const user = await sessionUser(request, env);
        if (!user) return json(401, { error: "sign in first" });
        if ((await listUserWorkspaces(env.DB, user.id)).length >= 5)
          return json(403, { error: "free workspace limit reached (5)" });
        const body = await request.json().catch(() => null);
        if (!body || body.format !== "connore-workspace-export/v1") return json(400, { error: "expected a connore-workspace-export/v1 JSON body" });
        const token = newToken();
        const ws = { id: newId("ws"), name: optStr(body.workspace?.name, 200) || "Imported workspace", tier: "free",
          ownerId: user.id, ownerEmail: user.email, tokenHash: await sha256(token), createdAt: now(), importedAt: now() };
        await saveWorkspace(env.DB, ws);
        const writes = [];
        const cap = { agents: 3, context: 500, tasks: 500, outcomes: 500, messages: 500, reviews: 500, activity: 500 };
        for (const kind of Object.keys(cap)) {
          for (const item of (Array.isArray(body[kind]) ? body[kind] : []).slice(0, cap[kind])) {
            if (item && typeof item === "object") { const { apiKeyEncrypted, ...safe } = item; writes.push([kind, { ...safe, id: newId(kind.slice(0, 3)), workspaceId: ws.id }]); }
          }
        }
        await persist(env.DB, writes);
        await auditLog(env.DB, { workspaceId: ws.id, userId: user.id, actor: user.email, action: "workspace.imported", detail: { items: writes.length } });
        return json(201, { workspace: publicWorkspace(ws), token, imported: writes.length,
          note: "Imported as Free tier with fresh ids. Store the token now; shown once." });
      }

      const wsSub = path.match(/^\/workspaces\/([^/]+)\/(members|keys|usage|audit|export)$/);
      const wsMemberOne = path.match(/^\/workspaces\/([^/]+)\/members\/([^/]+)$/);
      const wsKeyOne = path.match(/^\/workspaces\/([^/]+)\/keys\/([^/]+)$/);
      const wsOne = path.match(/^\/workspaces\/([^/]+)$/);
      if (wsSub || wsMemberOne || wsKeyOne || (wsOne && ["GET", "PATCH", "DELETE"].includes(request.method))) {
        const user = await sessionUser(request, env);
        if (!user) return json(401, { error: "sign in first" });
        const wsId = (wsSub || wsMemberOne || wsKeyOne || wsOne)[1];
        const ws = await workspaceById(env.DB, wsId);
        if (!ws) return json(404, { error: "workspace not found" });
        const role = await workspaceRole(env.DB, ws, user);
        if (!role) return json(403, { error: "not your workspace" });

        if (wsOne && !wsSub && !wsMemberOne && !wsKeyOne) {
          if (request.method === "GET") return json(200, { workspace: { ...(await enrichedWorkspace(env.DB, ws)), role } });
          if (request.method === "PATCH") {
            if (!canManage(role)) return json(403, { error: "owner or admin role required" });
            const body = await request.json().catch(() => ({}));
            if (body.name !== undefined) ws.name = str(body.name, "name", 200);
            ws.updatedAt = now(); await saveWorkspace(env.DB, ws);
            await auditLog(env.DB, { workspaceId: ws.id, userId: user.id, actor: user.email, action: "workspace.updated" });
            return json(200, { workspace: publicWorkspace(ws) });
          }
          if (request.method === "DELETE") {
            if (role !== "owner") return json(403, { error: "only the owner can delete a workspace; export first via GET /workspaces/:id/export" });
            await env.DB.prepare(`DELETE FROM entities WHERE workspace_id = ?`).bind(ws.id).run();
            await env.DB.prepare(`DELETE FROM api_keys WHERE workspace_id = ?`).bind(ws.id).run();
            await env.DB.prepare(`DELETE FROM workspaces WHERE id = ?`).bind(ws.id).run();
            return json(200, { ok: true, deleted: ws.id });
          }
        }
        if (wsSub && wsSub[2] === "members" && request.method === "GET") {
          const members = await loadKind(env.DB, ws.id, "member");
          return json(200, { owner: { userId: ws.ownerId, email: ws.ownerEmail, role: "owner" },
            members: members.map(({ userId, email, role: r, joinedAt }) => ({ userId, email, role: r, joinedAt })) });
        }
        if (wsSub && wsSub[2] === "members" && request.method === "POST") {
          if (!canManage(role)) return json(403, { error: "owner or admin role required to invite" });
          const body = await request.json().catch(() => ({}));
          const email = normEmail(body.email);
          const inviteRole = ["admin", "member", "viewer"].includes(body.role) ? body.role : "member";
          if (!email) return json(400, { error: "enter a valid email" });
          const invited = await userByEmail(env.DB, email);
          const inv = await createAuthToken(env.DB, invited?.id || null, "invite", 7 * 864e5,
            { workspaceId: ws.id, role: inviteRole, email });
          const link = `https://www.connoreai.com/mcp/dashboard?invite=${inv.token}`;
          const sent = await sendEmail(env, email, `You are invited to ${ws.name} on Connore`,
            `Join the ${ws.name} shared agent workspace (${inviteRole}): ${link}\nLog in with ${email} first. Link expires in 7 days.`);
          await auditLog(env.DB, { workspaceId: ws.id, userId: user.id, actor: user.email, action: "member.invited", detail: { email, role: inviteRole } });
          return json(201, { ok: true, email, role: inviteRole, emailConfigured: emailConfigured(env), sent,
            inviteLink: link, expiresAt: inv.expires, note: "Share the invite link privately if email is not configured." });
        }
        if (wsMemberOne && (request.method === "PATCH" || request.method === "DELETE")) {
          if (!canManage(role)) return json(403, { error: "owner or admin role required" });
          const members = await loadKind(env.DB, ws.id, "member");
          const member = members.find((m) => m.userId === wsMemberOne[2] || m.email === decodeURIComponent(wsMemberOne[2]));
          if (!member) return json(404, { error: "member not found" });
          if (request.method === "DELETE") {
            await env.DB.prepare(`DELETE FROM entities WHERE kind = ? AND id = ?`).bind("member", member.id).run();
            await auditLog(env.DB, { workspaceId: ws.id, userId: user.id, actor: user.email, action: "member.removed", detail: { email: member.email } });
            return json(200, { ok: true, removed: member.email });
          }
          const body = await request.json().catch(() => ({}));
          if (!["admin", "member", "viewer"].includes(body.role)) return json(400, { error: "role must be admin, member or viewer" });
          member.role = body.role;
          await persist(env.DB, [["member", member]]);
          await auditLog(env.DB, { workspaceId: ws.id, userId: user.id, actor: user.email, action: "member.role_changed", detail: { email: member.email, role: body.role } });
          return json(200, { ok: true, member: { userId: member.userId, email: member.email, role: member.role } });
        }
        if (wsSub && wsSub[2] === "keys" && request.method === "GET") {
          if (!canManage(role)) return json(403, { error: "owner or admin role required" });
          const { results } = await env.DB.prepare(`SELECT data FROM api_keys WHERE workspace_id = ?`).bind(ws.id).all();
          return json(200, { keys: (results || []).map((r) => publicKey(JSON.parse(r.data))) });
        }
        if (wsSub && wsSub[2] === "keys" && request.method === "POST") {
          if (!canManage(role)) return json(403, { error: "owner or admin role required" });
          const body = await request.json().catch(() => ({}));
          const scopes = Array.isArray(body.scopes) ? body.scopes.filter((x) => ["read", "write", "admin"].includes(x)) : ["write"];
          if (!scopes.length) return json(400, { error: "scopes must include read, write or admin" });
          const token = newToken();
          const key = { id: newId("key"), workspaceId: ws.id, name: optStr(body.name, 120) || "agent key",
            agentName: optStr(body.agentName, 120), scopes, createdAt: now(), lastUsedAt: null, revokedAt: null };
          await env.DB.prepare(`INSERT INTO api_keys (id, workspace_id, token_hash, data) VALUES (?, ?, ?, ?)`)
            .bind(key.id, ws.id, await sha256(token), JSON.stringify(key)).run();
          await auditLog(env.DB, { workspaceId: ws.id, userId: user.id, actor: user.email, action: "api_key.created", detail: { name: key.name, scopes } });
          return json(201, { key: publicKey(key), token, note: "Per-agent key shown once. Use as the MCP bearer token; revoke any time without rotating the workspace token." });
        }
        if (wsKeyOne && request.method === "DELETE") {
          if (!canManage(role)) return json(403, { error: "owner or admin role required" });
          const row = await env.DB.prepare(`SELECT data FROM api_keys WHERE id = ?`).bind(wsKeyOne[2]).first();
          if (!row) return json(404, { error: "key not found" });
          const key = JSON.parse(row.data);
          if (key.workspaceId !== ws.id) return json(404, { error: "key not found" });
          key.revokedAt = now();
          await env.DB.prepare(`UPDATE api_keys SET data = ? WHERE id = ?`).bind(JSON.stringify(key), key.id).run();
          await auditLog(env.DB, { workspaceId: ws.id, userId: user.id, actor: user.email, action: "api_key.revoked", detail: { name: key.name } });
          return json(200, { ok: true, key: publicKey(key) });
        }
        if (wsSub && wsSub[2] === "usage" && request.method === "GET") {
          const usage = (await loadKind(env.DB, ws.id, "usage")).sort((a, b) => a.day.localeCompare(b.day));
          const totals = usage.reduce((t, u) => ({ mcpCalls: t.mcpCalls + u.mcpCalls, errors: t.errors + u.errors }), { mcpCalls: 0, errors: 0 });
          return json(200, { workspaceId: ws.id, tier: ws.tier, limits: TIERS[ws.tier], totals, days: usage.slice(-31) });
        }
        if (wsSub && wsSub[2] === "audit" && request.method === "GET") {
          if (!canManage(role)) return json(403, { error: "owner or admin role required" });
          const audit = (await loadKind(env.DB, ws.id, "audit")).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 200);
          return json(200, { audit });
        }
        if (wsSub && wsSub[2] === "export" && request.method === "GET") {
          if (!canManage(role)) return json(403, { error: "owner or admin role required" });
          await auditLog(env.DB, { workspaceId: ws.id, userId: user.id, actor: user.email, action: "workspace.exported" });
          return json(200, await exportWorkspace(env.DB, ws),
            { "content-disposition": `attachment; filename="connore-${ws.id}-export.json"` });
        }
        return json(405, { error: "method not allowed for this workspace route" });
      }


      const cloudAgentsMatch = path.match(/^\/workspaces\/([^/]+)\/cloud-agents$/);
      const cloudAgentOne = path.match(/^\/workspaces\/([^/]+)\/cloud-agents\/([^/]+)$/);
      const cloudAgentRun = path.match(/^\/workspaces\/([^/]+)\/cloud-agents\/([^/]+)\/run$/);
      if (cloudAgentsMatch || cloudAgentOne || cloudAgentRun) {
        const user = await sessionUser(request, env);
        if (!user) return json(401, { error: "sign in first" });
        const wsId = (cloudAgentsMatch || cloudAgentOne || cloudAgentRun)[1];
        const ws = await workspaceById(env.DB, wsId);
        if (!ws) return json(404, { error: "workspace not found" });
        const role = await workspaceRole(env.DB, ws, user);
        if (!role) return json(403, { error: "not your workspace" });
        const data = await loadDb(env.DB, ws.id);

        if (cloudAgentsMatch && request.method === "GET")
          return json(200, { agents: data.agents.filter((a) => a.cloud).map(publicAgent),
            providers: Object.entries(CLOUD_PROVIDERS).map(([id, v]) => ({ id, label: v.label })) });

        if (cloudAgentsMatch && request.method === "POST") {
          if (!canManage(role)) return json(403, { error: "owner or admin role required to create cloud agents" });
          const body = await request.json().catch(() => ({}));
          const name = str(body.name, "name", 120);
          if (findAgent(data, name)) return json(409, { error: `an agent named ${name} already exists in this workspace` });
          assertLimit(data, ws, "agents");
          const agentRole = normRole(body.role);
          if (!AGENT_ROLES.includes(agentRole)) return json(400, { error: `role must be one of: ${AGENT_ROLES.join(", ")}` });
          const provider = String(body.provider || "openai").toLowerCase();
          if (!CLOUD_PROVIDERS[provider]) return json(400, { error: `provider must be one of: ${Object.keys(CLOUD_PROVIDERS).join(", ")}` });
          const contextAccess = ["read", "read_write", "none"].includes(body.contextAccess) ? body.contextAccess : "read";
          const agent = { id: newId("agt"), workspaceId: ws.id, name, role: agentRole,
            harness: "connore-cloud", cloud: true, enabled: body.enabled !== false,
            systemPrompt: optStr(body.systemPrompt, 8000) || `You are ${name}, a ${agentRole} agent in this workspace.`,
            provider, model: optStr(body.model, 120) || (provider === "anthropic" ? "claude-sonnet-4-5" : "gpt-4o-mini"),
            baseUrl: body.baseUrl ? validateBaseUrl(body.baseUrl) : null,
            contextAccess, capabilities: ["cloud", agentRole],
            apiKeyEncrypted: null, apiKeyHint: null, runCount: 0, lastRunAt: null,
            status: "active", createdAt: now(), lastSeenAt: now(), createdBy: user.email };
          if (provider === "custom" && !agent.baseUrl) return json(400, { error: "custom provider needs a baseUrl (public https, OpenAI-compatible)" });
          const apiKey = optStr(body.apiKey, 500);
          if (apiKey) {
            agent.apiKeyEncrypted = await encryptApiKey(env, ws.id, agent.id, apiKey);
            agent.apiKeyHint = `...${apiKey.slice(-4)}`;
          }
          await persist(env.DB, [["agents", agent],
            ["activity", activityEntry(ws.id, user.email, "cloud_agent.created", { agentId: agent.id, name, role: agentRole, provider })]]);
          await auditLog(env.DB, { workspaceId: ws.id, userId: user.id, actor: user.email, action: "cloud_agent.created", detail: { name, role: agentRole, provider, hasApiKey: Boolean(apiKey) } });
          return json(201, { agent: publicAgent(agent),
            note: apiKey ? "Cloud agent registered in the workspace. Key encrypted at rest, never shown again."
              : "Cloud agent registered without a key. Add a BYO provider key before running it." });
        }

        const agentRef = decodeURIComponent((cloudAgentOne || cloudAgentRun)[2]);
        const agent = data.agents.find((a) => a.id === agentRef && a.cloud);
        if (!agent) return json(404, { error: "cloud agent not found" });

        if (cloudAgentRun && request.method === "POST") {
          if (role === "viewer") return json(403, { error: "viewer role cannot run cloud agents" });
          const body = await request.json().catch(() => ({}));
          try {
            const out = await runCloudAgent(env, ws, agent.id,
              { taskId: optStr(body.taskId, 120), prompt: optStr(body.prompt, 20000), actor: user.email });
            return json(200, out);
          } catch (e) { return json(400, { error: String(e.message || e) }); }
        }
        if (cloudAgentOne && request.method === "PATCH") {
          if (!canManage(role)) return json(403, { error: "owner or admin role required" });
          const body = await request.json().catch(() => ({}));
          if (body.name !== undefined) {
            const name = str(body.name, "name", 120);
            const clash = findAgent(data, name);
            if (clash && clash.id !== agent.id) return json(409, { error: `an agent named ${name} already exists` });
            agent.name = name;
          }
          if (body.role !== undefined) {
            const r = normRole(body.role);
            if (!AGENT_ROLES.includes(r)) return json(400, { error: `role must be one of: ${AGENT_ROLES.join(", ")}` });
            agent.role = r;
          }
          if (body.systemPrompt !== undefined) agent.systemPrompt = optStr(body.systemPrompt, 8000);
          if (body.provider !== undefined) {
            const provider = String(body.provider).toLowerCase();
            if (!CLOUD_PROVIDERS[provider]) return json(400, { error: "unknown provider" });
            agent.provider = provider;
          }
          if (body.model !== undefined) agent.model = optStr(body.model, 120);
          if (body.baseUrl !== undefined) agent.baseUrl = body.baseUrl ? validateBaseUrl(body.baseUrl) : null;
          if (body.contextAccess !== undefined && ["read", "read_write", "none"].includes(body.contextAccess))
            agent.contextAccess = body.contextAccess;
          if (body.enabled !== undefined) agent.enabled = Boolean(body.enabled);
          if (body.apiKey !== undefined) {
            const apiKey = optStr(body.apiKey, 500);
            agent.apiKeyEncrypted = apiKey ? await encryptApiKey(env, ws.id, agent.id, apiKey) : null;
            agent.apiKeyHint = apiKey ? `...${apiKey.slice(-4)}` : null;
          }
          agent.updatedAt = now();
          await persist(env.DB, [["agents", agent]]);
          await auditLog(env.DB, { workspaceId: ws.id, userId: user.id, actor: user.email, action: "cloud_agent.updated", detail: { name: agent.name } });
          return json(200, { agent: publicAgent(agent) });
        }
        if (cloudAgentOne && request.method === "DELETE") {
          if (!canManage(role)) return json(403, { error: "owner or admin role required" });
          await env.DB.prepare(`DELETE FROM entities WHERE kind = 'agents' AND id = ? AND workspace_id = ?`)
            .bind(agent.id, ws.id).run();
          await persist(env.DB, [["activity", activityEntry(ws.id, user.email, "cloud_agent.deleted", { name: agent.name })]]);
          await auditLog(env.DB, { workspaceId: ws.id, userId: user.id, actor: user.email, action: "cloud_agent.deleted", detail: { name: agent.name } });
          return json(200, { ok: true, deleted: agent.name, note: "Tasks, outcomes and context it created stay in the workspace." });
        }
        return json(405, { error: "method not allowed for cloud agents" });
      }



      const uploadMatch = path.match(/^\/workspaces\/([^/]+)\/context\/upload$/);
      if (request.method === "POST" && uploadMatch) {
        const user = await sessionUser(request, env);
        if (!user) return json(401, { error: "sign in first" });
        const row = await env.DB.prepare(`SELECT data FROM workspaces WHERE id=?`).bind(uploadMatch[1]).first();
        if (!row) return json(404, { error: "workspace not found" });
        const ws = JSON.parse(row.data);
        const role = await workspaceRole(env.DB, ws, user);
        if (!role) return json(403, { error: "not your workspace" });
        if (role === "viewer") return json(403, { error: "viewer role cannot upload context files" });
        const body = await request.json().catch(() => ({}));
        const input = Array.isArray(body.files) ? body.files.slice(0, 50) : [];
        if (!input.length) return json(400, { error: "files array is required" });
        const data = await loadDb(env.DB, ws.id);
        const current = data.context.filter(c => !c.archivedAt).length;
        if (current + input.length > TIERS[ws.tier].maxContextRows)
          return json(400, { error: `${ws.tier} tier context limit would be exceeded (${TIERS[ws.tier].maxContextRows})` });
        let parsedFiles; try { parsedFiles = input.map(f => parseUploadedFile(f, body.type)); } catch (e) { return json(400, { error: e.message }); }
        const files = parsedFiles.map(f => ({ id: newId("ctx"), workspaceId: ws.id, type: f.type,
          title: f.title, body: f.body, tags: f.tags, author: user.email, source: "upload",
          path: f.path, fileName: f.name, parsed: f.parsed,
          createdAt: now(), updatedAt: now(), version: 1, archivedAt: null }));
        await persist(env.DB, [
          ...files.map(file => ["context", file]),
          ["activity", activityEntry(ws.id, user.email, "context.uploaded", { count: files.length, files: files.map(f => f.path) })],
        ]);
        return json(201, { files: files.map(f => ({ id:f.id, type:f.type, title:f.title, body:f.body, tags:f.tags,
          author:f.author, source:f.source, path:f.path, parsed:f.parsed, version:1, createdAt:f.createdAt, updatedAt:f.updatedAt })),
          note: "Uploaded and parsed into editable Context Files. Agents can search them now." });
      }

      const connectorsMatch = path.match(/^\/workspaces\/([^/]+)\/connectors(?:\/([^/]+))?$/);
      if (connectorsMatch && ["GET","POST","DELETE"].includes(request.method)) {
        const user = await sessionUser(request, env);
        if (!user) return json(401, { error: "sign in first" });
        const row = await env.DB.prepare(`SELECT data FROM workspaces WHERE id=?`).bind(connectorsMatch[1]).first();
        if (!row) return json(404, { error: "workspace not found" });
        const ws = JSON.parse(row.data);
        const role = await workspaceRole(env.DB, ws, user);
        if (!role) return json(403, { error: "not your workspace" });
        const data = await loadDb(env.DB, ws.id);
        if (request.method === "GET")
          return json(200, { connectors: connectorCatalog(env, data.connectors || []) });
        if (role === "viewer") return json(403, { error: "viewer role cannot change connectors" });
        if (request.method === "DELETE") {
          const rec = (data.connectors || []).find(c => c.connectorId === connectorsMatch[2] && !c.archivedAt);
          if (!rec) return json(404, { error: "connector plan not found" });
          rec.archivedAt = now(); rec.updatedAt = now();
          await persist(env.DB, [["connectors", rec],
            ["activity", activityEntry(ws.id, user.email, "connector.removed", { connectorId: rec.connectorId })]]);
          return json(200, { ok: true, deleted: rec.connectorId });
        }
        const body = await request.json().catch(() => ({}));
        const cat = CONNECTOR_CATALOG.find(c => c.id === body.connectorId);
        if (!cat) return json(400, { error: "unknown connector" });
        let rec = (data.connectors || []).find(c => c.connectorId === cat.id && !c.archivedAt);
        const configured = cat.env.every(k => Boolean(env[k]));
        if (!rec) rec = { id: newId("con"), workspaceId: ws.id, connectorId: cat.id, createdAt: now() };
        Object.assign(rec, { name: cat.name, status: configured ? "ready_to_connect" : "setup_pending",
          configured, scopes: cat.scopes, updatedAt: now(), archivedAt: null });
        await persist(env.DB, [["connectors", rec],
          ["activity", activityEntry(ws.id, user.email, "connector.saved", { connectorId: cat.id, status: rec.status })]]);
        return json(201, { connector: connectorCatalog(env, [rec]).find(c => c.id === cat.id),
          note: configured ? `${cat.name} credentials exist. Complete provider OAuth before data syncs.`
            : `${cat.name} saved as setup pending. Add ${cat.env.join(" + ")} Worker secrets, then complete OAuth. No data is syncing yet.` });
      }

      const workflowsMatch = path.match(/^\/workspaces\/([^/]+)\/workflows(?:\/([^/]+)(?:\/(run))?)?$/);
      if (workflowsMatch && ["GET","POST","DELETE"].includes(request.method)) {
        const user = await sessionUser(request, env);
        if (!user) return json(401, { error: "sign in first" });
        const row = await env.DB.prepare(`SELECT data FROM workspaces WHERE id=?`).bind(workflowsMatch[1]).first();
        if (!row) return json(404, { error: "workspace not found" });
        const ws = JSON.parse(row.data);
        const role = await workspaceRole(env.DB, ws, user);
        if (!role) return json(403, { error: "not your workspace" });
        const data = await loadDb(env.DB, ws.id);
        const live = (data.workflows || []).filter(w => !w.archivedAt)
          .sort((a,b) => String(b.updatedAt||b.createdAt).localeCompare(String(a.updatedAt||a.createdAt)));
        if (request.method === "GET") return json(200, { workflows: live });
        if (role === "viewer") return json(403, { error: "viewer role cannot change workflows" });
        if (request.method === "DELETE") {
          const wf = live.find(w => w.id === workflowsMatch[2]);
          if (!wf) return json(404, { error: "workflow not found" });
          wf.archivedAt = now(); wf.updatedAt = now();
          await persist(env.DB, [["workflows", wf],
            ["activity", activityEntry(ws.id, user.email, "workflow.deleted", { id: wf.id, name: wf.name })]]);
          return json(200, { ok: true, deleted: wf.name });
        }
        if (workflowsMatch[3] === "run") {
          const wf = live.find(w => w.id === workflowsMatch[2]);
          if (!wf) return json(404, { error: "workflow not found" });
          const roles = (wf.roles && wf.roles.length ? wf.roles : ["planner","builder","reviewer"])
            .filter(r => AGENT_ROLES.includes(r)).slice(0, 6);
          const openCount = data.tasks.filter(t => OPEN_TASK_STATUSES.includes(t.status)).length;
          if (openCount + roles.length > TIERS[ws.tier].maxOpenTasks)
            return json(400, { error: `${ws.tier} tier open task limit would be exceeded` });
          const tasks = []; let prev = null;
          roles.forEach((r, i) => {
            const assignee = agentByRole(data, r);
            const task = { id: newId("tsk"), workspaceId: ws.id,
              title: `${wf.name}: ${r} step ${i + 1}`,
              description: `Workflow goal: ${wf.goal}\nSource: ${wf.source}. Read shared Context Files first. Output destination: ${wf.output}.`,
              status: assignee && !prev ? "claimed" : "open",
              assigneeId: assignee?.id ?? null, assigneeName: assignee?.name ?? null, requiredRole: r,
              createdBy: user.email, delegatedBy: user.email, priority: "normal", contextIds: [],
              dependsOn: prev ? [prev.id] : [],
              acceptanceCriteria: i === roles.length - 1
                ? `Reviewed result saved as outcome evidence. Destination: ${wf.output}. If connector OAuth is not complete, keep result in Connore for human send.`
                : `Complete the ${r} step, save evidence, and hand off to the next role.`,
              reviewerId: null, reviewerName: null,
              reviewerRole: r === "builder" ? "reviewer" : null,
              reviewRequired: r === "builder",
              parentTaskId: null, planId: wf.id, workflowId: wf.id,
              reviewStatus: null, reviewFeedback: null,
              createdAt: now(), updatedAt: now(), claimedAt: assignee && !prev ? now() : null,
              completedAt: null, result: null };
            tasks.push(task); prev = task;
          });
          wf.runCount = (wf.runCount || 0) + 1; wf.lastRunAt = now(); wf.updatedAt = now();
          await persist(env.DB, [
            ...tasks.map(t => ["tasks", t]),
            ["workflows", wf],
            ["activity", activityEntry(ws.id, user.email, "workflow.run", { id: wf.id, name: wf.name, taskIds: tasks.map(t => t.id) })],
          ]);
          return json(201, { workflow: wf, tasks,
            note: `Workflow run created ${tasks.length} delegated tasks. Agents claim each step after its dependency is done.` });
        }
        const body = await request.json().catch(() => ({}));
        const roles = (Array.isArray(body.roles) ? body.roles : ["planner","builder","reviewer"])
          .map(r => String(r).trim().toLowerCase()).filter(r => AGENT_ROLES.includes(r)).slice(0, 6);
        if (!roles.length) return json(400, { error: "roles must include planner, builder, reviewer, researcher or generalist" });
        const wf = { id: newId("wfl"), workspaceId: ws.id,
          name: str(body.name, "name", 200), source: str(body.source || "Context Files", "source", 120),
          goal: str(body.goal, "goal", 5000), output: str(body.output || "Result only", "output", 120),
          roles, runCount: 0, createdBy: user.email,
          createdAt: now(), updatedAt: now(), archivedAt: null };
        await persist(env.DB, [["workflows", wf],
          ["activity", activityEntry(ws.id, user.email, "workflow.created", { id: wf.id, name: wf.name })]]);
        return json(201, { workflow: wf });
      }

      const contextMatch = path.match(/^\/workspaces\/([^/]+)\/context(?:\/([^/]+))?$/);
      if (contextMatch && ["GET","POST","PATCH","DELETE"].includes(request.method)) {
        const user = await sessionUser(request, env);
        if (!user) return json(401, { error: "sign in first" });
        const row = await env.DB.prepare(`SELECT data FROM workspaces WHERE id=?`).bind(contextMatch[1]).first();
        if (!row) return json(404, { error: "workspace not found" });
        const ws = JSON.parse(row.data);
        const role = await workspaceRole(env.DB, ws, user);
        if (!role) return json(403, { error: "not your workspace" });
        const data = await loadDb(env.DB, ws.id);
        const pub = (c) => ({ id:c.id, type:c.type, title:c.title, body:c.body, tags:c.tags||[], author:c.author||null,
          version:c.version||1, createdAt:c.createdAt, updatedAt:c.updatedAt, source:c.source||null, path:c.path||null, parsed:c.parsed||null });
        if (request.method === "GET") {
          return json(200, { files: data.context.filter(c=>!c.archivedAt)
            .sort((a,b)=>String(b.updatedAt||"").localeCompare(String(a.updatedAt||""))).slice(0,200).map(pub) });
        }
        if (role === "viewer") return json(403, { error: "viewer role cannot edit context files" });
        const body = await request.json().catch(() => ({}));
        if (request.method === "POST") {
          const type = body.type || "memory";
          if (!CONTEXT_TYPES.includes(type)) return json(400, { error: `type must be one of: ${CONTEXT_TYPES.join(", ")}` });
          assertLimit(data, ws, "context");
          const file = { id: newId("ctx"), workspaceId: ws.id, type,
            title: str(body.title, "title", 300), body: str(body.body, "body", 100000),
            tags: cleanTags(body.tags), author: user.email, createdAt: now(), updatedAt: now(), version: 1, archivedAt: null };
          await persist(env.DB, [["context", file],
            ["activity", activityEntry(ws.id, user.email, "context.created", { id: file.id, type, title: file.title })]]);
          return json(201, { file: pub(file) });
        }
        const file = data.context.find(c => c.id === contextMatch[2] && !c.archivedAt);
        if (!file) return json(404, { error: "context file not found" });
        if (request.method === "PATCH") {
          if (body.type !== undefined) {
            if (!CONTEXT_TYPES.includes(body.type)) return json(400, { error: `type must be one of: ${CONTEXT_TYPES.join(", ")}` });
            file.type = body.type;
          }
          if (body.title !== undefined) file.title = str(body.title, "title", 300);
          if (body.body !== undefined) file.body = str(body.body, "body", 100000);
          if (body.tags !== undefined) file.tags = cleanTags(body.tags);
          file.author = user.email; file.updatedAt = now(); file.version = (file.version||1) + 1;
          await persist(env.DB, [["context", file],
            ["activity", activityEntry(ws.id, user.email, "context.edited", { id: file.id, type: file.type, title: file.title })]]);
          return json(200, { file: pub(file) });
        }
        file.archivedAt = now(); file.updatedAt = now();
        await persist(env.DB, [["context", file],
          ["activity", activityEntry(ws.id, user.email, "context.deleted", { id: file.id, title: file.title })]]);
        return json(200, { ok: true, deleted: file.title });
      }

      const overviewMatch = path.match(/^\/workspaces\/([^/]+)\/overview$/);
      if (request.method === "GET" && overviewMatch) {
        const user = await sessionUser(request, env);
        if (!user) return json(401, { error: "sign in first" });
        const row = await env.DB.prepare(`SELECT data FROM workspaces WHERE id=?`).bind(overviewMatch[1]).first();
        if (!row) return json(404, { error: "workspace not found" });
        const ws = JSON.parse(row.data);
        const role = await workspaceRole(env.DB, ws, user);
        if (!role) return json(403, { error: "not your workspace" });
        const data = await loadDb(env.DB, ws.id);
        const byNew = (a,b)=>String(b.updatedAt||b.createdAt||b.at||"").localeCompare(String(a.updatedAt||a.createdAt||a.at||""));
        return json(200, {
          workspace: { ...publicWorkspace(ws), counts: countsFor(data) },
          agents: data.agents.sort(byNew).slice(0,50).map(publicAgent),
          context: data.context.filter(c=>!c.archivedAt).sort(byNew).slice(0,50)
            .map(c=>({id:c.id,type:c.type,title:c.title,tags:c.tags,author:c.author,updatedAt:c.updatedAt,version:c.version||1,source:c.source||null,path:c.path||null,parsed:c.parsed||null,body:c.body||"",preview:String(c.body||"").slice(0,240)})),
          tasks: data.tasks.sort(byNew).slice(0,50).map(t=>enrichTask(data,t)),
          outcomes: data.outcomes.sort(byNew).slice(0,50),
          messages: data.messages.slice(-50).reverse(),
          reviews: data.reviews.slice(-50).reverse(),
          activity: data.activity.slice(-50).reverse(), connectors: connectorCatalog(env, data.connectors || []), workflows: (data.workflows || []).filter(w=>!w.archivedAt).sort(byNew).slice(0,50),
        });
      }

      const rotateMatch = path.match(/^\/workspaces\/([^/]+)\/rotate$/);
      if (request.method === "POST" && rotateMatch) {
        const user = await sessionUser(request, env);
        if (!user) return json(401, { error: "sign in first" });
        const row = await env.DB.prepare(`SELECT data FROM workspaces WHERE id=?`).bind(rotateMatch[1]).first();
        if (!row) return json(404, { error: "workspace not found" });
        const ws = JSON.parse(row.data);
        if (!canManage(await workspaceRole(env.DB, ws, user))) return json(403, { error: "owner or admin role required" });
        const token = newToken();
        ws.tokenHash = await sha256(token); ws.tokenRotatedAt = now();
        await saveWorkspace(env.DB, ws);
        await auditLog(env.DB, { workspaceId: ws.id, userId: user.id, actor: user.email, action: "workspace.token_rotated" });
        return json(200, { workspace: publicWorkspace(ws), token, note: "Store the token now. It is shown once; the old token no longer works." });
      }

      if (request.method === "POST" && path === "/workspaces") {
        const bearer = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
        const isAdmin = Boolean(env.CONNORE_ADMIN_TOKEN && bearer && timingSafeEq(await sha256(bearer), await sha256(env.CONNORE_ADMIN_TOKEN)));
        const user = isAdmin ? null : await sessionUser(request, env);
        if (!isAdmin && !user) return json(401, { error: "sign up or log in at /mcp/dashboard to create a workspace" });
        if (await checkRate(env.DB, `wscreate:${user?.id || request.headers.get("cf-connecting-ip") || "unknown"}`, 30))
          return json(429, { error: "rate limited" });
        const body = await request.json().catch(() => ({}));
        const name = str(body.name, "name", 200);
        // Self-serve signup creates Free only. Pro/Enterprise are manual for
        // now (no billing yet) and set by admin after payment/pilot close.
        const tier = isAdmin ? (body.tier || "free") : "free";
        if (!TIERS[tier]) return json(400, { error: `tier must be one of: ${Object.keys(TIERS).join(", ")}` });
        if (user && (await listUserWorkspaces(env.DB, user.id)).length >= 5)
          return json(403, { error: "free workspace limit reached (5). Contact connoreaiofficial@gmail.com for Pro." });
        const token = newToken();
        const ws = { id: newId("ws"), name, tier,
          ownerId: user?.id || null,
          ownerEmail: user?.email || optStr(body.ownerEmail, 200),
          tokenHash: await sha256(token), createdAt: now() };
        await saveWorkspace(env.DB, ws);
        await persist(env.DB, [["activity", activityEntry(ws.id, user?.email || "admin", "workspace.created", { name, tier })]]);
        await auditLog(env.DB, { workspaceId: ws.id, userId: user?.id || null, actor: user?.email || "admin", action: "workspace.created", detail: { name, tier } });
        return json(201, { workspace: publicWorkspace(ws), token, note: "Store the token now. It is shown once; only its hash is kept." });
      }


      if (path.startsWith("/admin/")) {
        if (!(await isAdminRequest(request, env))) return json(401, { error: "admin token required" });
        if (await checkRate(env.DB, "admin", 300)) return json(429, { error: "rate limited" });
        const allUsers = async () => {
          const { results } = await env.DB.prepare(`SELECT data FROM users`).all();
          return (results || []).map((r) => JSON.parse(r.data));
        };
        const allWorkspaces = async () => {
          const { results } = await env.DB.prepare(`SELECT data FROM workspaces`).all();
          return (results || []).map((r) => JSON.parse(r.data));
        };
        if (request.method === "GET" && path === "/admin/stats") {
          const [users, workspaces] = await Promise.all([allUsers(), allWorkspaces()]);
          const tiers = {};
          for (const w of workspaces) tiers[w.tier] = (tiers[w.tier] || 0) + 1;
          const usage = await loadKindAll(env.DB, "usage");
          return json(200, { users: users.length, verifiedUsers: users.filter((u) => u.emailVerified !== false).length,
            workspaces: workspaces.length, tiers, suspended: workspaces.filter((w) => w.suspended).length,
            mcpCallsTotal: usage.reduce((n, u) => n + u.mcpCalls, 0), emailConfigured: emailConfigured(env), version: VERSION });
        }
        if (request.method === "GET" && path === "/admin/users")
          return json(200, { users: (await allUsers()).map(publicUser) });
        if (request.method === "GET" && path === "/admin/workspaces")
          return json(200, { workspaces: (await allWorkspaces()).map(publicWorkspace) });
        const adminWs = path.match(/^\/admin\/workspaces\/([^/]+)$/);
        if (adminWs && request.method === "PATCH") {
          const ws = await workspaceById(env.DB, adminWs[1]);
          if (!ws) return json(404, { error: "workspace not found" });
          const body = await request.json().catch(() => ({}));
          if (body.tier !== undefined) {
            if (!TIERS[body.tier]) return json(400, { error: `tier must be one of: ${Object.keys(TIERS).join(", ")}` });
            ws.tier = body.tier;
          }
          if (body.suspended !== undefined) ws.suspended = Boolean(body.suspended);
          if (body.name !== undefined) ws.name = str(body.name, "name", 200);
          ws.updatedAt = now(); await saveWorkspace(env.DB, ws);
          await auditLog(env.DB, { workspaceId: ws.id, actor: "admin", action: "admin.workspace_updated", detail: { tier: ws.tier, suspended: Boolean(ws.suspended) } });
          return json(200, { workspace: publicWorkspace(ws), note: "Tier changes are manual until Stripe billing is wired." });
        }
        const adminReset = path.match(/^\/admin\/users\/([^/]+)\/(reset-link|verify-link)$/);
        if (adminReset && request.method === "POST") {
          const user = await userById(env.DB, adminReset[1]);
          if (!user) return json(404, { error: "user not found" });
          const purpose = adminReset[2] === "reset-link" ? "reset" : "verify";
          const t = await createAuthToken(env.DB, user.id, purpose, purpose === "reset" ? 3600e3 : 7 * 864e5);
          const link = `https://www.connoreai.com/mcp/dashboard?${purpose}=${t.token}`;
          const sent = await sendEmail(env, user.email,
            purpose === "reset" ? "Reset your Connore password" : "Verify your Connore email",
            `${purpose === "reset" ? "Reset your Connore password" : "Verify your Connore account"}: ${link}`);
          await auditLog(env.DB, { userId: user.id, actor: "admin", action: `admin.${purpose}_link_issued` });
          return json(201, { ok: true, email: user.email, link, expiresAt: t.expires, emailConfigured: emailConfigured(env), sent,
            note: "Send this link to the user privately. Shown once to admin." });
        }
        if (request.method === "GET" && path === "/admin/audit") {
          const audit = (await loadKindAll(env.DB, "audit")).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 200);
          return json(200, { audit });
        }
        if (request.method === "GET" && path === "/admin/export") {
          const [users, workspaces] = await Promise.all([allUsers(), allWorkspaces()]);
          const exports = [];
          for (const ws of workspaces) exports.push(await exportWorkspace(env.DB, ws));
          return json(200, { format: "connore-admin-export/v1", exportedAt: now(),
            users: users.map(publicUser), workspaces: exports },
            { "content-disposition": `attachment; filename="connore-admin-export.json"` });
        }
        return json(404, { error: "admin route not found", endpoints: ["GET /admin/stats","GET /admin/users","GET /admin/workspaces","PATCH /admin/workspaces/:id","POST /admin/users/:id/reset-link","POST /admin/users/:id/verify-link","GET /admin/audit","GET /admin/export"] });
      }

      if (path === "/mcp") {
        if (request.method !== "POST")
          return json(405, { error: "use POST /mcp with JSON-RPC; server-initiated SSE streams are not offered in v1" });
        const raw = await request.text();
        if (raw.length > MAX_BODY) return json(413, { error: "request body too large" });
        const bearer = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "") || url.searchParams.get("token") || "";
        const workspace = bearer ? await workspaceByToken(env.DB, bearer) : null;
        if (await checkRate(env.DB, `ws:${workspace?.id || request.headers.get("cf-connecting-ip") || "unknown"}`, 600))
          return json(429, { error: "rate limited" });
        let payload;
        try { payload = JSON.parse(raw); }
        catch { return json(400, { jsonrpc: "2.0", id: null, error: { code: -32700, message: "parse error" } }); }
        const requests = Array.isArray(payload) ? payload : [payload];
        const responses = [];
        for (const r of requests) {
          const out = await handleRpc(env, workspace, r);
          if (out) responses.push(out);
        }
        if (workspace) {
          const toolNames = requests.filter((r) => r.method === "tools/call").map((r) => r.params?.name).filter(Boolean);
          const errors = responses.filter((r) => r.result?.isError || r.error).length;
          await meterUsage(env.DB, workspace.id, toolNames, errors);
          const WRITE_TOOLS = ["connore_agent_register","connore_save","connore_decision","connore_task_create","connore_task_claim","connore_task_complete","connore_task_release","connore_outcome_log"];
          for (const t of toolNames.filter((x) => WRITE_TOOLS.includes(x)))
            await auditLog(env.DB, { workspaceId: workspace.id, actor: workspace._apiKey?.agentName || workspace._apiKey?.name || "workspace-token", action: `mcp.${t}` });
        }
        if (!responses.length) return new Response(null, { status: 202, headers: CORS });
        return json(200, Array.isArray(payload) ? responses : responses[0],
          { "mcp-session-id": request.headers.get("mcp-session-id") || crypto.randomUUID() });
      }

      return json(404, { error: "not found", endpoints: ["GET /health","GET /dashboard","POST /auth/signup|login|logout|forgot-password|reset-password|verify-email|resend-verification|accept-invite","GET /auth/me","PATCH /auth/profile","POST /auth/change-password","GET|DELETE /auth/sessions","POST /workspaces","POST /workspaces/import","GET|PATCH|DELETE /workspaces/:id","GET /workspaces/:id/overview|members|keys|usage|audit|export","POST /workspaces/:id/members|keys|rotate","PATCH|DELETE /workspaces/:id/members/:userId","DELETE /workspaces/:id/keys/:keyId","GET /admin/stats|users|workspaces|audit|export","PATCH /admin/workspaces/:id","POST /mcp"] });
    } catch (err) {
      return json(500, { error: "internal error", detail: String(err.message || err), requestId: crypto.randomUUID() });
    }
}
export default {
  async fetch(request, env) {
    const res = await handleRequest(request, env);
    // Browser auth routes: reflect trusted origin + credentials instead of
    // wildcard (Better Auth pattern). MCP/health keep wildcard for agents.
    const path = new URL(request.url).pathname;
    const origin = request.headers.get("origin");
    if ((path.startsWith("/auth/") || path.startsWith("/workspaces") || path === "/dashboard") && origin && isTrustedOrigin(origin)) {
      const h = new Headers(res.headers);
      h.set("access-control-allow-origin", origin);
      h.set("access-control-allow-credentials", "true");
      h.append("vary", "Origin");
      return new Response(res.body, { status: res.status, headers: h });
    }
    return res;
  },
};
