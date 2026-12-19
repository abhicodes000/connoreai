import assert from "node:assert/strict"
import { test } from "node:test"
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { MockProvider } from "../providers/provider.js"
import { getConfiguration, getProject, getTask, generateExperimentId, getAllConfigurationIds, getAllProjectIds, getAllTaskIds } from "../config-manager.js"
import { SessionManager } from "../session-manager.js"
import { ExperimentRunner } from "../experiment-runner.js"
import { ResultCollector } from "../result-collector.js"
import { generateReport } from "../report-generator.js"

// ---------------------------------------------------------------------------
// Config manager
// ---------------------------------------------------------------------------

test("config manager returns valid configurations", () => {
  const config = getConfiguration("A-plain")
  assert.equal(config.id, "A-plain")
  assert.equal(config.connoreEnabled, false)
  assert.equal(config.lifecycleEnabled, false)
})

test("config manager returns valid projects", () => {
  const project = getProject("nextjs-react")
  assert.equal(project.id, "nextjs-react")
  assert.equal(project.type, "frontend")
})

test("config manager returns valid tasks", () => {
  const task = getTask("add-frontend-component")
  assert.equal(task.id, "add-frontend-component")
  assert.equal(task.category, "feature")
})

test("config manager throws on unknown IDs", () => {
  assert.throws(() => getConfiguration("unknown"), /Unknown configuration/)
  assert.throws(() => getProject("unknown"), /Unknown project/)
  assert.throws(() => getTask("unknown"), /Unknown task/)
})

test("generateExperimentId produces stable unique IDs", () => {
  const id1 = generateExperimentId("A-plain", "nextjs-react", "add-frontend-component", 1)
  const id2 = generateExperimentId("A-plain", "nextjs-react", "add-frontend-component", 1)
  assert.equal(id1, id2)
  const id3 = generateExperimentId("A-plain", "nextjs-react", "add-frontend-component", 2)
  assert.notEqual(id1, id3)
})

test("getAllConfigurationIds returns 4 configurations", () => {
  assert.equal(getAllConfigurationIds().length, 4)
})

test("getAllProjectIds returns 3 projects", () => {
  assert.equal(getAllProjectIds().length, 3)
})

test("getAllTaskIds returns 7 tasks", () => {
  assert.equal(getAllTaskIds().length, 7)
})

// ---------------------------------------------------------------------------
// Session manager
// ---------------------------------------------------------------------------

test("session manager creates isolated sessions", async () => {
  const sm = new SessionManager()
  const s1 = await sm.createSession("exp-1")
  const s2 = await sm.createSession("exp-2")
  assert.notEqual(s1.id, s2.id)
  assert.notEqual(s1.workDir, s2.workDir)
  await sm.cleanupAll()
})

test("session manager cleans up sessions", async () => {
  const sm = new SessionManager()
  const s = await sm.createSession("exp-cleanup")
  await sm.cleanupSession(s.id)
  const session = sm.getSession(s.id)
  assert.equal(session.status, "cleaned")
})

// ---------------------------------------------------------------------------
// Mock provider
// ---------------------------------------------------------------------------

test("mock provider returns configured responses", async () => {
  const provider = new MockProvider({
    model: "test-model",
    responses: { default: { content: "hello", filesRead: ["a.js"], filesModified: ["b.js"], testsPassed: true } },
    tokenUsage: { inputTokens: 10, outputTokens: 5, cachedTokens: 0 },
  })
  assert.equal(await provider.isAvailable(), true)
  const result = await provider.execute("test prompt", { taskId: "default" })
  assert.equal(result.usage.inputTokens, 10)
  assert.equal(result.usage.outputTokens, 5)
  assert.equal(result.parsed.testsPassed, true)
})

test("mock provider tracks call count", async () => {
  const provider = new MockProvider({ model: "test-model" })
  await provider.execute("prompt 1")
  await provider.execute("prompt 2")
  assert.equal(provider.callCount, 2)
})

test("mock provider can be unavailable", async () => {
  const provider = new MockProvider({ available: false })
  assert.equal(await provider.isAvailable(), false)
})

// ---------------------------------------------------------------------------
// Experiment runner
// ---------------------------------------------------------------------------

test("experiment runner runs single experiment", async () => {
  const provider = new MockProvider({ model: "test-model" })
  const runner = new ExperimentRunner(provider, { timeoutMs: 5000 })
  const result = await runner.runExperiment("A-plain", "nextjs-react", "add-frontend-component")
  assert.equal(result.status, "completed")
  assert.equal(result.config, "A-plain")
  assert.equal(result.project, "nextjs-react")
  assert.equal(result.task, "add-frontend-component")
  assert.ok(result.experimentId)
  assert.ok(result.sessionId)
  assert.ok(result.durationMs >= 0)
  await runner.sessionManager.cleanupAll()
})

test("experiment runner records token usage", async () => {
  const provider = new MockProvider({
    model: "test-model",
    tokenUsage: { inputTokens: 42, outputTokens: 17, cachedTokens: 3 },
  })
  const runner = new ExperimentRunner(provider, { timeoutMs: 5000 })
  const result = await runner.runExperiment("B-structured", "nodejs-backend", "fix-multi-file-bug")
  assert.equal(result.usage.inputTokens, 42)
  assert.equal(result.usage.outputTokens, 17)
  assert.equal(result.usage.cachedTokens, 3)
  await runner.sessionManager.cleanupAll()
})

test("experiment runner handles unavailable provider", async () => {
  const provider = new MockProvider({ available: false })
  const runner = new ExperimentRunner(provider, { timeoutMs: 5000 })
  const result = await runner.runExperiment("C-connore", "python-app", "add-api-endpoint")
  assert.equal(result.status, "failed")
  assert.ok(result.error.includes("not available"))
  await runner.sessionManager.cleanupAll()
})

test("experiment runner prevents duplicate experiment IDs", async () => {
  const provider = new MockProvider({ model: "test-model" })
  const runner = new ExperimentRunner(provider, { timeoutMs: 5000 })
  const r1 = await runner.runExperiment("A-plain", "nextjs-react", "add-frontend-component", { runNumber: 1 })
  const r2 = await runner.runExperiment("A-plain", "nextjs-react", "add-frontend-component", { runNumber: 2 })
  assert.notEqual(r1.experimentId, r2.experimentId)
  await runner.sessionManager.cleanupAll()
})

// ---------------------------------------------------------------------------
// Result collector
// ---------------------------------------------------------------------------

test("result collector prevents duplicates", async () => {
  const dir = await mkdtemp(join(tmpdir(), "bench-results-"))
  try {
    const collector = new ResultCollector(dir)
    const result = { experimentId: "exp-1", config: "A-plain", status: "completed", usage: { inputTokens: 10, outputTokens: 5, cachedTokens: 0 }, durationMs: 100 }
    collector.addResult(result)
    collector.addResult({ ...result, status: "failed" })
    assert.equal(collector.getResults().length, 1)
    assert.equal(collector.getResults()[0].status, "failed")
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("result collector persists and loads", async () => {
  const dir = await mkdtemp(join(tmpdir(), "bench-results-"))
  try {
    const collector = new ResultCollector(dir)
    collector.addResult({ experimentId: "exp-1", config: "A-plain", status: "completed", usage: { inputTokens: 10, outputTokens: 5, cachedTokens: 0 }, durationMs: 100 })
    await collector.save()

    const collector2 = new ResultCollector(dir)
    await collector2.load()
    assert.equal(collector2.getResults().length, 1)
    assert.equal(collector2.getResults()[0].experimentId, "exp-1")
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("result collector filters by config/project/task", async () => {
  const dir = await mkdtemp(join(tmpdir(), "bench-results-"))
  try {
    const collector = new ResultCollector(dir)
    collector.addResult({ experimentId: "e1", config: "A-plain", project: "nextjs-react", task: "t1", status: "completed", usage: { inputTokens: 10, outputTokens: 5, cachedTokens: 0 }, durationMs: 100 })
    collector.addResult({ experimentId: "e2", config: "B-structured", project: "nodejs-backend", task: "t2", status: "completed", usage: { inputTokens: 20, outputTokens: 10, cachedTokens: 0 }, durationMs: 200 })
    assert.equal(collector.getResultsByConfig("A-plain").length, 1)
    assert.equal(collector.getResultsByProject("nodejs-backend").length, 1)
    assert.equal(collector.getResultsByTask("t2").length, 1)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("result collector summary is correct", async () => {
  const dir = await mkdtemp(join(tmpdir(), "bench-results-"))
  try {
    const collector = new ResultCollector(dir)
    collector.addResult({ experimentId: "e1", config: "A-plain", status: "completed", usage: { inputTokens: 10, outputTokens: 5, cachedTokens: 0 }, durationMs: 100 })
    collector.addResult({ experimentId: "e2", config: "A-plain", status: "failed", usage: { inputTokens: 0, outputTokens: 0, cachedTokens: 0 }, durationMs: 50 })
    const summary = collector.getSummary()
    assert.equal(summary.total, 2)
    assert.equal(summary.completed, 1)
    assert.equal(summary.failed, 1)
    assert.equal(summary.byConfig["A-plain"].total, 2)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

// ---------------------------------------------------------------------------
// Report generator
// ---------------------------------------------------------------------------

test("report generator produces readable report", async () => {
  const dir = await mkdtemp(join(tmpdir(), "bench-results-"))
  try {
    const collector = new ResultCollector(dir)
    collector.addResult({ experimentId: "e1", config: "A-plain", project: "nextjs-react", task: "t1", status: "completed", usage: { inputTokens: 10, outputTokens: 5, cachedTokens: 0 }, durationMs: 100 })
    const report = generateReport(collector)
    assert.ok(report.includes("Benchmark Report"))
    assert.ok(report.includes("A-plain"))
    assert.ok(report.includes("nextjs-react"))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("report generator handles empty results", async () => {
  const dir = await mkdtemp(join(tmpdir(), "bench-results-"))
  try {
    const collector = new ResultCollector(dir)
    const report = generateReport(collector)
    assert.ok(report.includes("Benchmark Report"))
    assert.ok(report.includes("Total experiments: 0"))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})