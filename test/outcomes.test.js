import test from "node:test"
import assert from "node:assert/strict"
import { mkdtemp, mkdir, writeFile, readFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { run } from "../src/cli.js"
import { adjustmentFor, evidenceFor, latestSelectionRun, outcomeProposals } from "../src/lib/outcomes.js"
import { rankEntries } from "../src/lib/search.js"

async function fixture() {
  const root = await mkdtemp(join(tmpdir(), "connore-outcomes-"))
  await mkdir(join(root, ".ctx", "mine"), { recursive: true })
  await mkdir(join(root, ".ctx", "library"), { recursive: true })
  await writeFile(join(root, ".ctx", "PROCESS.md"), "# Process\n")
  await writeFile(join(root, ".ctx", "config.json"), JSON.stringify({ schemaVersion: 1, tools: [], pack: "", ignore: [], provider: "local" }))
  await writeFile(
    join(root, ".ctx", "mine", "auth.md"),
    "---\ntitle: Auth decision\ntype: decision\ntags: [auth]\nsource: user\ndescription: Session cookies\n---\n\n# Auth decision\nUse session cookies.\n",
  )
  await writeFile(
    join(root, ".ctx", "library", "deploy.md"),
    "---\ntitle: Auth guide\ntype: guide\ntags: [auth]\nsource: library\ndescription: Generic auth\n---\n\n# Auth guide\nGeneric auth guidance.\n",
  )
  return root
}

function capture() {
  let out = ""
  let err = ""
  return {
    io: { stdout: { write: (s) => { out += s } }, stderr: { write: (s) => { err += s } } },
    get out() { return out },
    get err() { return err },
  }
}

test("outcome evidence weights cited/merged above indexed/self-report", () => {
  const events = [
    { type: "selection", runId: "r1", rowId: "a", stage: "cited" },
    { type: "outcome", runId: "r1", signal: "merged", rowId: null },
    { type: "selection", runId: "r2", rowId: "b", stage: "indexed" },
    { type: "outcome", runId: "r2", signal: "agent-self-report", rowId: null },
  ]
  assert.ok(evidenceFor(events, "a").score > 0.9)
  assert.equal(adjustmentFor(evidenceFor(events, "a")), 0, "cold start: no ranking influence")
})

test("shadow ranking reports adjustment without reordering; bounded respects tiers", () => {
  const entries = [
    { id: "lib", path: ".ctx/library/auth.md", tier: 1, title: "auth", tags: "", description: "", headings: "", body: "auth auth auth" },
    { id: "mine", path: ".ctx/mine/auth.md", tier: 0, title: "auth", tags: "", description: "", headings: "", body: "auth" },
  ]
  const adjustments = new Map([["lib", 0.15], ["mine", -0.15]])
  const shadow = rankEntries(entries, "auth", { adjustments, mode: "shadow" })
  assert.equal(shadow[0].id, "lib", "shadow keeps base order")
  assert.equal(shadow[0].outcomeAdjustment, 0.15)
  const bounded = rankEntries(entries, "auth", { adjustments, mode: "bounded" })
  assert.equal(bounded[0].id, "mine", "mine tier never demoted below library")
})

test("repeated stale reports become proposals, never silent edits", () => {
  const events = [1, 2, 3].map((i) => ({ type: "outcome", runId: `r${i}`, signal: "row-stale", rowId: ".ctx/library/deploy.md" }))
  const proposals = outcomeProposals(events, [{ path: ".ctx/library/deploy.md" }])
  assert.equal(proposals.length, 1)
  assert.equal(proposals[0].kind, "review-row")
  assert.equal(proposals[0].status, "proposed")
})

test("cli: outcome records events, explain and proposals read them back", async () => {
  const root = await fixture()
  for (let i = 0; i < 3; i++) {
    const cap = capture()
    const code = await run(["outcome", "row-stale", "--row", ".ctx/library/deploy.md", "--run", `r${i}`, "--json"], { cwd: root, ...cap.io })
    assert.equal(code, 0, cap.err)
  }
  const log = await readFile(join(root, ".ctx", ".outcomes", "events.jsonl"), "utf8")
  assert.equal(log.trim().split("\n").length, 3)

  const explainCap = capture()
  assert.equal(await run(["outcomes", "explain", ".ctx/library/deploy.md", "--json"], { cwd: root, ...explainCap.io }), 0)
  const explained = JSON.parse(explainCap.out)
  assert.equal(explained.runs, 3)
  assert.ok(explained.association < 0)
  assert.match(explained.note, /not proof of causation/)

  const proposalsCap = capture()
  assert.equal(await run(["outcomes", "proposals", "--json"], { cwd: root, ...proposalsCap.io }), 0)
  assert.equal(JSON.parse(proposalsCap.out).proposals[0].kind, "review-row")

  // Undo removes the last outcome write through the existing run manifest.
  const undoCap = capture()
  assert.equal(await run(["undo", "--json"], { cwd: root, ...undoCap.io }), 0)
  const after = await readFile(join(root, ".ctx", ".outcomes", "events.jsonl"), "utf8")
  assert.equal(after.trim().split("\n").length, 2)
})

test("cli: search captures selections under a run id, without storing the query", async () => {
  const root = await fixture()
  const cap = capture()
  assert.equal(await run(["search", "auth", "--json"], { cwd: root, ...cap.io }), 0, cap.err)
  const payload = JSON.parse(cap.out)
  assert.match(payload.runId, /^run-\d{4}-\d{2}-\d{2}-[0-9a-f]{8}$/)
  assert.ok(payload.captured >= 1)
  assert.ok(payload.results.length >= 1)

  const log = await readFile(join(root, ".ctx", ".outcomes", "events.jsonl"), "utf8")
  const events = log.trim().split("\n").map((line) => JSON.parse(line))
  assert.equal(events.length, payload.captured)
  assert.ok(events.every((e) => e.type === "selection" && e.runId === payload.runId && e.stage === "recommended" && e.hash))
  assert.ok(!log.includes('"query"'), "query text is never stored")

  // Outcome without --run attaches to that captured run.
  const outcomeCap = capture()
  assert.equal(await run(["outcome", "merged", "--json"], { cwd: root, ...outcomeCap.io }), 0, outcomeCap.err)
  assert.equal(JSON.parse(outcomeCap.out).runId, payload.runId)
})

test("cli: repeated search in one run dedupes; --no-capture and capture:false record nothing", async () => {
  const root = await fixture()
  for (let i = 0; i < 2; i++) {
    const cap = capture()
    assert.equal(await run(["search", "auth", "--run", "session-1", "--json"], { cwd: root, ...cap.io }), 0, cap.err)
    if (i === 1) assert.equal(JSON.parse(cap.out).captured, 0, "same run + row + stage is not re-recorded")
  }
  const before = await readFile(join(root, ".ctx", ".outcomes", "events.jsonl"), "utf8")

  const noCap = capture()
  assert.equal(await run(["search", "auth", "--no-capture", "--json"], { cwd: root, ...noCap.io }), 0, noCap.err)
  assert.equal(JSON.parse(noCap.out).captured, 0)
  assert.equal(await readFile(join(root, ".ctx", ".outcomes", "events.jsonl"), "utf8"), before)

  await writeFile(
    join(root, ".ctx", "config.json"),
    JSON.stringify({ schemaVersion: 1, tools: [], pack: "", ignore: [], provider: "local", outcomes: { capture: false } }),
  )
  const offCap = capture()
  assert.equal(await run(["search", "auth", "--json"], { cwd: root, ...offCap.io }), 0, offCap.err)
  assert.equal(JSON.parse(offCap.out).captured, 0)
  assert.equal(await readFile(join(root, ".ctx", ".outcomes", "events.jsonl"), "utf8"), before)
})

test("latestSelectionRun ignores stale and future selections", () => {
  const now = Date.parse("2026-12-20T12:00:00Z")
  const events = [
    { type: "selection", runId: "old", at: "2026-12-18T12:00:00Z" },
    { type: "selection", runId: "recent", at: "2026-12-20T11:00:00Z" },
    { type: "selection", runId: "future", at: "2026-12-21T12:00:00Z" },
    { type: "outcome", runId: "recent", signal: "merged", at: "2026-12-20T11:30:00Z" },
  ]
  assert.equal(latestSelectionRun(events, { now }), "recent")
  assert.equal(latestSelectionRun([], { now }), null)
})
