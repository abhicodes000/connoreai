import { mkdir, unlink, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { readOptional } from "./fs-safe.js"

const STALE_MS = 10 * 60 * 1000

function pidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    return error.code === "EPERM"
  }
}

export function lockIsStale(lock, now = Date.now()) {
  const time = Date.parse(lock?.time)
  if (!Number.isFinite(time)) return true
  if (now - time > STALE_MS) return true
  return !pidAlive(lock.pid)
}

export async function withLock(root, fn) {
  const dir = join(root, ".ctx")
  const file = join(dir, ".lock")
  await mkdir(dir, { recursive: true })
  const existing = await readOptional(file)
  if (existing) {
    let lock
    try {
      lock = JSON.parse(existing.toString("utf8"))
    } catch {
      lock = null
    }
    if (lock && !lockIsStale(lock)) {
      throw new Error(`Another connore run holds .ctx/.lock (pid ${lock.pid}).`)
    }
    await unlink(file).catch(() => {})
  }
  await writeFile(file, JSON.stringify({ pid: process.pid, time: new Date().toISOString() }))
  try {
    return await fn()
  } finally {
    await unlink(file).catch(() => {})
  }
}
