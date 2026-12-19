import assert from "node:assert/strict"
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"
import { run } from "../src/cli.js"
import { readOptional } from "../src/lib/fs-safe.js"
import {
  listSequences, readSequence, createSequence, addStage, updateStageStatus,
} from "../src/lib/sequences.js"
import {
  listShelves, readShelf, createShelf, addRecord, updateRecordStatus,
} from "../src/lib/shelves.js"
import {
  listCatalogs, readCatalog, createCatalog, addCatalogEntry,
} from "../src/lib/catalogs.js"
import { buildGraph, RELATIONSHIP_TYPES } from "../src/lib/graph.js"

async function project() {
  return mkdtemp(join(tmpdir(), "connore-stage2-"))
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

// ---------------------------------------------------------------------------
// Sequences
// ---------------------------------------------------------------------------

test("create and list sequences", async () => {
  const dir = await project()
  try {
    await mkdir(join(dir, ".ctx"), { recursive: true })
    const report = { dryRun: false, events: [], add() {}, async record() {} }
    const r1 = await createSequence(dir, "feature-dev", "Feature development workflow", report)
    assert.equal(r1.action, "created")
    const r2 = await createSequence(dir, "bug-fix", "Bug fix workflow", report)
    assert.equal(r2.action, "created")
    const names = await listSequences(dir)
    assert.ok(names.includes("feature-dev"))
    assert.ok(names.includes("bug-fix"))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("create sequence is idempotent", async () => {
  const dir = await project()
  try {
    await mkdir(join(dir, ".ctx"), { recursive: true })
    const report = { dryRun: false, events: [], add() {}, async record() {} }
    const r1 = await createSequence(dir, "feature-dev", "desc", report)
    assert.equal(r1.action, "created")
    const r2 = await createSequence(dir, "feature-dev", "desc", report)
    assert.equal(r2.action, "skipped")
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("create stage and read sequence", async () => {
  const dir = await project()
  try {
    await mkdir(join(dir, ".ctx"), { recursive: true })
    const report = { dryRun: false, events: [], add() {}, async record() {} }
    await createSequence(dir, "feature-dev", "desc", report)
    const r = await addStage(dir, "feature-dev", 1, "Research", "Research the problem", report)
    assert.equal(r.action, "created")
    assert.equal(r.stageNumber, 1)
    const seq = await readSequence(dir, "feature-dev")
    assert.equal(seq.stages.length, 1)
    assert.equal(Number(seq.stages[0].stage), 1)
    assert.equal(seq.stages[0].title, "Research")
    assert.equal(seq.stages[0].status, "pending")
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("update stage status", async () => {
  const dir = await project()
  try {
    await mkdir(join(dir, ".ctx"), { recursive: true })
    const report = { dryRun: false, events: [], add() {}, async record() {} }
    await createSequence(dir, "feature-dev", "desc", report)
    await addStage(dir, "feature-dev", 1, "Research", "", report)
    const updated = await updateStageStatus(dir, "feature-dev", 1, "in-progress", report)
    assert.equal(updated.status, "in-progress")
    const seq = await readSequence(dir, "feature-dev")
    assert.equal(seq.stages[0].status, "in-progress")
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("sequence dry-run writes nothing", async () => {
  const dir = await project()
  try {
    await mkdir(join(dir, ".ctx"), { recursive: true })
    const report = { dryRun: true, events: [], add() {}, async record() {} }
    await createSequence(dir, "feature-dev", "desc", report)
    assert.equal(await readOptional(join(dir, ".ctx", "sequences", "feature-dev", "sequence.md")), null)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

// ---------------------------------------------------------------------------
// Shelves
// ---------------------------------------------------------------------------

test("create and list shelves", async () => {
  const dir = await project()
  try {
    await mkdir(join(dir, ".ctx"), { recursive: true })
    const report = { dryRun: false, events: [], add() {}, async record() {} }
    const r1 = await createShelf(dir, "architecture-decisions", "adr", report)
    assert.equal(r1.action, "created")
    const r2 = await createShelf(dir, "api-references", "api", report)
    assert.equal(r2.action, "created")
    const names = await listShelves(dir)
    assert.ok(names.includes("architecture-decisions"))
    assert.ok(names.includes("api-references"))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("add record to shelf", async () => {
  const dir = await project()
  try {
    await mkdir(join(dir, ".ctx"), { recursive: true })
    const report = { dryRun: false, events: [], add() {}, async record() {} }
    await createShelf(dir, "architecture-decisions", "adr", report)
    const r = await addRecord(dir, "architecture-decisions", "use-sqlite", {
      title: "Use SQLite for local storage",
      description: "Store local data in SQLite",
      status: "accepted",
    }, report)
    assert.equal(r.action, "created")
    const shelf = await readShelf(dir, "architecture-decisions")
    assert.equal(shelf.records.length, 1)
    assert.equal(shelf.records[0].id, "use-sqlite")
    assert.equal(shelf.records[0].title, "Use SQLite for local storage")
    assert.equal(shelf.records[0].status, "accepted")
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("update record status", async () => {
  const dir = await project()
  try {
    await mkdir(join(dir, ".ctx"), { recursive: true })
    const report = { dryRun: false, events: [], add() {}, async record() {} }
    await createShelf(dir, "architecture-decisions", "adr", report)
    await addRecord(dir, "architecture-decisions", "use-sqlite", {
      title: "Use SQLite", status: "draft",
    }, report)
    const updated = await updateRecordStatus(dir, "architecture-decisions", "use-sqlite", "accepted", report)
    assert.equal(updated.status, "accepted")
    const shelf = await readShelf(dir, "architecture-decisions")
    assert.equal(shelf.records[0].status, "accepted")
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

// ---------------------------------------------------------------------------
// Catalogs
// ---------------------------------------------------------------------------

test("create and list catalogs", async () => {
  const dir = await project()
  try {
    await mkdir(join(dir, ".ctx"), { recursive: true })
    const report = { dryRun: false, events: [], add() {}, async record() {} }
    const r = await createCatalog(dir, "frontend", "Frontend context routing", report)
    assert.equal(r.action, "created")
    const names = await listCatalogs(dir)
    assert.ok(names.includes("frontend"))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("add catalog entry", async () => {
  const dir = await project()
  try {
    await mkdir(join(dir, ".ctx"), { recursive: true })
    const report = { dryRun: false, events: [], add() {}, async record() {} }
    await createCatalog(dir, "frontend", "desc", report)
    const r = await addCatalogEntry(dir, "frontend", "button-component", {
      path: ".ctx/library/components/ui-primitives/button.md",
      when: "Working on buttons",
      relationship: "produces",
      description: "Button component spec",
    }, report)
    assert.equal(r.action, "changed")
    const cat = await readCatalog(dir, "frontend")
    assert.ok(cat.body.includes("button-component"))
    assert.ok(cat.body.includes("button.md"))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

// ---------------------------------------------------------------------------
// Typed graph relationships
// ---------------------------------------------------------------------------

test("RELATIONSHIP_TYPES contains expected types", () => {
  assert.ok(RELATIONSHIP_TYPES.has("depends_on"))
  assert.ok(RELATIONSHIP_TYPES.has("implements"))
  assert.ok(RELATIONSHIP_TYPES.has("references"))
  assert.ok(RELATIONSHIP_TYPES.has("belongs_to"))
  assert.ok(RELATIONSHIP_TYPES.has("derived_from"))
  assert.ok(RELATIONSHIP_TYPES.has("supersedes"))
  assert.ok(RELATIONSHIP_TYPES.has("related_to"))
  assert.ok(RELATIONSHIP_TYPES.has("produces"))
  assert.ok(RELATIONSHIP_TYPES.has("consumes"))
})

test("graph resolves typed relationships from frontmatter", async () => {
  const dir = await project()
  try {
    await mkdir(join(dir, ".ctx", "mine"), { recursive: true })
    await writeFile(join(dir, ".ctx", "mine", "spec.md"), `---
title: Feature Spec
type: spec
tags: [spec]
status: reviewed
description: The feature specification.
---

# Feature Spec

This is the spec.
`)
    await writeFile(join(dir, ".ctx", "mine", "implementation.md"), `---
title: Implementation
type: doc
tags: [doc]
status: reviewed
implements: [.ctx/mine/spec.md]
depends_on: [.ctx/mine/spec.md]
description: Implements the feature spec.
---

# Implementation

Implements the spec.
`)
    const built = await buildGraph(dir)
    const implEdge = built.edges.find(
      (e) => e.from.includes("implementation.md") && e.kind === "implements"
    )
    assert.ok(implEdge, "Should have implements edge")
    assert.equal(implEdge.to, ".ctx/mine/spec.md")
    const depEdge = built.edges.find(
      (e) => e.from.includes("implementation.md") && e.kind === "depends_on"
    )
    assert.ok(depEdge, "Should have depends_on edge")
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("graph backward compatibility - untyped edges still work", async () => {
  const dir = await project()
  try {
    await mkdir(join(dir, ".ctx", "mine"), { recursive: true })
    await writeFile(join(dir, ".ctx", "mine", "a.md"), `---
title: A
type: doc
tags: [shared]
refs: [.ctx/mine/b.md]
description: Entry A.
---

# A

See [entry B](b.md).
`)
    await writeFile(join(dir, ".ctx", "mine", "b.md"), `---
title: B
type: doc
tags: [shared]
description: Entry B.
---

# B

Entry B.
`)
    const built = await buildGraph(dir)
    const refEdge = built.edges.find((e) => e.kind === "ref")
    assert.ok(refEdge, "Should have ref edge")
    const linkEdge = built.edges.find((e) => e.kind === "link")
    assert.ok(linkEdge, "Should have link edge")
    const tagEdge = built.edges.find((e) => e.kind.startsWith("tag:"))
    assert.ok(tagEdge, "Should have tag edge")
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("graph reports broken typed relationships", async () => {
  const dir = await project()
  try {
    await mkdir(join(dir, ".ctx", "mine"), { recursive: true })
    await writeFile(join(dir, ".ctx", "mine", "broken.md"), `---
title: Broken
type: doc
depends_on: [.ctx/mine/nonexistent.md]
description: Has broken reference.
---

# Broken

Broken entry.
`)
    const built = await buildGraph(dir)
    assert.ok(built.broken.some((b) => b.includes("nonexistent.md")), "Should report broken typed relationship")
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

// ---------------------------------------------------------------------------
// CLI: sequence command
// ---------------------------------------------------------------------------

test("connore sequence create via CLI", async () => {
  const dir = await project()
  try {
    await exec(dir, ["init"])
    const result = await exec(dir, ["sequence", "create", "feature-dev", "--description", "Feature dev flow"])
    assert.equal(result.code, 0, result.err)
    assert.match(result.out, /created/)
    const names = await exec(dir, ["sequence", "list"])
    assert.match(names.out, /feature-dev/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("connore sequence show via CLI", async () => {
  const dir = await project()
  try {
    await exec(dir, ["init"])
    await exec(dir, ["sequence", "create", "feature-dev", "--description", "Feature dev flow"])
    await exec(dir, ["sequence", "add-stage", "feature-dev", "1", "Research", "--instructions", "Look at the codebase"])
    const result = await exec(dir, ["sequence", "show", "feature-dev"])
    assert.equal(result.code, 0, result.err)
    assert.match(result.out, /Research/)
    assert.match(result.out, /Look at the codebase/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("connore sequence status via CLI", async () => {
  const dir = await project()
  try {
    await exec(dir, ["init"])
    await exec(dir, ["sequence", "create", "feature-dev"])
    await exec(dir, ["sequence", "add-stage", "feature-dev", "1", "Research"])
    const result = await exec(dir, ["sequence", "status", "feature-dev", "1", "done"])
    assert.equal(result.code, 0, result.err)
    assert.match(result.out, /changed/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("connore sequence list --json", async () => {
  const dir = await project()
  try {
    await exec(dir, ["init"])
    await exec(dir, ["sequence", "create", "feature-dev"])
    const result = await exec(dir, ["sequence", "list", "--json"])
    assert.equal(result.code, 0, result.err)
    const data = JSON.parse(result.out)
    assert.ok(data.ok)
    assert.ok(data.sequences.includes("feature-dev"))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

// ---------------------------------------------------------------------------
// CLI: shelf command
// ---------------------------------------------------------------------------

test("connore shelf create via CLI", async () => {
  const dir = await project()
  try {
    await exec(dir, ["init"])
    const result = await exec(dir, ["shelf", "create", "architecture-decisions", "--schema", "adr"])
    assert.equal(result.code, 0, result.err)
    assert.match(result.out, /created/)
    const names = await exec(dir, ["shelf", "list"])
    assert.match(names.out, /architecture-decisions/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("connore shelf add-record via CLI", async () => {
  const dir = await project()
  try {
    await exec(dir, ["init"])
    await exec(dir, ["shelf", "create", "architecture-decisions", "--schema", "adr"])
    const result = await exec(dir, ["shelf", "add-record", "architecture-decisions", "use-sqlite", "Use SQLite", "--description", "Store data locally", "--status", "accepted"])
    assert.equal(result.code, 0, result.err)
    assert.match(result.out, /created/)
    const show = await exec(dir, ["shelf", "show", "architecture-decisions"])
    assert.match(show.out, /Use SQLite/)
    assert.match(show.out, /accepted/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("connore shelf list --json", async () => {
  const dir = await project()
  try {
    await exec(dir, ["init"])
    await exec(dir, ["shelf", "create", "architecture-decisions"])
    const result = await exec(dir, ["shelf", "list", "--json"])
    assert.equal(result.code, 0, result.err)
    const data = JSON.parse(result.out)
    assert.ok(data.ok)
    assert.ok(data.shelves.includes("architecture-decisions"))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

// ---------------------------------------------------------------------------
// CLI: catalog command
// ---------------------------------------------------------------------------

test("connore catalog create via CLI", async () => {
  const dir = await project()
  try {
    await exec(dir, ["init"])
    const result = await exec(dir, ["catalog", "create", "frontend", "--description", "Frontend routing"])
    assert.equal(result.code, 0, result.err)
    assert.match(result.out, /created/)
    const names = await exec(dir, ["catalog", "list"])
    assert.match(names.out, /frontend/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("connore catalog add via CLI", async () => {
  const dir = await project()
  try {
    await exec(dir, ["init"])
    await exec(dir, ["catalog", "create", "frontend", "--description", "desc"])
    const result = await exec(dir, ["catalog", "add", "frontend", "button-component", ".ctx/library/components/button.md", "--when", "Working on buttons", "--relationship", "produces", "--description", "Button spec"])
    assert.equal(result.code, 0, result.err)
    assert.match(result.out, /changed/)
    const show = await exec(dir, ["catalog", "show", "frontend"])
    assert.match(show.out, /button-component/)
    assert.match(show.out, /button\.md/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

// ---------------------------------------------------------------------------
// CLI: graph --typed
// ---------------------------------------------------------------------------

test("connore graph --typed via CLI", async () => {
  const dir = await project()
  try {
    await exec(dir, ["init"])
    await writeFile(join(dir, ".ctx", "mine", "spec.md"), `---
title: Spec
type: spec
tags: [spec]
description: A spec.
---

# Spec

Spec content.
`)
    await writeFile(join(dir, ".ctx", "mine", "impl.md"), `---
title: Impl
type: doc
implements: [.ctx/mine/spec.md]
description: Implements spec.
---

# Impl

Impl content.
`)
    const result = await exec(dir, ["graph", "--typed", "--json"])
    assert.equal(result.code, 0, result.err)
    const data = JSON.parse(result.out)
    assert.ok(data.typed_edges >= 1, `Expected at least 1 typed edge, got ${data.typed_edges}`)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

// ---------------------------------------------------------------------------
// Existing graph compatibility
// ---------------------------------------------------------------------------

test("existing graph command still works without --typed", async () => {
  const dir = await project()
  try {
    await exec(dir, ["init"])
    const result = await exec(dir, ["graph"])
    assert.equal(result.code, 0, result.err)
    assert.match(result.out, /entries/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
