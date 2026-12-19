#!/usr/bin/env node
import { cp, mkdir, readFile, readdir, stat, writeFile } from "node:fs/promises"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const POINTER = "Before building, read .ctx/INDEX.md and load only the relevant entries."
const START = "<!-- ctx:pointer -->"
const END = "<!-- /ctx:pointer -->"

const packRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const sourceCtx = join(packRoot, ".ctx")

const usage = `Usage
  node bin/ctx-init.mjs check
  node bin/ctx-init.mjs init <project>

init copies .ctx/ into <project> and adds the pointer to CLAUDE.md, AGENTS.md, and .cursor/rules/ctx.mdc.
Running it again does not duplicate the pointer.`

async function exists(path) {
  try {
    await stat(path)
    return true
  } catch {
    return false
  }
}

async function walk(dir) {
  if (!(await exists(dir))) return []
  const found = []
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) found.push(...(await walk(path)))
    else found.push(path)
  }
  return found
}

export async function check(root = packRoot) {
  const ctx = join(root, ".ctx")
  const required = ["INDEX.md", join("design", "tokens.md"), join("design", "rules.md")]
  const missing = []
  for (const file of required) {
    if (!(await exists(join(ctx, file)))) missing.push(file.replaceAll("\\", "/"))
  }
  const orphans = []
  for (const file of await walk(ctx)) {
    if (!/\.(png|jpe?g|webp|gif|tsx|jsx)$/i.test(file)) continue
    const note = file.replace(/\.(png|jpe?g|webp|gif|tsx|jsx)$/i, ".md")
    if (!(await exists(note))) orphans.push(file.slice(ctx.length + 1).replaceAll("\\", "/"))
  }
  return { missing, orphans }
}

async function patchText(file, block) {
  const prior = (await exists(file)) ? await readFile(file, "utf8") : ""
  if (prior.includes(POINTER)) return "already set"
  const next = prior.trim() ? `${prior.replace(/\s*$/, "\n")}\n${block}` : block
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, next.endsWith("\n") ? next : `${next}\n`, "utf8")
  return "added"
}

async function patchPointers(project) {
  const block = `${START}\n${POINTER}\n${END}\n`
  const rule = `---
description: Read the project context pack before writing code
alwaysApply: true
---

${block}`
  return {
    "CLAUDE.md": await patchText(join(project, "CLAUDE.md"), block),
    "AGENTS.md": await patchText(join(project, "AGENTS.md"), block),
    ".cursor/rules/ctx.mdc": await patchText(join(project, ".cursor", "rules", "ctx.mdc"), rule),
  }
}

export async function init(project) {
  const target = resolve(project)
  const dest = join(target, ".ctx")
  if (resolve(dest) === resolve(sourceCtx)) {
    throw new Error("Refusing to copy .ctx onto the pack itself. Pass a different project folder.")
  }
  if (!(await exists(sourceCtx))) throw new Error(`No context pack at ${sourceCtx}`)
  await mkdir(target, { recursive: true })
  await cp(sourceCtx, dest, { recursive: true, force: true })
  const pointers = await patchPointers(target)
  return { target, pointers }
}

function reportCheck(result) {
  if (result.missing.length === 0 && result.orphans.length === 0) {
    console.log("check ok: INDEX.md, tokens.md, rules.md, and a .md beside each screenshot and component")
    return 0
  }
  for (const file of result.missing) console.error(`missing ${file}`)
  for (const file of result.orphans) console.error(`no note beside ${file}`)
  return 1
}

const [command, projectArg] = process.argv.slice(2)

if (command === "check") {
  process.exit(reportCheck(await check()))
}

if (command === "init" && projectArg) {
  const result = await init(projectArg)
  console.log(`copied .ctx into ${result.target}`)
  for (const [file, status] of Object.entries(result.pointers)) console.log(`${status}: ${file}`)
} else {
  console.log(usage)
  process.exit(command ? 1 : 0)
}
