import { createHash, randomUUID } from "node:crypto"
import { appendFile, mkdir } from "node:fs/promises"
import { dirname, join } from "node:path"
import { readOptional } from "./fs-safe.js"
import { commitWrite } from "./mutate.js"

// Outcome loop v1: local evidence, not telemetry.
// Records which context rows were selected for a run and what outcome
// followed, derives explainable per-row association, and turns repeated
// wrong/stale/irrelevant reports into reviewable proposals. Events stay in
// .ctx/.outcomes/events.jsonl (Git-ignored by init), contain no prompts,
// code or secrets, and ranking influence is shadow-first and bounded.

export const SELECTION_WEIGHTS = {
  indexed: 0.05,
  recommended: 0.15,
  opened: 0.5,
  injected: 0.8,
  cited: 1,
}

export const OUTCOME_SIGNALS = {
  merged: 1,
  "user-accepted": 0.9,
  "tests-passed": 0.7,
  "ci-passed": 0.7,
  "agent-self-report": 0.15,
  "rework-required": -0.6,
  "tests-failed": -0.7,
  "user-rejected": -0.9,
  reverted: -1,
  "row-wrong": -1,
  "row-stale": -0.8,
  "row-irrelevant": -0.4,
}

export function contentHash(text) {
  return createHash("sha256").update(String(text)).digest("hex").slice(0, 16)
}

// Row identity: explicit frontmatter id when present, else the .ctx path.
// The content hash pins evidence to the exact version that was used.
export function rowIdentity(entry) {
  return entry.id || entry.path
}

export function outcomesPath(root) {
  return join(root, ".ctx", ".outcomes", "events.jsonl")
}

export async function readOutcomeEvents(root) {
  const raw = await readOptional(outcomesPath(root))
  if (!raw) return []
  const events = []
  for (const line of raw.toString("utf8").split(/\r?\n/)) {
    if (!line.trim()) continue
    try {
      events.push(JSON.parse(line))
    } catch {
      // A torn line is ignored so one bad append does not hide the rest.
    }
  }
  return events
}

export async function appendOutcomeEvent(root, event, report) {
  const file = outcomesPath(root)
  const current = (await readOptional(file))?.toString("utf8") || ""
  const line = `${JSON.stringify({ at: new Date().toISOString(), ...event })}\n`
  await commitWrite(file, `${current}${line}`, report, ".ctx/.outcomes/events.jsonl")
}

export function newRunId() {
  return `run-${new Date().toISOString().slice(0, 10)}-${randomUUID().slice(0, 8)}`
}

// Automatic selection capture (search results). Unlike explicit outcome
// writes this bypasses the run manifest: a search must not become the
// newest undoable run, and capture failure must never fail the search.
// Append-only, one batched write, no query text stored. Rows already
// recorded for this run at an equal-or-stronger stage are skipped, so
// repeated searches in one run do not inflate the evidence.
export async function captureSelections(root, { runId, selections, existing = [] }) {
  const strongest = new Map()
  for (const event of existing) {
    if (event.type !== "selection" || event.runId !== runId) continue
    const prev = strongest.get(event.rowId)
    if (!prev || SELECTION_WEIGHTS[event.stage] > SELECTION_WEIGHTS[prev]) strongest.set(event.rowId, event.stage)
  }
  const at = new Date().toISOString()
  const lines = []
  for (const { row, stage } of selections) {
    if (!(stage in SELECTION_WEIGHTS)) continue
    const rowId = rowIdentity(row)
    const prev = strongest.get(rowId)
    if (prev && SELECTION_WEIGHTS[prev] >= SELECTION_WEIGHTS[stage]) continue
    strongest.set(rowId, stage)
    lines.push(JSON.stringify({
      at,
      type: "selection",
      runId,
      rowId,
      path: row.path,
      hash: row.hash || null,
      stage,
      source: "search",
    }))
  }
  if (!lines.length) return 0
  const file = outcomesPath(root)
  await mkdir(dirname(file), { recursive: true })
  await appendFile(file, `${lines.join("\n")}\n`, "utf8")
  return lines.length
}

// The run an outcome belongs to when --run is omitted: the most recent
// captured selection run, so `connore search ...` followed later by
// `connore outcome merged` links up without copying IDs. Bounded to
// 24h so a stale search does not absorb an unrelated outcome.
export function latestSelectionRun(events, { now = Date.now(), maxAgeMs = 24 * 60 * 60 * 1000 } = {}) {
  let best = null
  for (const event of events) {
    if (event.type !== "selection" || !event.runId) continue
    const at = Date.parse(event.at || "")
    if (!Number.isFinite(at) || now - at > maxAgeMs || at > now) continue
    if (!best || at >= best.at) best = { runId: event.runId, at }
  }
  return best?.runId || null
}

export async function recordSelection(root, report, { runId, row, stage = "opened" }) {
  if (!(stage in SELECTION_WEIGHTS)) throw new Error(`Unknown selection stage: ${stage}`)
  await appendOutcomeEvent(root, {
    type: "selection",
    runId,
    rowId: rowIdentity(row),
    path: row.path,
    hash: row.hash || null,
    stage,
  }, report)
}

export async function recordOutcome(root, report, { runId, signal, row = null }) {
  if (!(signal in OUTCOME_SIGNALS)) {
    throw new Error(`Unknown outcome signal: ${signal}. Use one of: ${Object.keys(OUTCOME_SIGNALS).join(", ")}`)
  }
  await appendOutcomeEvent(root, {
    type: "outcome",
    runId,
    signal,
    rowId: row ? rowIdentity(row) : null,
    path: row?.path || null,
  }, report)
}

// Weighted association per row. Association, never causation: outcomes
// outrank opinions, cited rows outrank merely indexed ones.
export function evidenceFor(events, rowId) {
  const selections = new Map() // runId -> strongest stage
  const outcomes = []
  for (const event of events) {
    if (event.type === "selection" && event.rowId === rowId) {
      const prev = selections.get(event.runId)
      if (!prev || SELECTION_WEIGHTS[event.stage] > SELECTION_WEIGHTS[prev]) selections.set(event.runId, event.stage)
    }
    if (event.type === "outcome") outcomes.push(event)
  }
  let weighted = 0
  let mass = 0
  const signals = {}
  const runsWithOutcome = new Set()
  for (const outcome of outcomes) {
    const targeted = outcome.rowId === rowId
    const stage = selections.get(outcome.runId)
    if (!targeted && !stage) continue
    const weight = targeted ? 1 : SELECTION_WEIGHTS[stage]
    weighted += OUTCOME_SIGNALS[outcome.signal] * weight
    mass += Math.abs(OUTCOME_SIGNALS[outcome.signal]) * weight
    signals[outcome.signal] = (signals[outcome.signal] || 0) + 1
    runsWithOutcome.add(outcome.runId)
  }
  const runs = runsWithOutcome.size
  return {
    rowId,
    score: mass === 0 ? 0 : weighted / mass,
    runs,
    confidence: Math.min(1, runs / 10),
    signals,
  }
}

export function adjustmentFor(evidence, { maxAdjustment = 0.15, minRuns = 3 } = {}) {
  if (evidence.runs < minRuns) return 0
  const raw = evidence.score * evidence.confidence * maxAdjustment * 2
  return Math.max(-maxAdjustment, Math.min(maxAdjustment, raw))
}

export function explainEvidence(events, row, options = {}) {
  const evidence = evidenceFor(events, rowIdentity(row))
  return {
    rowId: evidence.rowId,
    path: row.path,
    hash: row.hash || null,
    runs: evidence.runs,
    association: Number(evidence.score.toFixed(3)),
    confidence: Number(evidence.confidence.toFixed(2)),
    rankingAdjustment: Number(adjustmentFor(evidence, options).toFixed(3)),
    signals: evidence.signals,
    note: "Association from local outcomes, not proof of causation.",
  }
}

// Reviewable proposals from repeated negative evidence. Never auto-applied:
// acceptance goes through the existing review/backup/undo path.
export function outcomeProposals(events, entries, { threshold = 3 } = {}) {
  const proposals = []
  for (const entry of entries) {
    const evidence = evidenceFor(events, rowIdentity(entry))
    const wrong = (evidence.signals["row-wrong"] || 0) + (evidence.signals["row-stale"] || 0)
    const irrelevant = evidence.signals["row-irrelevant"] || 0
    if (wrong >= threshold) {
      proposals.push({ kind: "review-row", rowId: evidence.rowId, path: entry.path, reason: `${wrong} wrong/stale reports`, status: "proposed" })
    } else if (irrelevant >= threshold) {
      proposals.push({ kind: "retune-triggers", rowId: evidence.rowId, path: entry.path, reason: `${irrelevant} irrelevant selections`, status: "proposed" })
    } else if (evidence.runs >= 5 && evidence.score < -0.4) {
      proposals.push({ kind: "demote-or-split", rowId: evidence.rowId, path: entry.path, reason: `negative association over ${evidence.runs} runs`, status: "proposed" })
    }
  }
  return proposals
}
