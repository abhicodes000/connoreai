import { join } from "node:path"
import { readOptional } from "../lib/fs-safe.js"
import { validateAll, formatHealthReport, detectChanges } from "../lib/lifecycle.js"

export async function health(root, args, flags, stdout, report) {
  if (!(await readOptional(join(root, ".ctx", "PROCESS.md")))) throw new Error("No .ctx/ folder. Run connore init first.")

  const sub = args[0]

  if (sub === "changes") {
    const result = await detectChanges(root)
    if (flags.json) {
      stdout.write(`${JSON.stringify({ ok: true, ...result })}\n`)
    } else {
      stdout.write(`Changed: ${result.changed.length}\n`)
      stdout.write(`Added: ${result.added.length}\n`)
      stdout.write(`Removed: ${result.removed.length}\n`)
      stdout.write(`Potentially affected: ${result.potentiallyAffected.length}\n`)
      stdout.write(`Unverified: ${result.unverified.length}\n`)
    }
    return
  }

  if (sub === "handoff-package") {
    const { generateHandoffPackage } = await import("../lib/lifecycle.js")
    const note = args.slice(1).join(" ")
    const pkg = await generateHandoffPackage(root, note)
    if (flags.json) {
      stdout.write(`${JSON.stringify({ ok: true, ...pkg })}\n`)
    } else {
      stdout.write(`Handoff package generated at ${pkg.generatedAt}\n`)
      stdout.write(`Sequences: ${pkg.sequences.length}\n`)
      stdout.write(`Shelves: ${pkg.shelves.length}\n`)
      stdout.write(`Catalogs: ${pkg.catalogs.length}\n`)
      stdout.write(`Changed files: ${pkg.changedFiles.length}\n`)
    }
    return
  }

  if (sub === "fresh-agent") {
    const { generateFreshAgentPackage } = await import("../lib/lifecycle.js")
    const task = args.slice(1).join(" ")
    const pkg = await generateFreshAgentPackage(root, task)
    if (flags.json) {
      stdout.write(`${JSON.stringify({ ok: true, ...pkg })}\n`)
    } else {
      stdout.write(`Fresh-agent package generated.\n`)
      stdout.write(`Context health: ${pkg.contextHealth.errors} errors, ${pkg.contextHealth.warnings} warnings\n`)
      stdout.write(`Evaluation instructions:\n`)
      for (const instr of pkg.evaluationInstructions) stdout.write(`  ${instr}\n`)
    }
    return
  }

  const result = await validateAll(root)
  stdout.write(formatHealthReport(result, flags.json))
  if (!flags.json) stdout.write("\n")
  return result.errors.length ? 1 : 0
}
