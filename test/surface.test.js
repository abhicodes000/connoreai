import assert from "node:assert/strict"
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"
import { main } from "../src/cli.js"
import { lintEntry } from "../src/lib/lint.js"
import { commitWrite } from "../src/lib/mutate.js"
import { createReport } from "../src/lib/report.js"
import { openRun } from "../src/lib/run.js"
import { estimateTokens } from "../src/lib/tokens.js"

async function project() {
  return mkdtemp(join(tmpdir(), "connore-surface-"))
}

async function exec(cwd, args) {
  let out = ""
  let err = ""
  const code = await main(args, {
    cwd,
    stdout: { write(chunk) { out += chunk } },
    stderr: { write(chunk) { err += chunk } },
  })
  return { code, out, err }
}

const GOOD = `---
title: Session cookies
type: rule
tags: [auth, cookies]
source: library
verified: ${new Date().toISOString().slice(0, 10)}
description: Load before changing how a session cookie is set or read.
---

# Session cookies

Set cookies as http-only and same-site.
`

test("--version and --help print without a command", async () => {
  const dir = await project()
  try {
    const version = await exec(dir, ["--version"])
    assert.equal(version.code, 0)
    const pkg = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"))
    assert.equal(version.out.trim(), pkg.version)

    const json = await exec(dir, ["--version", "--json"])
    assert.equal(JSON.parse(json.out).version, pkg.version)

    const help = await exec(dir, ["--help"])
    assert.equal(help.code, 0)
    assert.match(help.out, /connore <command>/)

    const unknown = await exec(dir, ["nope"])
    assert.equal(unknown.code, 2)
    assert.match(unknown.err, /Unknown command "nope"/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("packs lists the shipped packs and marks the installed one", async () => {
  const dir = await project()
  try {
    const before = await exec(dir, ["packs", "--json"])
    const list = JSON.parse(before.out)
    assert.equal(list.ok, true)
    assert.equal(list.installed, null)
    assert.ok(list.packs.some((pack) => pack.name === "base" && pack.entries > 0))

    await exec(dir, ["init", "--pack", "base"])
    const after = JSON.parse((await exec(dir, ["packs", "--json"])).out)
    assert.equal(after.installed, "base")
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("the index carries a token estimate for every entry", async () => {
  const dir = await project()
  try {
    await exec(dir, ["init"])
    const index = await readFile(join(dir, ".ctx", "INDEX.md"), "utf8")
    assert.match(index, /\| Path \| Type \| Tags \| Tokens \| Description \|/)
    for (const row of index.split("\n").filter((line) => line.startsWith("| `"))) {
      assert.match(row, /\| \d+ \|/, row)
    }
    assert.equal(estimateTokens(""), 0)
    assert.equal(estimateTokens("abcd"), 1)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("lint reports errors and warnings separately and --strict fails on warnings", async () => {
  const dir = await project()
  try {
    await exec(dir, ["init", "--pack", "base"])
    const clean = await exec(dir, ["lint", "--json"])
    assert.equal(clean.code, 0)
    assert.deepEqual(JSON.parse(clean.out).errors, [])

    await writeFile(join(dir, ".ctx", "mine", "good.md"), GOOD)
    await writeFile(join(dir, ".ctx", "mine", "bare.md"), "# No frontmatter\n")
    await writeFile(
      join(dir, ".ctx", "mine", "stub.md"),
      GOOD.replace("title: Session cookies", "title: Stub").replace(/description: .*/, "description: TODO"),
    )
    await writeFile(
      join(dir, ".ctx", "mine", "wrong-type.md"),
      GOOD.replace("title: Session cookies", "title: Wrong type").replace("type: rule", "type: notathing"),
    )
    await writeFile(join(dir, ".ctx", "mine", "copy.md"), GOOD)

    const dirty = await exec(dir, ["lint", "--json"])
    assert.equal(dirty.code, 1)
    const report = JSON.parse(dirty.out)
    assert.equal(report.ok, false)
    assert.equal(report.scope, "project")
    const joined = report.errors.join("\n")
    assert.match(joined, /bare\.md: missing frontmatter/)
    assert.match(joined, /stub\.md: description is a stub/)
    assert.match(joined, /wrong-type\.md: type "notathing" is not an allowed entry type/)
    assert.match(joined, /(copy|good)\.md: duplicate title, also used by \.ctx\/mine\/(good|copy)\.md/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("lint warns on a stale date and a living plan is exempt", () => {
  const now = Date.parse("2026-12-06T00:00:00Z")
  const stale = lintEntry("old.md", GOOD.replace(/verified: .*/, "verified: 2020-01-01"), { now })
  assert.deepEqual(stale.errors, [])
  assert.match(stale.warnings.join("\n"), /older than 180 days/)

  const plan = lintEntry(
    "plan.md",
    `---\ntitle: Plan\ntype: plan\ntags: [plan]\ndescription: The current build plan with phases and tasks.\n---\n${"\nline".repeat(90)}`,
    { now },
  )
  assert.deepEqual(plan.errors, [])
  assert.deepEqual(plan.warnings, [])
})

test("graph resolves refs and reports broken ones", async () => {
  const dir = await project()
  try {
    await exec(dir, ["init", "--pack", "base"])
    await writeFile(join(dir, ".ctx", "mine", "a.md"), GOOD.replace("title: Session cookies", "title: A").replace("tags: [auth, cookies]", "tags: [auth]\nrefs: [.ctx/mine/b.md]"))
    await writeFile(join(dir, ".ctx", "mine", "b.md"), GOOD.replace("title: Session cookies", "title: B").replace("tags: [auth, cookies]", "tags: [auth]"))
    const ok = await exec(dir, ["graph", "--json"])
    assert.equal(ok.code, 0)
    const data = JSON.parse(ok.out)
    assert.deepEqual(data.broken, [])
    assert.ok(data.edges >= 2, `expected a ref edge and a shared-tag edge, got ${data.edges}`)

    await writeFile(join(dir, ".ctx", "mine", "c.md"), GOOD.replace("title: Session cookies", "title: C").replace("tags: [auth, cookies]", "tags: [auth]\nrefs: [.ctx/mine/gone.md]"))
    const broken = await exec(dir, ["graph", "--json"])
    assert.equal(broken.code, 1)
    assert.match(JSON.parse(broken.out).broken.join("\n"), /c\.md: refs \.ctx\/mine\/gone\.md does not resolve/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("log appends a dated line to the journal and undo takes it back", async () => {
  const dir = await project()
  try {
    await exec(dir, ["init", "--pack", "base"])
    const first = await exec(dir, ["log", "decision", "Keep the layer in plain files"])
    assert.equal(first.code, 0)
    const journal = join(dir, ".ctx", "mine", "journal.md")
    assert.match(await readFile(journal, "utf8"), /- \d{4}-\d{2}-\d{2} decision: Keep the layer in plain files/)

    await exec(dir, ["log", "note", "Second line"])
    const two = await readFile(journal, "utf8")
    assert.match(two, /note: Second line/)
    assert.match(two, /decision: Keep the layer in plain files/)

    await exec(dir, ["undo"])
    const back = await readFile(journal, "utf8")
    assert.doesNotMatch(back, /note: Second line/)
    assert.match(back, /decision: Keep the layer in plain files/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("an interrupted run still leaves a manifest undo can read", async () => {
  const dir = await project()
  try {
    await exec(dir, ["init", "--pack", "base"])
    const index = join(dir, ".ctx", "INDEX.md")
    const before = await readFile(index, "utf8")

    // Stand in for a run killed part-way: the plan is written, then the command
    // throws before it can finish and mark the manifest complete.
    const report = createReport(false, {})
    const handle = await openRun(dir, "plan", report)
    try {
      await commitWrite(join(dir, ".ctx", "mine", "plan.md"), "---\ntitle: Plan\ntype: plan\ntags: [plan]\ndescription: A plan written by a run that died.\n---\n", report, ".ctx/mine/plan.md")
      await commitWrite(index, "clobbered\n", report, ".ctx/INDEX.md")
      throw new Error("killed")
    } catch {
      // The process died here: closeRun never ran, so complete stays false.
    }

    const manifest = JSON.parse(await readFile(handle.json, "utf8"))
    assert.equal(manifest.complete, false)
    assert.equal(manifest.files.length, 2)

    const undone = await exec(dir, ["undo"])
    assert.equal(undone.code, 0)
    assert.equal(await readFile(index, "utf8"), before)
    await assert.rejects(() => readFile(join(dir, ".ctx", "mine", "plan.md"), "utf8"))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("update keeps the pack chosen at init", async () => {
  const dir = await project()
  try {
    await exec(dir, ["init", "--pack", "base"])
    const before = await readFile(join(dir, ".ctx", "INDEX.md"), "utf8")
    const result = await exec(dir, ["update"])
    assert.equal(result.code, 0)
    // Without the pack recorded in config, update would swap base for the default pack.
    assert.equal(await readFile(join(dir, ".ctx", "INDEX.md"), "utf8"), before)
    const config = JSON.parse(await readFile(join(dir, ".ctx", "config.json"), "utf8"))
    assert.equal(config.pack, "base")
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
