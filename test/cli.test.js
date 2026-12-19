import assert from "node:assert/strict"
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"
import { run } from "../src/cli.js"
import { packRoot } from "../src/lib/paths.js"

const POINTER = "Before building UI or backend features, read .ctx/INDEX.md and load only the entries relevant to the task. Prefer text specs over opening images."

async function project() {
  return mkdtemp(join(tmpdir(), "ctxkit-"))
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

async function missing(file) {
  try {
    await stat(file)
    return false
  } catch (error) {
    if (error.code === "ENOENT") return true
    throw error
  }
}

test("init is idempotent in an empty folder and in a folder with CLAUDE.md", async () => {
  const dir = await project()
  try {
    const first = await exec(dir, ["init", "--pack", "frontend"])
    assert.equal(first.code, 0)
    assert.match(await readFile(join(dir, "CLAUDE.md"), "utf8"), new RegExp(POINTER))
    assert.match(await readFile(join(dir, "AGENTS.md"), "utf8"), new RegExp(POINTER))
    assert.equal(await missing(join(dir, ".cursor", "rules", "ctx.mdc")), true)
    const index = await readFile(join(dir, ".ctx", "INDEX.md"), "utf8")
    assert.match(index, /Prefer text specs over opening images/)
    assert.match(index, /\| `\.ctx\/library\/design\/tokens\.md` \| design-token \| color, type, spacing, radius, shadow, motion \| \d+ \| Placeholder color/)
    assert.doesNotMatch(index, /\d{4}-\d{2}-\d{2}T/)
    const before = {
      claude: await readFile(join(dir, "CLAUDE.md"), "utf8"),
      index,
    }
    const second = await exec(dir, ["init", "--pack", "frontend"])
    assert.equal(second.code, 0)
    assert.doesNotMatch(second.out, /^(created|changed) /m)
    assert.equal(await readFile(join(dir, "CLAUDE.md"), "utf8"), before.claude)
    assert.equal(await readFile(join(dir, ".ctx", "INDEX.md"), "utf8"), before.index)

    const existing = await project()
    await writeFile(join(existing, "CLAUDE.md"), "# Notes\n\nKeep this paragraph.\n")
    await exec(existing, ["init", "--pack", "frontend"])
    const text = await readFile(join(existing, "CLAUDE.md"), "utf8")
    assert.match(text, /Keep this paragraph/)
    assert.equal(text.split("<!-- ctx:start -->").length, 2)
    const again = await readFile(join(existing, "CLAUDE.md"), "utf8")
    await exec(existing, ["init", "--pack", "frontend"])
    assert.equal(await readFile(join(existing, "CLAUDE.md"), "utf8"), again)
    await rm(existing, { recursive: true, force: true })
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("tool detection and --tools validation", async () => {
  const cursor = await project()
  const bad = await project()
  const chosen = await project()
  try {
    await mkdir(join(cursor, ".cursor"))
    const detected = await exec(cursor, ["init"])
    assert.equal(detected.code, 0)
    assert.match(await readFile(join(cursor, ".cursor", "rules", "ctx.mdc"), "utf8"), /alwaysApply: true/)
    assert.match(await readFile(join(cursor, ".cursor", "rules", "ctx.mdc"), "utf8"), new RegExp(POINTER))
    assert.equal(await missing(join(cursor, "CLAUDE.md")), true)

    const invalid = await exec(bad, ["init", "--tools", "claude,nope"])
    assert.equal(invalid.code, 2)
    assert.match(invalid.err, /Unknown tool/)
    assert.equal(await missing(join(bad, ".ctx")), true)
    assert.equal(await missing(join(bad, "CLAUDE.md")), true)

    const only = await exec(chosen, ["init", "--tools", "gemini,windsurf"])
    assert.equal(only.code, 0)
    assert.match(await readFile(join(chosen, "GEMINI.md"), "utf8"), new RegExp(POINTER))
    assert.match(await readFile(join(chosen, ".windsurf", "rules", "ctx.md"), "utf8"), /trigger: always_on/)
    assert.equal(await missing(join(chosen, "CLAUDE.md")), true)
  } finally {
    await rm(cursor, { recursive: true, force: true })
    await rm(bad, { recursive: true, force: true })
    await rm(chosen, { recursive: true, force: true })
  }
})

test("dry-run writes nothing", async () => {
  const dir = await project()
  try {
    const result = await exec(dir, ["init", "--hooks", "--dry-run"])
    assert.equal(result.code, 0)
    assert.match(result.out, /\(dry-run\)/)
    assert.match(result.out, /^created /m)
    assert.equal(await missing(join(dir, ".ctx")), true)
    assert.equal(await missing(join(dir, "CLAUDE.md")), true)
    assert.equal(await missing(join(dir, ".claude")), true)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("update protects mine and inbox, and add creates a twin", async () => {
  const dir = await project()
  try {
    await exec(dir, ["init", "--pack", "frontend"])
    const note = "---\ntitle: Note\ntype: doc\ntags: [mine]\nsource: user\nupdated: 2026-11-19\ndescription: Keep this note.\n---\n\n# Note\n"
    await writeFile(join(dir, ".ctx", "mine", "note.md"), note)
    await writeFile(join(dir, ".ctx", "inbox", "raw.txt"), "leave me")
    await writeFile(join(dir, ".ctx", "library", "extra.md"), "stale")
    await writeFile(join(dir, ".ctx", "library", "design", "tokens.md"), "user edit that init must keep")
    await exec(dir, ["init", "--pack", "frontend"])
    assert.equal(await readFile(join(dir, ".ctx", "library", "design", "tokens.md"), "utf8"), "user edit that init must keep")

    const updated = await exec(dir, ["update"])
    assert.equal(updated.code, 0)
    assert.match(updated.out, /^removed \.ctx\/library\/extra\.md$/m)
    assert.equal(await readFile(join(dir, ".ctx", "mine", "note.md"), "utf8"), note)
    assert.equal(await readFile(join(dir, ".ctx", "inbox", "raw.txt"), "utf8"), "leave me")
    assert.equal(await missing(join(dir, ".ctx", "library", "extra.md")), true)
    const packed = await readFile(join(packRoot, "packs", "frontend", "design", "tokens.md"), "utf8")
    assert.equal(await readFile(join(dir, ".ctx", "library", "design", "tokens.md"), "utf8"), packed)
    const index = await readFile(join(dir, ".ctx", "INDEX.md"), "utf8")
    assert.match(index, /Keep this note/)
    assert.doesNotMatch(index, /extra\.md/)

    await writeFile(join(dir, "shot.png"), Buffer.from([137, 80, 78, 71]))
    const added = await exec(dir, ["add", "shot.png", "--tags", "hero,landing"])
    assert.equal(added.code, 0)
    const twin = await readFile(join(dir, ".ctx", "mine", "shot.md"), "utf8")
    assert.match(twin, /source: user/)
    assert.match(twin, /type: screenshot/)
    assert.match(twin, /tags: \[hero, landing\]/)
    assert.match(twin, /TODO hex values/)
    assert.deepEqual(await readFile(join(dir, ".ctx", "mine", "shot.png")), Buffer.from([137, 80, 78, 71]))
    const second = await exec(dir, ["add", "shot.png"])
    assert.match(second.out, /^skipped \.ctx\/mine\/shot\.png$/m)
    assert.match(second.out, /^skipped \.ctx\/mine\/shot\.md$/m)
    assert.doesNotMatch(second.out, /^created \.ctx\/mine\/shot/m)

    const dry = await project()
    await exec(dry, ["init"])
    await writeFile(join(dry, "other.png"), Buffer.from([1]))
    await exec(dry, ["add", "other.png", "--dry-run"])
    assert.equal(await missing(join(dry, ".ctx", "mine", "other.png")), true)
    assert.equal(await missing(join(dry, ".ctx", "mine", "other.md")), true)
    await rm(dry, { recursive: true, force: true })
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("hooks merge into settings.json and the hook command prints the index", async () => {
  const dir = await project()
  const empty = await project()
  try {
    const original = {
      model: "sonnet",
      permissions: { allow: ["Bash"] },
      hooks: { Stop: [{ hooks: [{ type: "command", command: "echo hi" }] }] },
    }
    await mkdir(join(dir, ".claude"), { recursive: true })
    await writeFile(join(dir, ".claude", "settings.json"), JSON.stringify(original, null, 2))
    const first = await exec(dir, ["init", "--hooks"])
    assert.equal(first.code, 0)
    const merged = JSON.parse(await readFile(join(dir, ".claude", "settings.json"), "utf8"))
    assert.equal(merged.model, "sonnet")
    assert.deepEqual(merged.permissions.allow, ["Bash"])
    assert.equal(merged.hooks.Stop[0].hooks[0].command, "echo hi")
    assert.equal(merged.hooks.SessionStart.length, 1)
    assert.equal(merged.hooks.SessionStart[0].hooks[0].command, "connore hook")
    assert.equal(merged.hooks.SessionStart[0].matcher, undefined)
    const saved = await readFile(join(dir, ".claude", "settings.json"), "utf8")
    await exec(dir, ["init", "--hooks"])
    assert.equal(await readFile(join(dir, ".claude", "settings.json"), "utf8"), saved)

    const printed = await exec(dir, ["hook"])
    assert.equal(printed.code, 0)
    assert.equal(printed.out, await readFile(join(dir, ".ctx", "INDEX.md"), "utf8"))
    const silent = await exec(empty, ["hook"])
    assert.equal(silent.code, 0)
    assert.equal(silent.out, "")
  } finally {
    await rm(dir, { recursive: true, force: true })
    await rm(empty, { recursive: true, force: true })
  }
})

test("memory files are created, listed, and searchable", async () => {
  const dir = await project()
  try {
    const created = await exec(dir, ["init"])
    assert.equal(created.code, 0)
    assert.equal(await missing(join(dir, ".ctx", "memory", "project.md")), true)
    const index = await readFile(join(dir, ".ctx", "INDEX.md"), "utf8")
    assert.doesNotMatch(index, /memory\//)
    const listed = await exec(dir, ["memory"])
    assert.equal(listed.code, 0)
    assert.match(listed.out, /architecture\t\.ctx\/memory\/architecture\.md/)
    const saved = await exec(dir, ["memory", "decision", "Use plain files for memory."])
    assert.equal(saved.code, 0)
    const decision = await readFile(join(dir, ".ctx", "memory", "decision.md"), "utf8")
    assert.match(decision, /Use plain files for memory\./)
    assert.doesNotMatch(decision, /Context packs are not stored here/)
    const next = await readFile(join(dir, ".ctx", "INDEX.md"), "utf8")
    assert.match(next, /\.ctx\/memory\/decision\.md/)
    assert.doesNotMatch(next, /memory\/project\.md/)
    const found = await exec(dir, ["search", "plain files"])
    assert.equal(found.code, 0)
    assert.match(found.out, /memory\/decision\.md/)
    const miss = await exec(dir, ["search", "databases"])
    assert.equal(miss.code, 0)
    assert.doesNotMatch(miss.out, /memory\/architecture\.md/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("catalog counts local captures and stays out of the index", async () => {
  const dir = await project()
  try {
    const created = await exec(dir, ["init", "--pack", "base"])
    assert.equal(created.code, 0)
    assert.equal(await missing(join(dir, ".ctx", "library", "catalog", "plan.md")), true)
    const index = await readFile(join(dir, ".ctx", "INDEX.md"), "utf8")
    assert.doesNotMatch(index, /library\/catalog/)
    const empty = await exec(dir, ["catalog"])
    assert.equal(empty.code, 0)
    assert.match(empty.out, /0\/17 groups started/)
    assert.match(empty.out, /0\/20\tUI screenshots/)
    await mkdir(join(dir, ".ctx", "mine", "catalog", "screenshots"), { recursive: true })
    await writeFile(
      join(dir, ".ctx", "mine", "catalog", "screenshots", "billing.md"),
      "---\ntitle: Billing\ntype: doc\ntags: [catalog]\ndescription: Billing settings section.\n---\n\n# Billing\n",
    )
    await mkdir(join(dir, ".ctx", "library", "catalog"), { recursive: true })
    await writeFile(
      join(dir, ".ctx", "library", "catalog", "plan.md"),
      "---\ntitle: Plan\ntype: doc\ntags: [catalog]\ndescription: Do not inject this source guide.\n---\n\n# Plan\n",
    )
    assert.equal((await exec(dir, ["index"])).code, 0)
    const next = await readFile(join(dir, ".ctx", "INDEX.md"), "utf8")
    assert.match(next, /mine\/catalog\/screenshots\/billing\.md/)
    assert.doesNotMatch(next, /library\/catalog/)
    const counted = await exec(dir, ["catalog", "--json"])
    assert.equal(counted.code, 0)
    const data = JSON.parse(counted.out)
    assert.equal(data.started, 1)
    assert.equal(data.groups.find((group) => group.id === "screenshots").count, 1)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("install builds the folder map and init fills the curated library", async () => {
  const dir = await project()
  try {
    const laid = await exec(dir, ["install"])
    assert.equal(laid.code, 0)
    assert.match(await readFile(join(dir, ".ctx", "library", "MAP.md"), "utf8"), /design\//)
    assert.match(await readFile(join(dir, ".ctx", "skills", "frontend.md"), "utf8"), /Frontend skill/)
    assert.match(await readFile(join(dir, ".ctx", "skills", "deslop.md"), "utf8"), /#7C3AED/)
    assert.match(await readFile(join(dir, ".ctx", "prompts", "install.md"), "utf8"), /connore install/)
    assert.match(await readFile(join(dir, ".ctx", "GRAPH.md"), "utf8"), /contains `design\//)
    assert.match(await readFile(join(dir, "AGENTS.md"), "utf8"), /INDEX\.md/)
    assert.equal(await missing(join(dir, ".ctx", "library", "design", "tokens.md")), true)
    const filled = await exec(dir, ["init"])
    assert.equal(filled.code, 0)
    assert.match(await readFile(join(dir, ".ctx", "library", "design", "tokens.md"), "utf8"), /Two sources/)
    assert.match(await readFile(join(dir, ".ctx", "GRAPH.md"), "utf8"), /\.ctx\/library\/design\/tokens\.md/)
    const config = JSON.parse(await readFile(join(dir, ".ctx", "config.json"), "utf8"))
    assert.equal(config.pack, "knowledge")
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("starter files and the readme stay under 60 lines", async () => {
  const files = [
    "README.md",
    "packs/frontend/design/tokens.md",
    "packs/frontend/design/rules.md",
    "packs/frontend/components/button.md",
    "packs/frontend/components/card.md",
    "packs/frontend/components/input.md",
    "packs/base/workflow/build-loop.md",
    "packs/base/rules/definition-of-done.md",
    "packs/nextjs-fullstack/backend/api-conventions.md",
    "packs/nextjs-fullstack/playbooks/add-billing.md",
  ]
  for (const file of files) {
    const lines = (await readFile(join(packRoot, file), "utf8")).split(/\r?\n/).length
    assert.ok(lines <= 60, `${file} is ${lines} lines`)
  }
})
