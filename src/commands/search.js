import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { readOptional } from "../lib/fs-safe.js"
import { collectEntries } from "../lib/index.js"
import { absFromPosix } from "../lib/paths.js"
import { buildGraph } from "../lib/graph.js"
import { rankEntries, relatedHits } from "../lib/search.js"
import {
  adjustmentFor,
  captureSelections,
  evidenceFor,
  newRunId,
  readOutcomeEvents,
  rowIdentity,
} from "../lib/outcomes.js"
import { readConfig } from "../lib/config.js"

// Search is the main selection point, so it captures outcome evidence:
// the top hits are recorded as `recommended` selections (related hits as
// `indexed`) under a run ID the caller can pass to `connore outcome`.
// No query text is stored. Capture is best-effort and can be turned off
// with outcomes.capture: false, outcomes.mode: "off", or --no-capture.
export async function search(root, query, flags) {
  if (!(await readOptional(join(root, ".ctx", "PROCESS.md")))) throw new Error("No .ctx/ folder. Run connore init first.")
  const entries = await collectEntries(root, { includeDrafts: flags.includeDrafts })
  const ranked = []
  for (const entry of entries) {
    const abs = absFromPosix(root, entry.path)
    const text = (await readFile(abs, "utf8")).replace(/\r\n/g, "\n")
    const body = text.replace(/^---[\s\S]*?---\n/, "")
    const headings = [...body.matchAll(/^#{1,3} (.+)$/gm)].map((match) => match[1]).join(" ")
    const title = body.match(/^# (.+)$/m)?.[1] || entry.path
    ranked.push({ ...entry, title, headings, body })
  }
  const { config } = await readConfig(root)
  const outcomeConfig = config?.outcomes || { mode: "shadow", capture: true }
  let adjustments = null
  let events = []
  if (outcomeConfig.mode !== "off") {
    events = await readOutcomeEvents(root)
    adjustments = new Map(ranked.map((entry) => [rowIdentity(entry), adjustmentFor(evidenceFor(events, rowIdentity(entry)), outcomeConfig)]))
  }
  const primary = rankEntries(ranked, query, { adjustments, mode: outcomeConfig.mode })
  let related = []
  if (flags.related && primary.length) {
    const graph = await buildGraph(root, { includeDrafts: flags.includeDrafts })
    const byPath = new Map(graph.nodes.map((node) => [node.path, node]))
    related = relatedHits(
      primary.map(({ path, score }) => ({ path, score })),
      graph.edges,
      byPath,
    )
  }
  const byPath = new Map(ranked.map((entry) => [entry.path, entry]))
  const results = [
    ...primary.map(({ path, score, description, title, outcomeAdjustment }) => ({ path, score, title, description, outcomeAdjustment })),
    ...related,
  ]

  const runId = flags.run || newRunId()
  let captured = 0
  const captureOn = outcomeConfig.mode !== "off" && outcomeConfig.capture !== false && !flags.noCapture && !flags.dryRun
  if (captureOn && results.length) {
    try {
      captured = await captureSelections(root, {
        runId,
        existing: events,
        selections: [
          ...primary.slice(0, 10).map((row) => ({ row, stage: "recommended" })),
          ...related.map((hit) => ({ row: byPath.get(hit.path) || { path: hit.path }, stage: "indexed" })),
        ],
      })
    } catch {
      // Evidence capture must never break search.
      captured = 0
    }
  }
  return { runId, captured, results }
}
