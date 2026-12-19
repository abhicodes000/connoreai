import { readOptional, removeFile, writeAtomic } from "./fs-safe.js"

function asBuffer(data) {
  return Buffer.isBuffer(data) ? data : Buffer.from(data)
}

export async function commitWrite(file, data, report, display) {
  const previous = await readOptional(file)
  const buf = asBuffer(data)
  if (previous && previous.equals(buf)) {
    report.add("skipped", display)
    return
  }
  const kind = previous ? "changed" : "created"
  // Record the change before touching the file, so an interrupted run still
  // leaves a manifest undo can read.
  await report.record(kind, display, { previous })
  if (!report.dryRun) await writeAtomic(file, buf)
}

export async function commitRemove(file, report, display) {
  const previous = await readOptional(file)
  if (!previous) return
  await report.record("removed", display, { previous })
  if (!report.dryRun) await removeFile(file)
}
