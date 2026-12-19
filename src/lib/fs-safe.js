import { randomBytes } from "node:crypto"
import { mkdir, readdir, readFile, rename, rm, stat, unlink, writeFile } from "node:fs/promises"
import { basename, dirname, join } from "node:path"

const RETRYABLE = new Set(["EPERM", "EBUSY", "EACCES"])

export async function exists(filePath) {
  try {
    await stat(filePath)
    return true
  } catch (error) {
    if (error.code === "ENOENT") return false
    throw error
  }
}

export async function readOptional(filePath) {
  try {
    return await readFile(filePath)
  } catch (error) {
    if (error.code === "ENOENT") return null
    throw error
  }
}

async function writeOnce(filePath, data, io) {
  await io.mkdir(dirname(filePath), { recursive: true })
  const tmp = join(dirname(filePath), `.${basename(filePath)}.${process.pid}.${randomBytes(4).toString("hex")}.tmp`)
  await io.writeFile(tmp, data)
  try {
    await io.rename(tmp, filePath)
  } catch (error) {
    if (error.code !== "EEXIST" && error.code !== "EPERM") {
      await io.unlink(tmp).catch(() => {})
      throw error
    }
    const backup = `${filePath}.${process.pid}.bak`
    await io.rename(filePath, backup)
    try {
      await io.rename(tmp, filePath)
    } catch (renameError) {
      await io.rename(backup, filePath).catch(() => {})
      throw renameError
    }
    await io.unlink(backup).catch(() => {})
  }
}

export async function writeAtomic(filePath, data, io = {}) {
  const fsio = {
    mkdir: io.mkdir || mkdir,
    writeFile: io.writeFile || writeFile,
    rename: io.rename || rename,
    unlink: io.unlink || unlink,
  }
  const sleep = io.sleep || ((ms) => new Promise((resolve) => setTimeout(resolve, ms)))
  let last
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      await writeOnce(filePath, data, fsio)
      return
    } catch (error) {
      last = error
      if (!RETRYABLE.has(error.code) || attempt === 4) throw error
      await sleep(20 * (attempt + 1))
    }
  }
  throw last
}

export async function removeFile(filePath) {
  await rm(filePath, { force: true })
}

export async function walkFiles(dir, ignore = new Set()) {
  if (!(await exists(dir))) return []
  const entries = await readdir(dir, { withFileTypes: true })
  entries.sort((a, b) => a.name.localeCompare(b.name))
  const files = []
  for (const entry of entries) {
    if (ignore.has(entry.name)) continue
    const filePath = join(dir, entry.name)
    if (entry.isDirectory()) files.push(...(await walkFiles(filePath, ignore)))
    else if (entry.isFile()) files.push(filePath)
  }
  return files
}
