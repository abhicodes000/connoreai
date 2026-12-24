import { test } from "node:test";
import assert from "node:assert/strict";
import worker from "../worker.js";

// Real SQLite-backed D1 fake (node:sqlite) so Better Auth queries run
// exactly as on Cloudflare D1. run() returns results for SELECT like D1.
import { DatabaseSync } from "node:sqlite";
class FakeD1 {
  constructor() { this.sqlite = new DatabaseSync(":memory:"); }
  _map(table, key) {
    try {
      const rows = this.sqlite.prepare(`SELECT * FROM ${table}`).all();
      return new Map(rows.map((r) => [r[key], r]));
    } catch { return new Map(); }
  }
  get users() { return this._map("users", "id"); }
  get workspaces() { return this._map("workspaces", "id"); }
  prepare(sql) {
    const db = this; let args = [];
    const stmt = {
      bind(...a) { args = a; return stmt; },
      async first() { return db.sqlite.prepare(sql).get(...args) || null; },
      async all() { const rows = db.sqlite.prepare(sql).all(...args); return { results: rows, meta: { changes: 0, last_row_id: 0, rows_read: rows.length, rows_written: 0 } }; },
      async run() {
        if (/^\s*(select|pragma)/i.test(sql))
          return { results: db.sqlite.prepare(sql).all(...args), meta: { changes: 0, last_row_id: 0 } };
        const r = db.sqlite.prepare(sql).run(...args);
        return { results: [], meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } };
      },
    };
    return stmt;
  }
  async batch(stmts) { const out = []; for (const s of stmts) out.push(await s.run()); return out; }
  async exec(sql) { this.sqlite.exec(sql); return { count: 0, duration: 0 }; }
}

const env = () => ({ DB: new FakeD1(), CONNORE_ADMIN_TOKEN: "admin-test-token", BETTER_AUTH_SECRET: "test-better-auth-secret-32-chars-minimum" });
const req = (path, { method = "POST", token, body } = {}) =>
  new Request(`https://mcp.connoreai.com${path}`, {
    method, headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
let rpcId = 0;
const rpc = async (e, token, method, params) => {
  const res = await worker.fetch(req("/mcp", { token, body: { jsonrpc: "2.0", id: ++rpcId, method, params } }), e);
  return res.json();
};
const call = async (e, token, name, args = {}) => {
  const out = await rpc(e, token, "tools/call", { name, arguments: args });
  assert.ok(!out.result.isError, `${name}: ${JSON.stringify(out.result)}`);
  return out.result.structuredContent;
};
async function makeWorkspace(e, name = "Acme", tier = "pro") {
  const res = await worker.fetch(req("/workspaces", { token: "admin-test-token", body: { name, tier } }), e);
  assert.equal(res.status, 201);
  return res.json();
}

test("health + initialize + tools/list unauthenticated", async () => {
  const e = env();
  const h = await (await worker.fetch(req("/health", { method: "GET" }), e)).json();
  assert.equal(h.ok, true);
  const init = await rpc(e, null, "initialize", { protocolVersion: "2025-03-26" });
  assert.equal(init.result.serverInfo.name, "connore-mcp");
  const list = await rpc(e, null, "tools/list");
  assert.equal(list.result.tools.length, 23);
});

test("workspace creation gated by admin token; token hashed at rest", async () => {
  const e = env();
  const bad = await worker.fetch(req("/workspaces", { token: "nope", body: { name: "X" } }), e);
  assert.equal(bad.status, 401);
  const { workspace, token } = await makeWorkspace(e);
  assert.ok(token.startsWith("cnr_"));
  const stored = [...e.DB.workspaces.values()][0];
  assert.ok(!stored.data.includes(token) && stored.token_hash !== token);
  assert.equal(workspace.tier, "pro");
});

test("two-agent flow: register, save, search, task claim/complete, outcome", async () => {
  const e = env();
  const { token } = await makeWorkspace(e);
  await call(e, token, "connore_agent_register", { name: "claude-planner", harness: "claude-code", role: "planner" });
  await call(e, token, "connore_agent_register", { name: "codex-builder", harness: "codex", role: "builder" });
  await call(e, token, "connore_save", { type: "architecture", title: "Payments architecture",
    body: "Use Stripe checkout, webhooks verify signature, idempotency keys.", author: "claude-planner", tags: ["payments"] });
  await call(e, token, "connore_decision", { title: "DB choice", decision: "Postgres", reasoning: "relational", author: "claude-planner" });
  const hits = await call(e, token, "connore_search", { query: "payments stripe" });
  assert.equal(hits[0].title, "Payments architecture");
  const full = await call(e, token, "connore_get", { id: hits[0].id });
  assert.match(full.body, /idempotency/);
  const task = await call(e, token, "connore_task_create", { title: "Build checkout", createdBy: "claude-planner" });
  const claimed = await call(e, token, "connore_task_claim", { taskId: task.id, agent: "codex-builder" });
  assert.equal(claimed.assigneeName, "codex-builder");
  // second agent cannot steal
  const steal = await rpc(e, token, "tools/call", { name: "connore_task_claim", arguments: { taskId: task.id, agent: "claude-planner" } });
  assert.equal(steal.result.isError, true);
  const done = await call(e, token, "connore_task_complete", { taskId: task.id, agent: "codex-builder",
    result: "Checkout shipped", evidence: "tests 12/12", verdict: "worked" });
  assert.equal(done.task.status, "done");
  assert.equal(done.outcome.verdict, "worked");
  const info = await call(e, token, "connore_workspace_info");
  assert.equal(info.counts.agents, 2);
  assert.equal(info.counts.doneTasks, 1);
  const activity = await call(e, token, "connore_activity", { limit: 5 });
  assert.ok(activity.length >= 1);
});

test("workspace isolation + unauthorized tools/call", async () => {
  const e = env();
  const a = await makeWorkspace(e, "A");
  const b = await makeWorkspace(e, "B");
  await call(e, a.token, "connore_save", { type: "memory", title: "Secret A", body: "alpha" });
  const hitsB = await call(e, b.token, "connore_search", { query: "alpha secret" });
  assert.equal(hitsB.length, 0);
  const noAuth = await rpc(e, null, "tools/call", { name: "connore_workspace_info", arguments: {} });
  assert.equal(noAuth.result.isError, true);
  const badToken = await rpc(e, "cnr_wrong", "tools/call", { name: "connore_workspace_info", arguments: {} });
  assert.equal(badToken.result.isError, true);
});

test("free tier limits enforced", async () => {
  const e = env();
  const { token } = await makeWorkspace(e, "Freebie", "free");
  for (const n of ["a1", "a2", "a3"]) await call(e, token, "connore_agent_register", { name: n });
  const fourth = await rpc(e, token, "tools/call", { name: "connore_agent_register", arguments: { name: "a4" } });
  assert.equal(fourth.result.isError, true);
  assert.match(fourth.result.content[0].text, /limit/);
});

test("auth: signup, session, create free workspace, login, rotate, dashboard", async () => {
  const e = env();
  const dash = await worker.fetch(req("/dashboard", { method: "GET" }), e);
  assert.equal(dash.status, 200);
  assert.match(await dash.text(), /Create account/);
  // unauthenticated workspace creation blocked
  assert.equal((await worker.fetch(req("/workspaces", { body: { name: "Nope" } }), e)).status, 401);
  const signup = await worker.fetch(req("/auth/signup", { body: { name: "Test", email: "Test@Example.com", password: "password123" } }), e);
  assert.equal(signup.status, 201);
  const cookie = signup.headers.get("set-cookie");
  assert.match(cookie, /connore\.session_token=/); assert.match(cookie, /HttpOnly/);
  const storedUser = [...e.DB.users.values()][0];
  assert.ok(!storedUser.data.includes("password123"), "password not stored plain");
  const withCookie = (path, opts={}) => new Request(`https://www.connoreai.com/mcp${path}`, {
    method: opts.method||"POST", headers: { "content-type":"application/json", cookie: cookie.split(";")[0] },
    body: opts.body===undefined?undefined:JSON.stringify(opts.body) });
  // NOTE worker paths are unprefixed; www proxy strips /mcp
  const me = await worker.fetch(new Request("https://x/auth/me",{headers:{cookie:cookie.split(";")[0]}}), e);
  assert.equal((await me.json()).user.email, "test@example.com");
  const created = await worker.fetch(new Request("https://x/workspaces",{method:"POST",headers:{"content-type":"application/json",cookie:cookie.split(";")[0]},body:JSON.stringify({name:"My Team",tier:"enterprise"})}), e);
  assert.equal(created.status, 201);
  const { workspace, token } = await created.json();
  assert.equal(workspace.tier, "free", "self-serve cannot self-upgrade");
  assert.ok(token.startsWith("cnr_"));
  const list = await rpc(e, token, "tools/list");
  assert.equal(list.result.tools.length, 23);
  const info = await call(e, token, "connore_workspace_info");
  assert.equal(info.workspace.name, "My Team");
  // duplicate signup + wrong password
  assert.equal((await worker.fetch(req("/auth/signup",{body:{email:"test@example.com",password:"password123"}}),e)).status,409);
  assert.equal((await worker.fetch(req("/auth/login",{body:{email:"test@example.com",password:"wrongpass1"}}),e)).status,401);
  const login = await worker.fetch(req("/auth/login",{body:{email:"test@example.com",password:"password123"}}),e);
  assert.equal(login.status,200);
  // rotate invalidates old token
  const rot = await worker.fetch(new Request(`https://x/workspaces/${workspace.id}/rotate`,{method:"POST",headers:{cookie:cookie.split(";")[0]}}),e);
  assert.equal(rot.status,200);
  const newToken=(await rot.json()).token;
  const oldUse = await rpc(e, token, "tools/call", { name:"connore_workspace_info", arguments:{} });
  assert.equal(oldUse.result.isError, true);
  await call(e, newToken, "connore_workspace_info");
});

test("profile: enriched me, edit name, overview, change password", async () => {
  const e = env();
  const signup = await worker.fetch(req("/auth/signup", { body: { name: "Abhi Singh", email: "abhi@example.com", password: "password123" } }), e);
  assert.equal(signup.status, 201);
  const cookie = signup.headers.get("set-cookie").split(";")[0];
  const H = { "content-type":"application/json", cookie };
  const created = await worker.fetch(new Request("https://x/workspaces",{method:"POST",headers:H,body:JSON.stringify({name:"Team"})}), e);
  const { workspace, token } = await created.json();
  await call(e, token, "connore_agent_register", { name: "cursor-ui", harness: "cursor" });
  await call(e, token, "connore_save", { type:"architecture", title:"Arch", body:"shared brain" });
  const me = await (await worker.fetch(new Request("https://x/auth/me",{headers:{cookie}}), e)).json();
  assert.equal(me.user.initials, "AS");
  assert.equal(me.user.plan.label, "Free");
  assert.equal(me.user.workspacesCount, 1);
  assert.equal(me.user.usage.agents, 1);
  assert.equal(me.user.usage.contextRows, 1);
  assert.equal(me.workspaces[0].counts.agents, 1);
  assert.ok(!JSON.stringify(me).includes(token), "token never exposed in profile");
  const patch = await worker.fetch(new Request("https://x/auth/profile",{method:"PATCH",headers:H,body:JSON.stringify({name:"Abhinay Singh"})}), e);
  assert.equal(patch.status, 200);
  assert.equal((await patch.json()).user.name, "Abhinay Singh");
  const ov = await (await worker.fetch(new Request(`https://x/workspaces/${workspace.id}/overview`,{headers:{cookie}}), e)).json();
  assert.equal(ov.agents[0].name, "cursor-ui");
  assert.equal(ov.context[0].title, "Arch");
  assert.ok(ov.activity.length >= 1);
  // other user cannot read overview
  const other = await worker.fetch(req("/auth/signup", { body: { email: "other@example.com", password: "password123" } }), e);
  const oc = other.headers.get("set-cookie").split(";")[0];
  assert.equal((await worker.fetch(new Request(`https://x/workspaces/${workspace.id}/overview`,{headers:{cookie:oc}}), e)).status, 403);
  // change password: wrong current, then ok, old fails, new works
  assert.equal((await worker.fetch(new Request("https://x/auth/change-password",{method:"POST",headers:H,body:JSON.stringify({currentPassword:"nope-nope",newPassword:"newpassword1"})}), e)).status, 401);
  assert.equal((await worker.fetch(new Request("https://x/auth/change-password",{method:"POST",headers:H,body:JSON.stringify({currentPassword:"password123",newPassword:"newpassword1"})}), e)).status, 200);
  assert.equal((await worker.fetch(req("/auth/login",{body:{email:"abhi@example.com",password:"password123"}}),e)).status,401);
  assert.equal((await worker.fetch(req("/auth/login",{body:{email:"abhi@example.com",password:"newpassword1"}}),e)).status,200);
  const dash = await (await worker.fetch(req("/dashboard", { method: "GET" }), e)).text();
  assert.match(dash, /Profile/); assert.match(dash, /Change password/); assert.match(dash, /Connect any agent/);
});


// --- v1.4 backend hardening ---
async function signupUser(e, email, name = "User") {
  const r = await worker.fetch(req("/auth/signup", { body: { name, email, password: "password123" } }), e);
  assert.equal(r.status, 201);
  const cookie = r.headers.get("set-cookie").split(";")[0];
  const H = { "content-type": "application/json", cookie };
  const callApi = (path, method = "GET", body) =>
    worker.fetch(new Request(`https://x${path}`, { method, headers: H, body: body === undefined ? undefined : JSON.stringify(body) }), e);
  return { cookie, H, callApi };
}

test("backend: forgot/reset/verify token flow, no account enumeration", async () => {
  const e = env();
  const { callApi } = await signupUser(e, "reset@example.com");
  // forgot for unknown email still 200, email not configured in tests
  const ghost = await worker.fetch(req("/auth/forgot-password", { body: { email: "ghost@example.com" } }), e);
  assert.equal(ghost.status, 200);
  assert.equal((await ghost.json()).emailConfigured, false);
  await worker.fetch(req("/auth/forgot-password", { body: { email: "reset@example.com" } }), e);
  // token only exists hashed in DB; simulate emailed link via admin reset-link
  const me = await (await callApi("/auth/me")).json();
  assert.equal(me.user.emailVerified, false);
  const linkRes = await worker.fetch(req(`/admin/users/${me.user.id}/reset-link`, { token: "admin-test-token", body: {} }), e);
  assert.equal(linkRes.status, 201);
  const { link } = await linkRes.json();
  const token = new URL(link).searchParams.get("reset");
  assert.ok(token.startsWith("rst_"));
  const bad = await worker.fetch(req("/auth/reset-password", { body: { token: "rst_nope", newPassword: "newpassword1" } }), e);
  assert.equal(bad.status, 400);
  const ok = await worker.fetch(req("/auth/reset-password", { body: { token, newPassword: "newpassword1" } }), e);
  assert.equal(ok.status, 200);
  // token single-use, old session revoked, old password dead, new works
  assert.equal((await worker.fetch(req("/auth/reset-password", { body: { token, newPassword: "anotherpass1" } }), e)).status, 400);
  assert.equal((await callApi("/auth/me")).status, 401);
  assert.equal((await worker.fetch(req("/auth/login", { body: { email: "reset@example.com", password: "password123" } }), e)).status, 401);
  assert.equal((await worker.fetch(req("/auth/login", { body: { email: "reset@example.com", password: "newpassword1" } }), e)).status, 200);
  // verify link via admin
  const vRes = await worker.fetch(req(`/admin/users/${me.user.id}/verify-link`, { token: "admin-test-token", body: {} }), e);
  const vToken = new URL((await vRes.json()).link).searchParams.get("verify");
  assert.equal((await worker.fetch(req("/auth/verify-email", { body: { token: vToken } }), e)).status, 200);
});

test("backend: members/invites/roles, per-agent keys, usage, audit, export/import", async () => {
  const e = env();
  const owner = await signupUser(e, "owner@example.com", "Owner");
  const created = await (await owner.callApi("/workspaces", "POST", { name: "Team" })).json();
  const wsId = created.workspace.id, masterToken = created.token;
  await call(e, masterToken, "connore_save", { type: "architecture", title: "Arch", body: "shared brain" });

  // invite viewer, accept as second user, viewer can overview but not manage
  const invite = await owner.callApi(`/workspaces/${wsId}/members`, "POST", { email: "mate@example.com", role: "viewer" });
  assert.equal(invite.status, 201);
  const inviteToken = new URL((await invite.json()).inviteLink).searchParams.get("invite");
  const mate = await signupUser(e, "mate@example.com", "Mate");
  const accept = await mate.callApi("/auth/accept-invite", "POST", { token: inviteToken });
  assert.equal(accept.status, 200);
  assert.equal((await mate.callApi(`/workspaces/${wsId}/overview`)).status, 200);
  assert.equal((await mate.callApi(`/workspaces/${wsId}/export`)).status, 403);
  assert.equal((await mate.callApi(`/workspaces/${wsId}/keys`, "POST", { name: "x" })).status, 403);
  const mateMe = await (await mate.callApi("/auth/me")).json();
  assert.equal(mateMe.workspaces[0].role, "viewer");
  const members = await (await owner.callApi(`/workspaces/${wsId}/members`)).json();
  assert.equal(members.members[0].email, "mate@example.com");
  // promote then remove
  const mateId = mateMe.user.id;
  assert.equal((await owner.callApi(`/workspaces/${wsId}/members/${mateId}`, "PATCH", { role: "admin" })).status, 200);
  assert.equal((await mate.callApi(`/workspaces/${wsId}/export`)).status, 200);

  // per-agent read-only key bound to an agent
  const keyRes = await owner.callApi(`/workspaces/${wsId}/keys`, "POST", { name: "reader", agentName: "cursor-ui", scopes: ["read"] });
  assert.equal(keyRes.status, 201);
  const { key, token: keyToken } = await keyRes.json();
  const hits = await call(e, keyToken, "connore_search", { query: "arch" });
  assert.equal(hits[0].title, "Arch");
  const writeDenied = await rpc(e, keyToken, "tools/call", { name: "connore_save", arguments: { title: "No", body: "no" } });
  assert.equal(writeDenied.result.isError, true);
  assert.match(writeDenied.result.content[0].text, /read-only/);
  // master token still works; revoke key kills only the key
  await call(e, masterToken, "connore_workspace_info");
  assert.equal((await owner.callApi(`/workspaces/${wsId}/keys/${key.id}`, "DELETE")).status, 200);
  const revoked = await rpc(e, keyToken, "tools/call", { name: "connore_workspace_info", arguments: {} });
  assert.equal(revoked.result.isError, true);
  await call(e, masterToken, "connore_workspace_info");

  // usage + audit recorded
  const usage = await (await owner.callApi(`/workspaces/${wsId}/usage`)).json();
  assert.ok(usage.totals.mcpCalls >= 3);
  assert.ok(usage.days[0].toolCalls.connore_save >= 1);
  const audit = await (await owner.callApi(`/workspaces/${wsId}/audit`)).json();
  const actions = audit.audit.map((a) => a.action);
  assert.ok(actions.includes("member.invited") && actions.includes("api_key.created") && actions.includes("api_key.revoked"));

  // export then import as a fresh workspace
  const exp = await (await owner.callApi(`/workspaces/${wsId}/export`)).json();
  assert.equal(exp.format, "connore-workspace-export/v1");
  assert.ok(!JSON.stringify(exp).includes(masterToken));
  const imp = await owner.callApi("/workspaces/import", "POST", exp);
  assert.equal(imp.status, 201);
  const impBody = await imp.json();
  const impHits = await call(e, impBody.token, "connore_search", { query: "arch" });
  assert.equal(impHits[0].title, "Arch");

  // remove member, delete workspace (owner only)
  assert.equal((await owner.callApi(`/workspaces/${wsId}/members/${mateId}`, "DELETE")).status, 200);
  assert.equal((await mate.callApi(`/workspaces/${wsId}/overview`)).status, 403);
  assert.equal((await owner.callApi(`/workspaces/${impBody.workspace.id}`, "DELETE")).status, 200);
});

test("backend: admin stats/tier/suspend, sessions, persistent rate limit", async () => {
  const e = env();
  const { workspace, token } = await makeWorkspace(e, "AdminCo", "free");
  assert.equal((await worker.fetch(req("/admin/stats", { method: "GET" }), e)).status, 401);
  const stats = await (await worker.fetch(req("/admin/stats", { method: "GET", token: "admin-test-token" }), e)).json();
  assert.equal(stats.workspaces, 1);
  assert.equal(stats.emailConfigured, false);
  const patched = await worker.fetch(new Request(`https://x/admin/workspaces/${workspace.id}`, {
    method: "PATCH", headers: { "content-type": "application/json", authorization: "Bearer admin-test-token" },
    body: JSON.stringify({ tier: "pro" }) }), e);
  assert.equal((await patched.json()).workspace.tier, "pro");
  // suspend blocks tools/call, unsuspend restores; token unchanged
  await worker.fetch(new Request(`https://x/admin/workspaces/${workspace.id}`, {
    method: "PATCH", headers: { "content-type": "application/json", authorization: "Bearer admin-test-token" },
    body: JSON.stringify({ suspended: true }) }), e);
  const blocked = await rpc(e, token, "tools/call", { name: "connore_workspace_info", arguments: {} });
  assert.equal(blocked.result.isError, true);
  assert.match(blocked.result.content[0].text, /suspended/);
  await worker.fetch(new Request(`https://x/admin/workspaces/${workspace.id}`, {
    method: "PATCH", headers: { "content-type": "application/json", authorization: "Bearer admin-test-token" },
    body: JSON.stringify({ suspended: false }) }), e);
  await call(e, token, "connore_workspace_info");
  // sessions list + revoke others
  const u = await signupUser(e, "sess@example.com");
  const sessions = await (await u.callApi("/auth/sessions")).json();
  assert.equal(sessions.count, 1);
  assert.equal((await u.callApi("/auth/sessions", "DELETE")).status, 200);
  assert.equal((await u.callApi("/auth/me")).status, 200);
  // forgot-password rate limit is persistent in D1 (10/min per IP)
  let last = 200;
  for (let i = 0; i < 12; i++)
    last = (await worker.fetch(req("/auth/forgot-password", { body: { email: "sess@example.com" } }), e)).status;
  assert.equal(last, 429);
  assert.ok(e.DB.sqlite.prepare("SELECT COUNT(*) c FROM rate_limits").get().c >= 1);
});

test("dashboard inline script parses (auth buttons wired)", async () => {
  const env = { DB: new FakeD1() };
  const res = await worker.fetch(new Request("https://www.connoreai.com/dashboard"), env);
  const html = await res.text();
  const m = html.match(/<script>([\s\S]*)<\/script>/);
  assert.ok(m, "script tag present");
  new Function(m[1]); // throws SyntaxError if escaping regresses
  assert.match(html, /credentials:'same-origin'/);
});

test("auth hardening: __Host cookie, CSRF origin block, credentialed CORS", async () => {
  const env = { DB: new FakeD1() };
  const signup = await worker.fetch(new Request("https://www.connoreai.com/auth/signup", {
    method: "POST", headers: { "content-type": "application/json", origin: "https://www.connoreai.com" },
    body: JSON.stringify({ name: "Hard", email: "hard@example.com", password: "password123" }),
  }), env);
  assert.equal(signup.status, 201);
  const cookie = signup.headers.get("set-cookie") || "";
  assert.match(cookie, /^__Host-connore_session=sess_/);
  assert.match(cookie, /HttpOnly; Secure; SameSite=Lax/);
  assert.equal(signup.headers.get("access-control-allow-origin"), "https://www.connoreai.com");
  assert.equal(signup.headers.get("access-control-allow-credentials"), "true");
  const pair = cookie.split(";")[0];
  const me = await worker.fetch(new Request("https://www.connoreai.com/auth/me", { headers: { cookie: pair } }), env);
  assert.equal(me.status, 200);
  // legacy cookie name still accepted
  const legacy = pair.replace("__Host-connore_session", "connore_session");
  const me2 = await worker.fetch(new Request("https://www.connoreai.com/auth/me", { headers: { cookie: legacy } }), env);
  assert.equal(me2.status, 200);
  // cross-origin mutating request blocked even with valid cookie
  const csrf = await worker.fetch(new Request("https://www.connoreai.com/workspaces", {
    method: "POST", headers: { "content-type": "application/json", cookie: pair, origin: "https://evil.example" },
    body: JSON.stringify({ name: "pwn" }),
  }), env);
  assert.equal(csrf.status, 403);
  // logout clears both cookie names
  const out = await worker.fetch(new Request("https://www.connoreai.com/auth/logout", {
    method: "POST", headers: { "content-type": "application/json", cookie: pair, origin: "https://www.connoreai.com" }, body: "{}",
  }), env);
  assert.equal(out.status, 200);
  const cleared = out.headers.getSetCookie ? out.headers.getSetCookie() : [out.headers.get("set-cookie")];
  assert.equal(cleared.length, 5);
  const me3 = await worker.fetch(new Request("https://www.connoreai.com/auth/me", { headers: { cookie: pair } }), env);
  assert.equal(me3.status, 401);
});


test("multi-agent: planner delegates with dependencies, builder hands off, reviewer verifies", async () => {
  const e = env();
  const { token } = await makeWorkspace(e, "Orchestra", "pro");
  await call(e, token, "connore_agent_register", { name: "planner-1", role: "planner", harness: "claude-code" });
  await call(e, token, "connore_agent_register", { name: "researcher-1", role: "researcher", harness: "gemini-cli" });
  await call(e, token, "connore_agent_register", { name: "builder-1", role: "builder", harness: "codex" });
  await call(e, token, "connore_agent_register", { name: "reviewer-1", role: "reviewer", harness: "cursor" });
  const plan = await call(e, token, "connore_plan_create", {
    title: "Ship rate limiting", goal: "Protect the API", createdBy: "planner-1",
    steps: [
      { key: "research", title: "Research current gateway", assigneeRole: "researcher",
        acceptanceCriteria: "Gateway and store documented in shared context" },
      { key: "build", title: "Implement rate limiting", assigneeRole: "builder", dependsOnKeys: ["research"],
        acceptanceCriteria: "429 after limit, tests pass", reviewer: "reviewer-1", reviewRequired: true },
    ] });
  assert.ok(plan.planId);
  const [research, build] = plan.tasks;
  assert.equal(research.assigneeName, "researcher-1");
  assert.equal(build.ready, false);
  assert.equal(build.blockedBy[0].title, "Research current gateway");
  // builder cannot claim blocked work
  const early = await rpc(e, token, "tools/call", { name: "connore_task_claim", arguments: { taskId: build.id, agent: "builder-1" } });
  assert.equal(early.result.isError, true);
  assert.match(early.result.content[0].text, /blocked/);
  // delegation landed in builder inbox
  const inbox = await call(e, token, "connore_message_list", { agent: "builder-1", unreadOnly: true });
  assert.ok(inbox.some((m) => m.type === "delegation" && m.taskId === build.id));
  // researcher saves context, hands off, completes
  const ctx = await call(e, token, "connore_save", { type: "architecture", title: "Gateway findings",
    body: "Single gateway, Redis already running.", author: "researcher-1" });
  await call(e, token, "connore_message_send", { from: "researcher-1", to: "builder-1",
    subject: "Gateway is Redis-backed", body: "Use the existing Redis, do not add in-memory counters.", taskId: build.id, contextIds: [ctx.id] });
  const doneResearch = await call(e, token, "connore_task_complete", { taskId: research.id, agent: "researcher-1",
    result: "Gateway documented", evidence: ctx.id, verdict: "worked" });
  assert.equal(doneResearch.task.status, "done");
  // now builder claims, completes -> in_review, not done
  const claimed = await call(e, token, "connore_task_claim", { taskId: build.id, agent: "builder-1" });
  assert.equal(claimed.status, "claimed");
  const submitted = await call(e, token, "connore_task_complete", { taskId: build.id, agent: "builder-1",
    result: "Rate limiting shipped at gateway", evidence: "tests 18/18, 429 verified", verdict: "worked" });
  assert.equal(submitted.task.status, "in_review");
  assert.equal(submitted.reviewRequested, true);
  // builder cannot self-approve
  const selfReview = await rpc(e, token, "tools/call", { name: "connore_task_review",
    arguments: { taskId: build.id, reviewer: "builder-1", verdict: "approved" } });
  assert.equal(selfReview.result.isError, true);
  // reviewer requests changes first
  const changes = await call(e, token, "connore_task_review", { taskId: build.id, reviewer: "reviewer-1",
    verdict: "changes_requested", feedback: "Add per-key limits, not just per-IP." });
  assert.equal(changes.task.status, "changes_requested");
  const builderInbox = await call(e, token, "connore_message_list", { agent: "builder-1", unreadOnly: true });
  assert.ok(builderInbox.some((m) => m.type === "review_result"));
  // builder fixes, resubmits, reviewer approves -> done + outcome + review stored
  await call(e, token, "connore_task_claim", { taskId: build.id, agent: "builder-1" });
  await call(e, token, "connore_task_complete", { taskId: build.id, agent: "builder-1",
    result: "Per-key and per-IP limits shipped", evidence: "tests 21/21", verdict: "worked" });
  const approved = await call(e, token, "connore_task_review", { taskId: build.id, reviewer: "reviewer-1",
    verdict: "approved", feedback: "Meets acceptance criteria.", evidence: "re-ran suite 21/21" });
  assert.equal(approved.task.status, "done");
  assert.equal(approved.outcome.verdict, "worked");
  assert.match(approved.outcome.evidence, /Verified by|Reviewer/);
  // handoff + orchestration status
  const extra = await call(e, token, "connore_delegate", { from: "planner-1", toRole: "researcher",
    title: "Research billing webhooks", acceptanceCriteria: "Findings saved as context" });
  const handed = await call(e, token, "connore_handoff", { taskId: extra.id, from: "researcher-1", to: "builder-1",
    summary: "Stripe webhooks already verified in gateway.", nextSteps: "Reuse the same verifier." });
  assert.equal(handed.task.assigneeName, "builder-1");
  assert.equal(handed.message.type, "handoff");
  const status = await call(e, token, "connore_orchestration_status", { planId: plan.planId });
  assert.equal(status.tasksByStatus.done, 2);
  assert.equal(status.agentsByRole.reviewer[0].name, "reviewer-1");
  const info = await call(e, token, "connore_workspace_info");
  assert.equal(info.counts.reviews, 2);
  assert.ok(info.counts.messages >= 5);
  assert.deepEqual(info.roles.planner, ["planner-1"]);
  const activity = await call(e, token, "connore_activity", { limit: 50 });
  assert.ok(activity.some((a) => a.action === "plan.created"));
  assert.ok(activity.some((a) => a.action === "task.review_approved"));
});

test("better auth: legacy PBKDF2 user migrates on login, id + workspace preserved, hash upgraded", async () => {
  const db = new FakeD1();
  const legacyEnv = { DB: db, CONNORE_ADMIN_TOKEN: "admin-test-token" }; // no BA secret
  const signup = await worker.fetch(req("/auth/signup", { body: { name: "Legacy", email: "legacy@example.com", password: "password123" } }), legacyEnv);
  assert.equal(signup.status, 201);
  const legacyCookie = signup.headers.get("set-cookie").split(";")[0];
  assert.match(legacyCookie, /__Host-connore_session=sess_/);
  const created = await worker.fetch(new Request("https://x/workspaces", { method: "POST",
    headers: { "content-type": "application/json", cookie: legacyCookie }, body: JSON.stringify({ name: "Legacy Team" }) }), legacyEnv);
  assert.equal(created.status, 201);
  const legacyUser = JSON.parse(db.sqlite.prepare("SELECT data FROM users WHERE email=?").get("legacy@example.com").data);
  // Now enable Better Auth on the same DB.
  const baEnv = { DB: db, CONNORE_ADMIN_TOKEN: "admin-test-token", BETTER_AUTH_SECRET: "test-better-auth-secret-32-chars-minimum" };
  const health = await (await worker.fetch(req("/health", { method: "GET" }), baEnv)).json();
  assert.equal(health.authProvider, "better-auth");
  // Existing legacy session still works after BA is enabled.
  const meLegacy = await worker.fetch(new Request("https://x/auth/me", { headers: { cookie: legacyCookie } }), baEnv);
  assert.equal(meLegacy.status, 200);
  // Wrong password rejected, correct password migrates.
  assert.equal((await worker.fetch(req("/auth/login", { body: { email: "legacy@example.com", password: "wrongpass1" } }), baEnv)).status, 401);
  const login = await worker.fetch(req("/auth/login", { body: { email: "legacy@example.com", password: "password123" } }), baEnv);
  assert.equal(login.status, 200);
  assert.match(login.headers.get("set-cookie"), /connore\.session_token=/);
  const baUser = db.sqlite.prepare("SELECT * FROM ba_users WHERE email=?").get("legacy@example.com");
  assert.equal(baUser.id, legacyUser.id, "user id preserved");
  const cred = db.sqlite.prepare("SELECT password FROM ba_accounts WHERE providerId='credential' AND userId=?").get(baUser.id);
  assert.ok(!cred.password.startsWith("pbkdf2$"), "credential rehashed to Better Auth scrypt");
  assert.ok(!cred.password.includes("password123"));
  // Workspace still owned by the same user; BA session sees it.
  const baCookie = login.headers.get("set-cookie").split(";")[0];
  const me = await (await worker.fetch(new Request("https://x/auth/me", { headers: { cookie: baCookie } }), baEnv)).json();
  assert.equal(me.user.id, legacyUser.id);
  assert.equal(me.workspaces.length, 1);
  assert.equal(me.workspaces[0].name, "Legacy Team");
  // Direct Better Auth endpoint also works.
  const direct = await worker.fetch(new Request("https://www.connoreai.com/auth/ba/sign-in/email", {
    method: "POST", headers: { "content-type": "application/json", origin: "https://www.connoreai.com" },
    body: JSON.stringify({ email: "legacy@example.com", password: "password123" }) }), baEnv);
  assert.equal(direct.status, 200);
  // Logout kills BA session.
  const out = await worker.fetch(new Request("https://x/auth/logout", { method: "POST",
    headers: { "content-type": "application/json", cookie: baCookie, origin: "https://www.connoreai.com" }, body: "{}" }), baEnv);
  assert.equal(out.status, 200);
  assert.equal((await worker.fetch(new Request("https://x/auth/me", { headers: { cookie: baCookie } }), baEnv)).status, 401);
});

test("google oauth: setup state honest, configured provider builds callback URL", async () => {
  const e0 = env();
  const h0 = await (await worker.fetch(req("/health", { method: "GET" }), e0)).json();
  assert.equal(h0.googleConfigured, false);
  assert.equal(h0.oauthSetup.google.callbackUrl, "https://www.connoreai.com/mcp/auth/ba/callback/google");
  const dash = await (await worker.fetch(req("/dashboard", { method: "GET" }), e0)).text();
  assert.match(dash, /Continue with Google/);
  assert.match(dash, /Setup pending/);
  assert.match(dash, /or continue with email/);

  const e = { ...env(), GOOGLE_CLIENT_ID: "test-client-id.apps.googleusercontent.com", GOOGLE_CLIENT_SECRET: "test-secret" };
  const h = await (await worker.fetch(req("/health", { method: "GET" }), e)).json();
  assert.equal(h.googleConfigured, true);
  assert.deepEqual(h.oauthProviders, ["google"]);
  const res = await worker.fetch(new Request("https://www.connoreai.com/auth/ba/sign-in/social", {
    method: "POST", headers: { "content-type": "application/json", origin: "https://www.connoreai.com" },
    body: JSON.stringify({ provider: "google", callbackURL: "/mcp/dashboard", errorCallbackURL: "/mcp/dashboard" }),
  }), e);
  assert.equal(res.status, 200);
  const data = await res.json();
  const u = new URL(data.url);
  assert.equal(u.hostname, "accounts.google.com");
  assert.equal(u.searchParams.get("redirect_uri"), "https://www.connoreai.com/mcp/auth/ba/callback/google");
  assert.equal(u.searchParams.get("prompt"), "select_account");
  assert.match(u.searchParams.get("scope") || "", /openid/);
});

test("cloud agents: BYO key encrypted, claim, complete to review, reviewer approves", async () => {
  const e = env();
  const signup = await worker.fetch(req("/auth/signup", { body: { name: "Cloud", email: "cloud@example.com", password: "password123" } }), e);
  assert.equal(signup.status, 201);
  const cookie = signup.headers.get("set-cookie").split(";")[0];
  const H = { "content-type": "application/json", cookie };
  const created = await worker.fetch(new Request("https://x/workspaces", { method: "POST", headers: H, body: JSON.stringify({ name: "Cloud Team" }) }), e);
  const { workspace, token } = await created.json();
  const SECRET = "sk-test-cloud-secret-1234";
  const mk = async (body) => worker.fetch(new Request(`https://x/workspaces/${workspace.id}/cloud-agents`,
    { method: "POST", headers: H, body: JSON.stringify(body) }), e);
  const bRes = await mk({ name: "cloud-builder", role: "builder", provider: "openai", model: "test-model",
    apiKey: SECRET, contextAccess: "read_write", systemPrompt: "You build." });
  assert.equal(bRes.status, 201);
  const bText = await bRes.text();
  assert.ok(!bText.includes(SECRET), "key never returned");
  const builder = JSON.parse(bText).agent;
  assert.equal(builder.hasApiKey, true);
  assert.equal(builder.apiKeyHint, "...1234");
  assert.equal(builder.cloud, true);
  const rRes = await mk({ name: "cloud-reviewer", role: "reviewer", provider: "openai", model: "test-model", apiKey: SECRET });
  assert.equal(rRes.status, 201);
  const reviewer = (await rRes.json()).agent;
  // duplicate name rejected, bad provider rejected
  assert.equal((await mk({ name: "cloud-builder", role: "builder" })).status, 409);
  assert.equal((await mk({ name: "x1", role: "builder", provider: "nope" })).status, 400);
  // key not exposed via overview, MCP agent_list, or export; encrypted at rest
  const ov = await (await worker.fetch(new Request(`https://x/workspaces/${workspace.id}/overview`, { headers: { cookie } }), e)).text();
  assert.ok(!ov.includes(SECRET) && !ov.includes("apiKeyEncrypted"));
  const agents = await call(e, token, "connore_agent_list", {});
  assert.ok(!JSON.stringify(agents).includes(SECRET));
  const exp = await (await worker.fetch(new Request(`https://x/workspaces/${workspace.id}/export`, { headers: { cookie } }), e)).text();
  assert.ok(!exp.includes(SECRET) && !exp.includes("apiKeyEncrypted"));
  const raw = e.DB.sqlite.prepare("SELECT data FROM entities WHERE kind='agents'").all().map((r) => r.data).join("");
  assert.ok(!raw.includes(SECRET), "key encrypted at rest");
  assert.ok(raw.includes("apiKeyEncrypted"));

  await call(e, token, "connore_save", { type: "architecture", title: "Brain", body: "shared context brain" });
  const task = await call(e, token, "connore_delegate", { from: "human", to: "cloud-builder",
    title: "Write landing copy", description: "Headline for Connore", acceptanceCriteria: "One headline",
    reviewer: "cloud-reviewer", reviewRequired: true });

  const realFetch = globalThis.fetch;
  let providerCalls = 0;
  globalThis.fetch = async (url, opts) => {
    assert.match(String(url), /api\.openai\.com/);
    assert.equal(opts.headers.authorization, `Bearer ${SECRET}`);
    providerCalls++;
    const content = providerCalls === 1 ? "Headline: The shared context brain for every agent."
      : "VERDICT: APPROVED\nMeets the acceptance criteria.";
    return new Response(JSON.stringify({ choices: [{ message: { content } }] }),
      { status: 200, headers: { "content-type": "application/json" } });
  };
  try {
    const run = await worker.fetch(new Request(`https://x/workspaces/${workspace.id}/cloud-agents/${builder.id}/run`,
      { method: "POST", headers: H, body: JSON.stringify({}) }), e);
    const runData = await run.json();
    assert.equal(run.status, 200, JSON.stringify(runData));
    assert.equal(runData.task.status, "in_review");
    assert.match(runData.output, /shared context brain/);
    assert.ok(runData.contextUsed.length >= 1);
    // reviewer cloud agent approves via MCP tool
    const reviewed = await call(e, token, "connore_cloud_agent_run", { agent: "cloud-reviewer", taskId: task.id });
    assert.equal(reviewed.task.status, "done");
    assert.equal(reviewed.review.verdict, "approved");
    assert.ok(reviewed.outcome.evidence.includes("cloud-reviewer"));
    // prompt-only run saves outcome + context (read_write)
    const promptRun = await worker.fetch(new Request(`https://x/workspaces/${workspace.id}/cloud-agents/${builder.id}/run`,
      { method: "POST", headers: H, body: JSON.stringify({ prompt: "Summarize the brain" }) }), e);
    assert.equal(promptRun.status, 200);
  } finally { globalThis.fetch = realFetch; }
  const ov2 = await (await worker.fetch(new Request(`https://x/workspaces/${workspace.id}/overview`, { headers: { cookie } }), e)).json();
  assert.equal(ov2.tasks.find((t) => t.id === task.id).status, "done");
  assert.ok(ov2.outcomes.length >= 2);
  assert.ok(ov2.context.some((c) => c.author === "cloud-builder"));
  // delete keeps outcomes
  const del = await worker.fetch(new Request(`https://x/workspaces/${workspace.id}/cloud-agents/${reviewer.id}`,
    { method: "DELETE", headers: H }), e);
  assert.equal(del.status, 200);
});

test("context files: dashboard CRUD over context rows", async () => {
  const e = env();
  const signup = await worker.fetch(new Request("https://www.connoreai.com/auth/signup", {
    method: "POST", headers: { "content-type": "application/json", origin: "https://www.connoreai.com" },
    body: JSON.stringify({ name: "Files", email: "files@example.com", password: "password123" }),
  }), e);
  assert.equal(signup.status, 201);
  const cookie = (signup.headers.get("set-cookie") || "").split(";")[0];
  const H = { "content-type": "application/json", cookie, origin: "https://www.connoreai.com" };
  const wsRes = await worker.fetch(new Request("https://www.connoreai.com/workspaces",
    { method: "POST", headers: H, body: JSON.stringify({ name: "Files WS" }) }), e);
  assert.equal(wsRes.status, 201);
  const { workspace, token } = await wsRes.json();
  const base = `https://www.connoreai.com/workspaces/${workspace.id}/context`;
  const created = await worker.fetch(new Request(base,
    { method: "POST", headers: H, body: JSON.stringify({ type: "architecture", title: "Architecture", body: "v1 brain", tags: ["core"] }) }), e);
  assert.equal(created.status, 201);
  const { file } = await created.json();
  assert.equal(file.version, 1);
  const edited = await worker.fetch(new Request(`${base}/${file.id}`,
    { method: "PATCH", headers: H, body: JSON.stringify({ body: "v2 brain, edited in dashboard" }) }), e);
  assert.equal(edited.status, 200);
  assert.equal((await edited.json()).file.version, 2);
  const listed = await (await worker.fetch(new Request(base, { headers: H }), e)).json();
  assert.equal(listed.files.length, 1);
  assert.match(listed.files[0].body, /v2 brain/);
  // agents see the edited file through MCP search
  const found = await call(e, token, "connore_search", { query: "edited dashboard" });
  assert.ok(JSON.stringify(found).includes("Architecture"));
  const del = await worker.fetch(new Request(`${base}/${file.id}`, { method: "DELETE", headers: H }), e);
  assert.equal(del.status, 200);
  const after = await (await worker.fetch(new Request(base, { headers: H }), e)).json();
  assert.equal(after.files.length, 0);
  // clean dashboard: 4 pages, no dense KPI clutter
  const html = await (await worker.fetch(new Request("https://www.connoreai.com/dashboard"), e)).text();
  for (const label of ["Context Workspace", "Context Files", 'id="view-mcp"', 'id="view-agents"', 'id="view-workspace"', 'id="view-files"'])
    assert.ok(html.includes(label), label);
  assert.ok(!html.includes("Agent channels") && !html.includes("Plan health"));
});

test("v1.17 upload, connectors honest state, results data, workflow run", async () => {
  const e = env();
  const { callApi } = await signupUser(e, "upload@example.com", "Uploader");
  const created = await (await callApi("/workspaces", "POST", { name: "Upload Team" })).json();
  const wsId = created.workspace.id, token = created.token;
  const up = await callApi(`/workspaces/${wsId}/context/upload`, "POST", { type: "architecture", files: [
    { name: "arch.md", path: "docs/arch.md", content: "# Payments\nStripe webhooks verify signatures." },
    { name: "metrics.csv", path: "data/metrics.csv", content: "day,signups\n2026-12-24,42" },
    { name: "config.json", path: "config.json", content: '{"brain":"shared"}' },
  ]});
  assert.equal(up.status, 201);
  const upData = await up.json();
  assert.equal(upData.files.length, 3);
  assert.match(upData.files[1].body, /1 data rows/);
  assert.match(upData.files[2].body, /"brain": "shared"/);
  const bad = await callApi(`/workspaces/${wsId}/context/upload`, "POST", { files: [{ name: "x.pdf", content: "nope" }] });
  assert.equal(bad.status, 400);
  const hits = await call(e, token, "connore_search", { query: "stripe webhooks" });
  assert.equal(hits[0].title, "arch");
  const cons = await (await callApi(`/workspaces/${wsId}/connectors`)).json();
  assert.equal(cons.connectors.length, 12);
  assert.equal(cons.connectors[0].name, "Google Drive");
  assert.equal(cons.connectors[0].status, "setup_pending");
  const saved = await callApi(`/workspaces/${wsId}/connectors`, "POST", { connectorId: "google-sheets" });
  assert.equal(saved.status, 201);
  assert.match((await saved.json()).note, /No data is syncing yet/);
  const wfRes = await callApi(`/workspaces/${wsId}/workflows`, "POST", {
    name: "Drive brief to doc", source: "Google Drive", goal: "Turn brief into reviewed doc",
    output: "Google Docs", roles: ["planner", "builder", "reviewer"] });
  assert.equal(wfRes.status, 201);
  const wf = (await wfRes.json()).workflow;
  const run = await callApi(`/workspaces/${wsId}/workflows/${wf.id}/run`, "POST", {});
  assert.equal(run.status, 201);
  const runData = await run.json();
  assert.equal(runData.tasks.length, 3);
  assert.deepEqual(runData.tasks[1].dependsOn, [runData.tasks[0].id]);
  assert.equal(runData.tasks[1].reviewRequired, true);
  const ov = await (await callApi(`/workspaces/${wsId}/overview`)).json();
  assert.equal(ov.context.length, 3);
  assert.equal(ov.workflows[0].runCount, 1);
  assert.equal(ov.connectors.find(c => c.id === "google-sheets").saved, true);
  assert.ok(Array.isArray(ov.outcomes));
  const html = await (await worker.fetch(new Request("https://www.connoreai.com/dashboard"), e)).text();
  for (const label of ["Upload folder", "Connectors", "Google Drive", "Results", "Workflows", "Context brain"])
    assert.match(html, new RegExp(label));
});
