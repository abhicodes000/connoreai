import { collectEntries } from "../lib/index.js"
import {
  OUTCOME_SIGNALS,
  explainEvidence,
  latestSelectionRun,
  outcomeProposals,
  readOutcomeEvents,
  recordOutcome,
  rowIdentity,
} from "../lib/outcomes.js"
import { readConfig } from "../lib/config.js"

async function findRow(root, ref) {
  const entries = await collectEntries(root, { includeDrafts: true })
  const row = entries.find((entry) => entry.path === ref || rowIdentity(entry) === ref)
  if (!row) throw new Error(`No context row matches ${ref}. Use a path from connore list.`)
  return { entries, row }
}

// connore outcome <signal> [--row .ctx/mine/file.md] [--run id]
// connore outcomes explain <path>
// connore outcomes proposals
export async function outcome(root, args, flags, report, stdout) {
  const [action, ref] = args
  if (action === "explain") {
    if (!ref) throw Object.assign(new Error("Usage: connore outcomes explain <path>."), { exitCode: 2 })
    const { row } = await findRow(root, ref)
    const { config } = await readConfig(root)
    const result = explainEvidence(await readOutcomeEvents(root), row, config?.outcomes || {})
    if (flags.json) stdout.write(`${JSON.stringify({ ok: true, ...result })}\n`)
    else {
      stdout.write(
        `${result.path}\nruns ${result.runs}  association ${result.association}  confidence ${result.confidence}  adjustment ${result.rankingAdjustment}\n${result.note}\n`,
      )
    }
    return result
  }
  if (action === "proposals") {
    const entries = await collectEntries(root, { includeDrafts: true })
    const proposals = outcomeProposals(await readOutcomeEvents(root), entries)
    if (flags.json) stdout.write(`${JSON.stringify({ ok: true, proposals })}\n`)
    else if (!proposals.length) stdout.write("No outcome proposals.\n")
    else for (const p of proposals) stdout.write(`${p.kind}\t${p.path}\t${p.reason}\n`)
    return { proposals }
  }
  if (!action || !(action in OUTCOME_SIGNALS)) {
    throw Object.assign(
      new Error(`Usage: connore outcome <${Object.keys(OUTCOME_SIGNALS).join("|")}> [--row path] [--run id]`),
      { exitCode: 2 },
    )
  }
  const row = flags.row ? (await findRow(root, flags.row)).row : null
  // Without --run, attach to the most recent captured search run (24h),
  // so search → work → outcome links up without copying run IDs.
  const runId =
    flags.run ||
    latestSelectionRun(await readOutcomeEvents(root)) ||
    `manual-${new Date().toISOString().slice(0, 10)}`
  await recordOutcome(root, report, { runId, signal: action, row })
  return { signal: action, runId, row: row?.path || null }
}
