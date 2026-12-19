import { join } from "node:path"
import { readOptional } from "../lib/fs-safe.js"
import {
  listSequences,
  readSequence,
  createSequence,
  addStage,
  updateStageStatus,
} from "../lib/sequences.js"
import { rebuildIndex } from "../lib/index.js"

export async function sequence(root, args, flags, report, stdout) {
  if (!(await readOptional(join(root, ".ctx", "PROCESS.md")))) {
    throw new Error("No .ctx/ folder. Run connore init first.")
  }

  const [sub, ...rest] = args

  if (sub === "list") {
    const names = await listSequences(root)
    if (flags.json) {
      stdout.write(`${JSON.stringify({ ok: true, sequences: names })}\n`)
      return
    }
    if (names.length === 0) {
      stdout.write("No sequences.\n")
      return
    }
    for (const name of names) stdout.write(`${name}\n`)
    return
  }

  if (sub === "show") {
    const name = rest[0]
    if (!name) throw new Error('Usage: connore sequence show <name>.')
    const seq = await readSequence(root, name)
    if (flags.json) {
      stdout.write(`${JSON.stringify({ ok: true, ...seq }, null, 2)}\n`)
      return
    }
    stdout.write(`# Sequence: ${seq.name}\n`)
    if (seq.definition) {
      stdout.write(`\nDescription: ${seq.definition.description || ""}\n`)
      stdout.write(`Stages: ${seq.definition.stages || 0}\n`)
      stdout.write(`Current stage: ${seq.definition.current_stage || 0}\n`)
    }
    if (seq.stages.length === 0) {
      stdout.write("\nNo stages.\n")
      return
    }
    stdout.write("\n## Stages\n")
    for (const stage of seq.stages) {
      stdout.write(`\n### Stage ${stage.stage}: ${stage.title}\n`)
      stdout.write(`Status: ${stage.status}\n`)
      if (stage.depends_on && stage.depends_on.length) {
        stdout.write(`Depends on: ${stage.depends_on.join(", ")}\n`)
      }
      if (stage.body) stdout.write(`\n${stage.body}\n`)
    }
    return
  }

  if (sub === "create") {
    const name = rest[0]
    if (!name) throw new Error('Usage: connore sequence create <name> [--description text].')
    const result = await createSequence(root, name, flags.description, report, {
      dryRun: flags.dryRun,
    })
    report.print(stdout)
    return
  }

  if (sub === "add-stage") {
    const name = rest[0]
    const number = Number(rest[1])
    const title = rest.slice(2).join(" ")
    if (!name || !number || !title) {
      throw new Error('Usage: connore sequence add-stage <name> <number> <title> [--instructions text].')
    }
    const result = await addStage(
      root,
      name,
      number,
      title,
      flags.instructions,
      report,
      { dryRun: flags.dryRun }
    )
    report.print(stdout)
    await rebuildIndex(root, report, { includeDrafts: flags.includeDrafts })
    return
  }

  if (sub === "status") {
    const name = rest[0]
    const number = Number(rest[1])
    const status = rest[2]
    if (!name || !Number.isInteger(number) || !status) {
      throw new Error('Usage: connore sequence status <name> <stage> <status>.')
    }
    const result = await updateStageStatus(
      root,
      name,
      number,
      status,
      report,
      { dryRun: flags.dryRun }
    )
    report.print(stdout)
    return
  }

  throw new Error(
    'Usage: connore sequence [create|add-stage|status|list|show] ...'
  )
}
