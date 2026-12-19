import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises"
import { dirname, join } from "node:path"
import { writeAtomic } from "./fs-safe.js"
import { absFromPosix } from "./paths.js"

function runStamp(date = new Date()) {
  return date.toISOString().replace(/[:.]/g, "-")
}

// The manifest is written when the run opens and rewritten after every change,
// so a run that is killed part-way through still leaves a record. Without this,
// undo would skip the interrupted writes and reverse an older run instead.
export async function openRun(root, command, report) {
  if (report.dryRun) return null
  const id = runStamp()
  const runs = join(root, ".ctx", ".runs")
  const dir = join(runs, id)
  const json = join(runs, `${id}.json`)
  const files = []
  await mkdir(runs, { recursive: true })
  const flush = async (complete) => {
    await writeFile(json, `${JSON.stringify({ id, command, complete, files }, null, 2)}\n`)
  }
  await flush(false)
  report.sink = async (change) => {
    const action = change.kind === "changed" ? "updated" : change.kind
    const entry = { path: change.file, action }
    if (change.previous) {
      const backup = absFromPosix(dir, change.file)
      await mkdir(dirname(backup), { recursive: true })
      await writeFile(backup, change.previous)
      entry.backup = `.ctx/.runs/${id}/${change.file}`
    }
    files.push(entry)
    await flush(false)
  }
  return { id, dir, json, files, flush, report }
}

export async function closeRun(root, handle) {
  if (!handle) return null
  handle.report.sink = null
  if (!handle.files.length) {
    await rm(handle.json, { force: true })
    await rm(handle.dir, { recursive: true, force: true })
    return null
  }
  await handle.flush(true)
  await pruneRuns(root, 10)
  return handle.id
}

export async function sealRun(root, command, report) {
  if (report.dryRun || report.mutations.length === 0) return null
  const id = runStamp()
  const dir = join(root, ".ctx", ".runs", id)
  const files = []
  for (const change of report.mutations) {
    const action = change.kind === "changed" ? "updated" : change.kind
    const entry = { path: change.file, action }
    if (change.previous) {
      const backup = absFromPosix(dir, change.file)
      await mkdir(dirname(backup), { recursive: true })
      await writeFile(backup, change.previous)
      entry.backup = `.ctx/.runs/${id}/${change.file}`
    }
    files.push(entry)
  }
  await mkdir(join(root, ".ctx", ".runs"), { recursive: true })
  await writeFile(join(root, ".ctx", ".runs", `${id}.json`), `${JSON.stringify({ id, command, files }, null, 2)}\n`)
  await pruneRuns(root, 10)
  return id
}

async function listRuns(root) {
  const dir = join(root, ".ctx", ".runs")
  let names = []
  try {
    names = await readdir(dir)
  } catch (error) {
    if (error.code === "ENOENT") return []
    throw error
  }
  return names
    .filter((name) => name.endsWith(".json"))
    .sort()
    .map((name) => ({
      id: name.slice(0, -5),
      json: join(dir, name),
      dir: join(dir, name.slice(0, -5)),
    }))
}

export async function pruneRuns(root, keep) {
  const runs = await listRuns(root)
  const extra = runs.slice(0, Math.max(0, runs.length - keep))
  for (const run of extra) {
    await rm(run.json, { force: true })
    await rm(run.dir, { recursive: true, force: true })
  }
}

export async function undoLastRun(root) {
  const runs = await listRuns(root)
  const latest = runs.at(-1)
  if (!latest) throw new Error("No run to undo.")
  const manifest = JSON.parse(await readFile(latest.json, "utf8"))
  for (const entry of [...manifest.files].reverse()) {
    const abs = absFromPosix(root, entry.path)
    if (entry.action === "created") await rm(abs, { force: true })
    else if (entry.backup) await writeAtomic(abs, await readFile(absFromPosix(root, entry.backup)))
  }
  await rm(latest.json, { force: true })
  await rm(latest.dir, { recursive: true, force: true })
  return manifest
}
