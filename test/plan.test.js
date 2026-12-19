import assert from "node:assert/strict"
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"
import { run } from "../src/cli.js"
import { lintText } from "../src/lib/lint.js"
import { capText, planHookText } from "../src/lib/plan.js"
import { rankEntries } from "../src/lib/search.js"

async function project() {
  return mkdtemp(join(tmpdir(), "connore-plan-"))
}

async function exec(cwd, args) {
  let out = ""
  let err = ""
  const code = await run(args, {
    cwd,
    stdout: { write(chunk) { out += chunk } },
    stderr: { write(chunk) { err += chunk } },
  })
  return { code, out, err }
}

test("search ranks a title match above a body mention", async () => {
  const ranked = rankEntries(
    [
      { path: "notes.md", title: "Notes", description: "mentions billing once", headings: "", body: "billing", tags: "" },
      { path: "billing.md", title: "Billing", description: "prices", headings: "Billing", body: "checkout", tags: "billing" },
    ],
    "billing",
  )
  assert.equal(ranked[0].path, "billing.md")
  assert.ok(ranked[0].score > ranked[1].score)
})

test("plan init, task ticking, hook output, and the token cap", async () => {
  const dir = await project()
  try {
    assert.equal((await exec(dir, ["init", "--pack", "frontend"])).code, 0)
    const index = await readFile(join(dir, ".ctx", "INDEX.md"), "utf8")
    assert.match(index.split("\n").find((line) => line.startsWith("| `")), /START\.md/)

    const found = await exec(dir, ["search", "design", "tokens"])
    assert.equal(found.code, 0)
    assert.match(found.out.split("\n")[0], /tokens\.md/)

    const created = await exec(dir, ["plan", "init", "saas-app"])
    assert.equal(created.code, 0)
    const plan = join(dir, ".ctx", "mine", "plan.md")
    assert.match(await readFile(plan, "utf8"), /- \[ \] Confirm who pays and which plans exist/)
    const ticked = await exec(dir, ["plan", "done", "Confirm who pays"])
    assert.equal(ticked.code, 0)
    assert.match(await readFile(plan, "utf8"), /- \[x\] Confirm who pays and which plans exist/)

    const skipped = await exec(dir, ["plan", "done", "Create the repo"])
    assert.match(skipped.out, /Failed gate: Phase 0:/)
    const hook = await exec(dir, ["hook"])
    assert.match(hook.out, /Read \.ctx\/START\.md before new work/)
    assert.match(hook.out, /Current phase:/)
    assert.match(hook.out, /Failed gate:/)

    const capped = planHookText(await readFile(plan, "utf8"), 8)
    assert.ok(capped.length <= 32)
    assert.equal(capText("one two three four", 1), "")
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("a reviewed blueprint must contain every section and a verified date", () => {
  const front = `---
title: Sample
type: blueprint
tags: [blueprint]
stack: nextjs
status: reviewed
verified: 2026-11-22
description: Sample blueprint.
---

# Sample
`
  const missing = lintText("sample.md", front)
  assert.ok(missing.some((problem) => problem.includes("Summary")))
  const sections = ["Summary", "Capabilities", "Reference architecture", "Data model starter", "Integrations", "Phases", "Gate", "Pitfalls", "Confirm with user", "Entries to load"]
  const full = `${front}\n${sections.map((heading) => `## ${heading}\nOne concrete line.\n`).join("\n")}`
  assert.deepEqual(lintText("sample.md", full), [])
})

test("pack lint stays clean", async () => {
  const dir = await project()
  try {
    const result = await exec(dir, ["lint"])
    assert.equal(result.code, 0, result.out)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
