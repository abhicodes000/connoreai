import assert from "node:assert/strict"
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"
import { execFileSync } from "node:child_process"
import { run } from "../src/cli.js"
import {
  detectChanges,
  validateSequences,
  validateShelves,
  validateCatalogs,
  validateGraph,
  validateMetadata,
  validateAll,
  formatHealthReport,
  generateHandoffPackage,
  generateFreshAgentPackage,
  CHANGE_STATUS,
} from "../src/lib/lifecycle.js"

async function project() {
  return mkdtemp(join(tmpdir(), "connore-lifecycle-"))
}

async function exec(cwd, args, extra = {}) {
  let out = ""
  let err = ""
  const code = await run(args, {
    cwd,
    ...extra,
    stdout: { write(chunk) { out += chunk } },
    stderr: { write(chunk) { err += chunk } },
  })
  return { code, out, err }
}

async function initProject(dir) {
  await exec(dir, ["init"])
}

// ---------------------------------------------------------------------------
// Git-based change detection
// ---------------------------------------------------------------------------

test("detectChanges returns empty arrays in non-git project", async () => {
  const dir = await project()
  try {
    await initProject(dir)
    const result = await detectChanges(dir)
    assert.deepEqual(result.changed, [])
    assert.deepEqual(result.added, [])
    assert.deepEqual(result.removed, [])
    assert.ok(Array.isArray(result.signals))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("detectChanges detects changed files in git repo", async () => {
  const dir = await project()
  try {
    await initProject(dir)
    // Initialize git repo
    execFileSync("git", ["init"], { cwd: dir, stdio: "ignore" })
    execFileSync("git", ["config", "user.email", "test@test.com"], { cwd: dir, stdio: "ignore" })
    execFileSync("git", ["config", "user.name", "Test"], { cwd: dir, stdio: "ignore" })
    execFileSync("git", ["add", "."], { cwd: dir, stdio: "ignore" })
    execFileSync("git", ["commit", "-m", "initial"], { cwd: dir, stdio: "ignore" })

    // Modify a file
    await writeFile(join(dir, ".ctx", "mine", "test.md"), "---\ntitle: Test\ntype: doc\ndescription: Test entry.\n---\n\n# Test\n")
    // Actually modify an existing file
    const processFile = join(dir, ".ctx", "PROCESS.md")
    const content = await readFile(processFile, "utf8")
    await writeFile(processFile, content + "\n")

    const result = await detectChanges(dir)
    assert.ok(result.changed.length > 0, "Should detect at least one changed file")
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

// ---------------------------------------------------------------------------
// Sequence validation
// ---------------------------------------------------------------------------

test("validateSequences reports missing title", async () => {
  const dir = await project()
  try {
    await initProject(dir)
    const report = { dryRun: false, events: [], add() {}, async record() {} }
    const { createSequence, addStage } = await import("../src/lib/sequences.js")
    await createSequence(dir, "test-seq", "desc", report)
    await addStage(dir, "test-seq", 1, "Stage One", "instructions", report)
    // Corrupt the stage file by removing title
    await writeFile(join(dir, ".ctx", "sequences", "test-seq", "01-stage-one.md"), "---\ntype: sequence-stage\nstage: 1\nstatus: pending\n---\n\n# Stage\n")
    const issues = await validateSequences(dir)
    assert.ok(issues.some((i) => i.message.includes("missing title")), "Should report missing title")
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("validateSequences reports broken dependencies", async () => {
  const dir = await project()
  try {
    await initProject(dir)
    const report = { dryRun: false, events: [], add() {}, async record() {} }
    const { createSequence, addStage } = await import("../src/lib/sequences.js")
    await createSequence(dir, "test-seq", "desc", report)
    await addStage(dir, "test-seq", 1, "Stage One", "instructions", report)
    // Add depends_on to non-existent stage
    await writeFile(join(dir, ".ctx", "sequences", "test-seq", "01-stage-one.md"), "---\ntitle: Stage One\ntype: sequence-stage\nsequence: test-seq\nstage: 1\nstatus: pending\ninputs: []\noutputs: []\ndepends_on: [99]\n---\n\n# Stage One\n")
    const issues = await validateSequences(dir)
    assert.ok(issues.some((i) => i.message.includes("depends on missing stage")), "Should report broken dependency")
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("validateSequences reports empty sequence", async () => {
  const dir = await project()
  try {
    await initProject(dir)
    const report = { dryRun: false, events: [], add() {}, async record() {} }
    const { createSequence } = await import("../src/lib/sequences.js")
    await createSequence(dir, "empty-seq", "desc", report)
    const issues = await validateSequences(dir)
    assert.ok(issues.some((i) => i.message.includes("no stages")), "Should report empty sequence")
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

// ---------------------------------------------------------------------------
// Shelf validation
// ---------------------------------------------------------------------------

test("validateShelves reports missing title", async () => {
  const dir = await project()
  try {
    await initProject(dir)
    const report = { dryRun: false, events: [], add() {}, async record() {} }
    const { createShelf, addRecord } = await import("../src/lib/shelves.js")
    await createShelf(dir, "test-shelf", "adr", report)
    await addRecord(dir, "test-shelf", "rec1", { title: "Record 1", status: "draft" }, report)
    // Corrupt record by removing title
    await writeFile(join(dir, ".ctx", "shelves", "test-shelf", "rec1.md"), "---\ntype: shelf-record\nshelf: test-shelf\nid: rec1\nstatus: draft\n---\n\n# Record\n")
    const issues = await validateShelves(dir)
    assert.ok(issues.some((i) => i.message.includes("missing title")), "Should report missing title")
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("validateShelves reports missing status", async () => {
  const dir = await project()
  try {
    await initProject(dir)
    const report = { dryRun: false, events: [], add() {}, async record() {} }
    const { createShelf, addRecord } = await import("../src/lib/shelves.js")
    await createShelf(dir, "test-shelf", "adr", report)
    await addRecord(dir, "test-shelf", "rec1", { title: "Record 1" }, report)
    // Remove status from record
    const content = await readFile(join(dir, ".ctx", "shelves", "test-shelf", "rec1.md"), "utf8")
    await writeFile(join(dir, ".ctx", "shelves", "test-shelf", "rec1.md"), content.replace("status: draft", "status: "))
    const issues = await validateShelves(dir)
    assert.ok(issues.some((i) => i.message.includes("missing status")), "Should report missing status")
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

// ---------------------------------------------------------------------------
// Catalog validation
// ---------------------------------------------------------------------------

test("validateCatalogs reports missing file references", async () => {
  const dir = await project()
  try {
    await initProject(dir)
    const report = { dryRun: false, events: [], add() {}, async record() {} }
    const { createCatalog, addCatalogEntry } = await import("../src/lib/catalogs.js")
    await createCatalog(dir, "test-cat", "desc", report)
    await addCatalogEntry(dir, "test-cat", "entry1", {
      path: ".ctx/mine/nonexistent.md",
      when: "always",
      relationship: "related_to",
      description: "test",
    }, report)
    const issues = await validateCatalogs(dir)
    assert.ok(issues.some((i) => i.message.includes("nonexistent.md")), "Should report missing file reference")
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

// ---------------------------------------------------------------------------
// Graph validation
// ---------------------------------------------------------------------------

test("validateGraph reports broken relationships", async () => {
  const dir = await project()
  try {
    await initProject(dir)
    await writeFile(join(dir, ".ctx", "mine", "broken.md"), "---\ntitle: Broken\ntype: doc\ndepends_on: [.ctx/mine/nonexistent.md]\ndescription: Broken entry.\n---\n\n# Broken\n")
    const issues = await validateGraph(dir)
    assert.ok(issues.some((i) => i.message.includes("nonexistent.md")), "Should report broken relationship")
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

// ---------------------------------------------------------------------------
// Metadata validation
// ---------------------------------------------------------------------------

test("validateMetadata reports missing frontmatter", async () => {
  const dir = await project()
  try {
    await initProject(dir)
    await writeFile(join(dir, ".ctx", "mine", "no-frontmatter.md"), "# Just a heading\n\nNo frontmatter here.\n")
    const issues = await validateMetadata(dir)
    assert.ok(issues.some((i) => i.message.includes("Missing frontmatter")), "Should report missing frontmatter")
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("validateMetadata reports missing title", async () => {
  const dir = await project()
  try {
    await initProject(dir)
    await writeFile(join(dir, ".ctx", "mine", "no-title.md"), "---\ntype: doc\ndescription: No title.\n---\n\n# Content\n")
    const issues = await validateMetadata(dir)
    assert.ok(issues.some((i) => i.message.includes("Missing title")), "Should report missing title")
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

// ---------------------------------------------------------------------------
// validateAll aggregation
// ---------------------------------------------------------------------------

test("validateAll aggregates all issue types", async () => {
  const dir = await project()
  try {
    await initProject(dir)
    const result = await validateAll(dir)
    assert.ok(Array.isArray(result.issues))
    assert.ok(Array.isArray(result.errors))
    assert.ok(Array.isArray(result.warnings))
    assert.ok(Array.isArray(result.infos))
    assert.equal(result.total, result.issues.length)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

// ---------------------------------------------------------------------------
// formatHealthReport
// ---------------------------------------------------------------------------

test("formatHealthReport produces readable output", () => {
  const result = { issues: [{ file: "test.md", severity: "error", message: "Broken" }], errors: [{ file: "test.md", severity: "error", message: "Broken" }], warnings: [], infos: [], total: 1 }
  const output = formatHealthReport(result, false)
  assert.ok(output.includes("ERROR"))
  assert.ok(output.includes("Broken"))
})

test("formatHealthReport produces JSON output", () => {
  const result = { issues: [], errors: [], warnings: [], infos: [], total: 0 }
  const output = formatHealthReport(result, true)
  const parsed = JSON.parse(output)
  assert.equal(parsed.ok, true)
  assert.equal(parsed.total, 0)
})

// ---------------------------------------------------------------------------
// Handoff package completeness
// ---------------------------------------------------------------------------

test("generateHandoffPackage includes all sections", async () => {
  const dir = await project()
  try {
    await initProject(dir)
    const report = { dryRun: false, events: [], add() {}, async record() {} }
    const { createSequence, addStage } = await import("../src/lib/sequences.js")
    const { createShelf } = await import("../src/lib/shelves.js")
    const { createCatalog } = await import("../src/lib/catalogs.js")
    await createSequence(dir, "test-seq", "desc", report)
    await addStage(dir, "test-seq", 1, "Stage One", "instructions", report)
    await createShelf(dir, "test-shelf", "adr", report)
    await createCatalog(dir, "test-cat", "desc", report)
    const pkg = await generateHandoffPackage(dir, "test note")
    assert.ok(Array.isArray(pkg.sequences))
    assert.ok(pkg.sequences.length >= 1)
    assert.ok(Array.isArray(pkg.shelves))
    assert.ok(pkg.shelves.length >= 1)
    assert.ok(Array.isArray(pkg.catalogs))
    assert.ok(pkg.catalogs.length >= 1)
    assert.ok(Array.isArray(pkg.changedFiles))
    assert.ok(pkg.graphSummary !== null)
    assert.ok(pkg.generatedAt)
    assert.equal(pkg.note, "test note")
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

// ---------------------------------------------------------------------------
// Fresh-agent package generation
// ---------------------------------------------------------------------------

test("generateFreshAgentPackage includes evaluation instructions", async () => {
  const dir = await project()
  try {
    await initProject(dir)
    const pkg = await generateFreshAgentPackage(dir, "Fix the login bug")
    assert.equal(pkg.taskDescription, "Fix the login bug")
    assert.ok(pkg.contextHealth)
    assert.ok(typeof pkg.contextHealth.errors === "number")
    assert.ok(typeof pkg.contextHealth.warnings === "number")
    assert.ok(Array.isArray(pkg.evaluationInstructions))
    assert.ok(pkg.evaluationInstructions.length >= 5)
    assert.ok(pkg.generatedAt)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

// ---------------------------------------------------------------------------
// Health command JSON output
// ---------------------------------------------------------------------------

test("health --json outputs valid JSON", async () => {
  const dir = await project()
  try {
    await initProject(dir)
    const result = await exec(dir, ["health", "--json"])
    assert.equal(result.code, 0, result.err)
    const data = JSON.parse(result.out)
    assert.ok(typeof data.ok === "boolean")
    assert.ok(Array.isArray(data.errors))
    assert.ok(Array.isArray(data.warnings))
    assert.ok(Array.isArray(data.infos))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("health changes --json outputs valid JSON", async () => {
  const dir = await project()
  try {
    await initProject(dir)
    const result = await exec(dir, ["health", "changes", "--json"])
    assert.equal(result.code, 0, result.err)
    const data = JSON.parse(result.out)
    assert.ok(Array.isArray(data.changed))
    assert.ok(Array.isArray(data.added))
    assert.ok(Array.isArray(data.removed))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("health handoff-package --json outputs valid JSON", async () => {
  const dir = await project()
  try {
    await initProject(dir)
    const result = await exec(dir, ["health", "handoff-package", "--json"])
    assert.equal(result.code, 0, result.err)
    const data = JSON.parse(result.out)
    assert.ok(data.ok)
    assert.ok(data.generatedAt)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("health fresh-agent --json outputs valid JSON", async () => {
  const dir = await project()
  try {
    await initProject(dir)
    const result = await exec(dir, ["health", "fresh-agent", "--json"])
    assert.equal(result.code, 0, result.err)
    const data = JSON.parse(result.out)
    assert.ok(data.ok)
    assert.ok(data.evaluationInstructions)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

// ---------------------------------------------------------------------------
// Idempotency
// ---------------------------------------------------------------------------

test("validateAll is idempotent", async () => {
  const dir = await project()
  try {
    await initProject(dir)
    const r1 = await validateAll(dir)
    const r2 = await validateAll(dir)
    assert.equal(r1.total, r2.total)
    assert.equal(r1.errors.length, r2.errors.length)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

// ---------------------------------------------------------------------------
// User-file preservation
// ---------------------------------------------------------------------------

test("health does not modify user files", async () => {
  const dir = await project()
  try {
    await initProject(dir)
    const userFile = join(dir, ".ctx", "mine", "user-note.md")
    await writeFile(userFile, "---\ntitle: My Note\ntype: doc\ndescription: User content.\n---\n\n# My Note\n\nUser content here.\n")
    const before = await readFile(userFile, "utf8")
    await exec(dir, ["health"])
    const after = await readFile(userFile, "utf8")
    assert.equal(before, after, "User file should not be modified by health")
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
