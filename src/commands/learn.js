import { readFile } from "node:fs/promises"
import { readOptional } from "../lib/fs-safe.js"
import { join } from "node:path"
import { readGitSignals } from "../lib/gitlog.js"
import { markLessonHealth, writeProposal } from "../lib/lessons.js"
import { localLesson, previewCluster } from "../lib/provider.js"
import { readConfig } from "../lib/config.js"
import { redactSecrets, secretHits } from "../lib/secrets.js"
import { clusterSignals, readSignals } from "../lib/signals.js"

export async function learn(root, flags, report, io = {}) {
  if (!(await readOptional(join(root, ".ctx", "PROCESS.md")))) throw new Error("No .ctx/ folder. Run connore init first.")
  const { config } = await readConfig(root)
  if ((config?.provider || "local") !== "local" && !io.draft) {
    throw new Error("Refusing to send signals to an unknown provider. Set provider to local.")
  }
  const signals = [...(await readSignals(root)), ...(await readGitSignals(root))]
  if (flags.input) {
    const pasted = redactSecrets(await readFile(flags.input, "utf8"))
    signals.push({ at: new Date().toISOString(), kind: "failure", text: pasted, files: [], source: "input" })
  }
  await markLessonHealth(root, signals, report)
  const clusters = clusterSignals(signals, 3)
  const preview = clusters.map((cluster) => previewCluster(cluster)).join("\n---\n")
  if (!clusters.length || !flags.yes) return { wrote: false, proposals: clusters.length, preview }
  const draft = io.draft || localLesson
  for (const cluster of clusters) {
    const safe = {
      ...cluster,
      rows: cluster.rows.map((row) => ({ ...row, text: redactSecrets(row.text) })),
    }
    const lesson = await draft(safe)
    const rendered = JSON.stringify(lesson)
    const hits = secretHits(rendered)
    if (hits.length) throw new Error(`The drafted lesson still looks like a secret (${hits.join(", ")}).`)
    await writeProposal(root, cluster.id, lesson, report)
  }
  return { wrote: true, proposals: clusters.length, preview }
}
