import { undoLastRun } from "../lib/run.js"

export async function undo(root, report) {
  const manifest = await undoLastRun(root)
  report.add("changed", `.ctx/.runs/${manifest.id}.json`)
  for (const file of manifest.files) report.add("changed", file.path)
}
