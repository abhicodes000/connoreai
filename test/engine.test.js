import assert from "node:assert/strict"
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"
import { run } from "../src/cli.js"
import { migrateConfig } from "../src/lib/config.js"
import { writeAtomic } from "../src/lib/fs-safe.js"
import { signalsFromGitLog } from "../src/lib/gitlog.js"
import { lessonFile, markLessonHealth, selectLessons, watchLine } from "../src/lib/lessons.js"
import { createReport } from "../src/lib/report.js"
import { localLesson } from "../src/lib/provider.js"
import { clusterSignals } from "../src/lib/signals.js"

async function project() {
  return mkdtemp(join(tmpdir(), "connore-"))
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

test("migrateConfig upgrades a version 0 file and refuses a newer one", () => {
  const next = migrateConfig({ schemaVersion: 0, tools: ["claude"] })
  assert.equal(next.schemaVersion, 1)
  assert.deepEqual(next.tools, ["claude"])
  assert.ok(next.ignore.includes("node_modules"))
  assert.equal(next.provider, "local")
  assert.throws(() => migrateConfig({ schemaVersion: 99 }), /schemaVersion 99/)
})

test("a command migrates an old config and undo restores the exact bytes", async () => {
  const dir = await project()
  try {
    assert.equal((await exec(dir, ["init"])).code, 0)
    const config = join(dir, ".ctx", "config.json")
    await writeFile(config, JSON.stringify({ schemaVersion: 0, tools: ["claude"] }))
    const migrated = await exec(dir, ["index"])
    assert.equal(migrated.code, 0)
    const parsed = JSON.parse(await readFile(config, "utf8"))
    assert.equal(parsed.schemaVersion, 1)
    assert.deepEqual(parsed.tools, ["claude"])

    const tokens = join(dir, ".ctx", "library", "design", "tokens.md")
    const custom = Buffer.from("user bytes \x00\xff")
    await writeFile(tokens, custom)
    assert.equal((await exec(dir, ["update"])).code, 0)
    assert.notDeepEqual(await readFile(tokens), custom)
    const undone = await exec(dir, ["undo"])
    assert.equal(undone.code, 0)
    assert.deepEqual(await readFile(tokens), custom)

    await writeFile(config, `${JSON.stringify({ schemaVersion: 99 })}\n`)
    const newer = await exec(dir, ["index"])
    assert.equal(newer.code, 1)
    assert.match(newer.err, /schemaVersion 99/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("a live lock blocks a second run and a dead lock is cleared", async () => {
  const dir = await project()
  try {
    await exec(dir, ["init"])
    const lock = join(dir, ".ctx", ".lock")
    await writeFile(lock, JSON.stringify({ pid: process.pid, time: new Date().toISOString() }))
    const blocked = await exec(dir, ["index"])
    assert.equal(blocked.code, 1)
    assert.match(blocked.err, /holds \.ctx\/\.lock/)

    await writeFile(lock, JSON.stringify({ pid: 2147483646, time: new Date().toISOString() }))
    const cleared = await exec(dir, ["index"])
    assert.equal(cleared.code, 0)
    await assert.rejects(readFile(lock, "utf8"))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("writeAtomic retries EBUSY and then leaves the bytes", async () => {
  const dir = await project()
  try {
    const file = join(dir, "note.txt")
    let calls = 0
    const { rename } = await import("node:fs/promises")
    await writeAtomic(file, "hi", {
      rename: async (from, to) => {
        calls += 1
        if (calls < 3) {
          const error = new Error("busy")
          error.code = "EBUSY"
          throw error
        }
        await rename(from, to)
      },
      sleep: async () => {},
    })
    assert.equal(calls, 3)
    assert.equal(await readFile(file, "utf8"), "hi")
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("drafts stay out of the index until --include-drafts", async () => {
  const dir = await project()
  try {
    assert.equal((await exec(dir, ["init", "--pack", "base"])).code, 0)
    await writeFile(join(dir, ".ctx", "library", "workflow", "draft-only.md"), `---
title: Draft only
type: doc
tags: [draft]
status: draft
description: Should stay hidden until include-drafts.
---

# Draft only
`)
    assert.equal((await exec(dir, ["index"])).code, 0)
    const hidden = await readFile(join(dir, ".ctx", "INDEX.md"), "utf8")
    assert.match(hidden, /build-loop\.md/)
    assert.doesNotMatch(hidden, /draft-only/)
    assert.equal((await exec(dir, ["index", "--include-drafts"])).code, 0)
    assert.match(await readFile(join(dir, ".ctx", "INDEX.md"), "utf8"), /draft-only/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("json output, usage exit 2, secrets, and ignored folders", async () => {
  const dir = await project()
  try {
    const json = await exec(dir, ["init", "--json"])
    assert.equal(json.code, 0)
    assert.equal(JSON.parse(json.out).ok, true)
    assert.equal((await exec(dir, [])).code, 2)
    assert.equal((await exec(dir, ["nope"])).code, 2)
    assert.equal((await exec(dir, ["doctor"])).code, 0)

    await mkdir(join(dir, "drop", "node_modules"), { recursive: true })
    await writeFile(join(dir, "drop", "node_modules", "skip.md"), "skip")
    await writeFile(join(dir, "drop", "keep.md"), "keep")
    await writeFile(join(dir, "drop", "key.txt"), "export KEY=AKIAIOSFODNN7EXAMPLE\n")
    const added = await exec(dir, ["add", "drop"])
    assert.equal(added.code, 1)
    assert.match(added.err, /secret/)
    await rm(join(dir, "drop", "key.txt"))
    assert.equal((await exec(dir, ["add", "drop"])).code, 0)
    await assert.rejects(readFile(join(dir, ".ctx", "mine", "drop", "node_modules", "skip.md")))
    assert.equal(await readFile(join(dir, ".ctx", "mine", "drop", "keep.md"), "utf8"), "keep")
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("learn redacts, waits for 3 occurrences, and review publishes the lesson", async () => {
  const dir = await project()
  try {
    await exec(dir, ["init"])
    const secret = "parsed the body AKIAIOSFODNN7EXAMPLE before the signature"
    const seen = []
    const line = `${JSON.stringify({
      at: "2026-11-20T00:00:00.000Z",
      kind: "failure",
      text: secret,
      files: ["app/api/webhook/route.js"],
      source: "log",
    })}\n`
    await mkdir(join(dir, ".ctx", ".signals"), { recursive: true })
    await writeFile(join(dir, ".ctx", ".signals", "log.jsonl"), line.repeat(2))
    const early = await exec(dir, ["learn", "--yes"])
    assert.match(early.out, /No pattern has 3 occurrences yet/)
    await writeFile(
      join(dir, ".ctx", ".signals", "log.jsonl"),
      `${JSON.stringify({
        at: "2026-11-20T00:00:00.000Z",
        kind: "failure",
        text: secret,
        files: ["app/api/webhook/route.js"],
        source: "log",
      })}\n`.repeat(3),
    )
    const preview = await exec(dir, ["learn"])
    assert.equal(preview.code, 0)
    assert.doesNotMatch(preview.out, /AKIAIOSFODNN7EXAMPLE/)
    assert.match(preview.out, /\[redacted\]/)
    const learned = await exec(dir, ["learn", "--yes"], {
      draft(cluster) {
        seen.push(JSON.stringify(cluster))
        return localLesson(cluster)
      },
    })
    assert.equal(learned.code, 0)
    assert.equal(seen.length, 1)
    assert.doesNotMatch(seen[0], /AKIAIOSFODNN7EXAMPLE/)
    const listed = await exec(dir, ["review"])
    const id = listed.out.split("\t")[0].trim()
    assert.equal((await exec(dir, ["review", "accept", id])).code, 0)
    assert.match(await readFile(join(dir, ".ctx", "INDEX.md"), "utf8"), /\[redacted\]/)
    await assert.rejects(readFile(join(dir, ".ctx", "mine", "lessons", "_proposed", `${id}.md`)))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("lesson selection stays inside the token budget", () => {
  const big = {
    id: "a",
    status: "accepted",
    files: "app/page.tsx",
    trigger: "when editing app/page.tsx",
    mistake: "m".repeat(80),
    fix: "fix it",
  }
  const small = { ...big, id: "b", mistake: "typo" }
  const bigCost = Math.max(1, Math.ceil(watchLine(big).length / 4))
  const chosen = selectLessons([big, small], ["app/page.tsx"], { limit: 5, budget: bigCost - 1 })
  assert.deepEqual(chosen.map((lesson) => lesson.id), ["b"])
})

test("git reverts cluster and old lessons go stale", async () => {
  const log = [
    "c\t2026-11-03T00:00:00Z\tRevert billing",
    "app/api/webhook/route.js",
    "",
    "b\t2026-11-02T00:00:00Z\tRevert billing",
    "app/api/webhook/route.js",
    "",
    "a\t2026-11-01T00:00:00Z\tRevert billing",
    "app/api/webhook/route.js",
    "",
  ].join("\n")
  const clusters = clusterSignals(signalsFromGitLog(log), 3)
  assert.equal(clusters.length, 1)

  const dir = await project()
  try {
    const old = new Date(Date.now() - 100 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
    const file = join(dir, ".ctx", "mine", "lessons", "old.md")
    await mkdir(join(dir, ".ctx", "mine", "lessons"), { recursive: true })
    await writeFile(file, lessonFile({
      title: "Old",
      status: "accepted",
      trigger: "when editing app/a.js",
      mistake: "forgot the check",
      fix: "add the check",
      evidence: "3 signals",
      lastSeen: old,
    }))
    await markLessonHealth(dir, [], createReport(false))
    assert.match(await readFile(file, "utf8"), /stale: true/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("stats --json counts logged signals", async () => {
  const dir = await project()
  try {
    await exec(dir, ["init"])
    await exec(dir, ["log", "decision", "Use hosted checkout."])
    const result = await exec(dir, ["stats", "--json"])
    assert.equal(result.code, 0)
    const payload = JSON.parse(result.out)
    assert.equal(payload.ok, true)
    assert.equal(payload.weeks.reduce((sum, week) => sum + week.signals, 0), 1)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
