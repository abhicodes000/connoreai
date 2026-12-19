import assert from "node:assert/strict"
import { mkdtemp, readFile, rm, writeFile, mkdir } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"
import { main } from "../src/cli.js"

async function project() {
  return mkdtemp(join(tmpdir(), "connore-backend-"))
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

const entry = (title, body) => `---
title: ${title}
type: guide
tags: [demo]
source: user
description: Load when the test looks up ${title}.
---

# ${title}

${body}
`

test("init writes a route table and routes refreshes it", async () => {
  const dir = await project()
  try {
    assert.equal((await exec(dir, ["init", "--pack", "base"])).code, 0)
    const first = await readFile(join(dir, ".ctx", "routes.md"), "utf8")
    assert.match(first, /## Workflow/)
    assert.match(first, /## Backend and architecture/)
    assert.doesNotMatch(first, /Before this task/)
    assert.match(first, /\.ctx\/skills\/frontend\.md/)
    assert.match(await readFile(join(dir, ".ctx", "skills", "references.md"), "utf8"), /frontend-design/)
    assert.match(await readFile(join(dir, ".ctx", "INDEX.md"), "utf8"), /\.ctx\/skills\/frontend\.md/)
    assert.equal((await exec(dir, ["routes"])).code, 0)
    assert.equal(await readFile(join(dir, ".ctx", "routes.md"), "utf8"), first)
    assert.equal((await exec(dir, ["doctor"])).code, 0)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("search --related adds the entry a hit links to", async () => {
  const dir = await project()
  try {
    assert.equal((await exec(dir, ["init", "--pack", "base"])).code, 0)
    const mine = join(dir, ".ctx", "mine")
    await mkdir(mine, { recursive: true })
    await writeFile(join(mine, "topic.md"), entry("Topic alpha", "The subject under test."))
    await writeFile(join(mine, "follow.md"), entry("Follow on", "See [the topic](topic.md) for the rest."))
    const plain = await exec(dir, ["search", "follow"])
    assert.equal(plain.code, 0)
    assert.doesNotMatch(plain.out, /topic\.md/)
    const related = await exec(dir, ["search", "follow", "--related"])
    assert.match(related.out, /topic\.md/)
    assert.match(related.out, /related/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("edit and remove change mine, and a mine file overrides the library row", async () => {
  const dir = await project()
  try {
    assert.equal((await exec(dir, ["init"])).code, 0)
    const prompts = await readFile(join(dir, ".ctx", "prompts", "search.md"), "utf8")
    assert.match(prompts, /connore search/)
    const index = await readFile(join(dir, ".ctx", "INDEX.md"), "utf8")
    assert.match(index, /\.ctx\/prompts\/search\.md/)

    const created = await exec(dir, ["edit", "mine/notes.md", "--title", "Notes", "--description", "Load when resuming the billing note.", "--text", "Keep the refund handler."])
    assert.equal(created.code, 0)
    assert.match(await readFile(join(dir, ".ctx", "mine", "notes.md"), "utf8"), /Keep the refund handler/)

    const blocked = await exec(dir, ["edit", "library/design/tokens.md", "--title", "Nope"])
    assert.equal(blocked.code, 1)
    assert.match(blocked.err, /mine/)

    const removed = await exec(dir, ["remove", "mine/notes.md"])
    assert.equal(removed.code, 0)
    await assert.rejects(readFile(join(dir, ".ctx", "mine", "notes.md"), "utf8"))

    await exec(dir, ["edit", "mine/design/tokens.md", "--title", "Owner tokens", "--description", "Load instead of the library palette.", "--text", "The owner picked this."])
    const after = await readFile(join(dir, ".ctx", "INDEX.md"), "utf8")
    assert.match(after, /\.ctx\/mine\/design\/tokens\.md/)
    assert.doesNotMatch(after, /\.ctx\/library\/design\/tokens\.md/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("handoff records the plan's next task and the note", async () => {
  const dir = await project()
  try {
    assert.equal((await exec(dir, ["init", "--pack", "base"])).code, 0)
    assert.equal((await exec(dir, ["plan", "init", "saas-app"])).code, 0)
    assert.equal((await exec(dir, ["log", "decision", "Keep sessions in a cookie"])).code, 0)
    const wrote = await exec(dir, ["handoff", "Auth screen is unfinished"])
    assert.equal(wrote.code, 0)
    const text = await readFile(join(dir, ".ctx", "mine", "handoff.md"), "utf8")
    assert.match(text, /Auth screen is unfinished/)
    assert.match(text, /Keep sessions in a cookie/)
    assert.match(text, /Next: /)
    const table = await readFile(join(dir, ".ctx", "routes.md"), "utf8")
    assert.match(table, /## Workflow/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
