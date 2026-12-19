import { join } from "node:path"
import { readOptional } from "../lib/fs-safe.js"
import {
  listShelves,
  readShelf,
  createShelf,
  addRecord,
  updateRecordStatus,
} from "../lib/shelves.js"
import { rebuildIndex } from "../lib/index.js"

export async function shelf(root, args, flags, report, stdout) {
  if (!(await readOptional(join(root, ".ctx", "PROCESS.md")))) {
    throw new Error("No .ctx/ folder. Run connore init first.")
  }

  const [sub, ...rest] = args

  if (sub === "list") {
    const names = await listShelves(root)
    if (flags.json) {
      stdout.write(`${JSON.stringify({ ok: true, shelves: names })}\n`)
      return
    }
    if (names.length === 0) {
      stdout.write("No shelves.\n")
      return
    }
    for (const name of names) stdout.write(`${name}\n`)
    return
  }

  if (sub === "show") {
    const name = rest[0]
    if (!name) throw new Error('Usage: connore shelf show <name>.')
    const shelf = await readShelf(root, name)
    if (flags.json) {
      stdout.write(`${JSON.stringify({ ok: true, ...shelf }, null, 2)}\n`)
      return
    }
    stdout.write(`# Shelf: ${shelf.name}\n`)
    if (shelf.definition) {
      stdout.write(`\nSchema: ${shelf.definition.schema || "generic"}\n`)
      stdout.write(`Records: ${shelf.definition.record_count || 0}\n`)
      stdout.write(`Description: ${shelf.definition.description || ""}\n`)
    }
    if (shelf.records.length === 0) {
      stdout.write("\nNo records.\n")
      return
    }
    stdout.write("\n## Records\n")
    for (const record of shelf.records) {
      stdout.write(`\n### ${record.title} (${record.id})\n`)
      stdout.write(`Status: ${record.status}\n`)
      if (record.description) stdout.write(`Description: ${record.description}\n`)
      if (record.body) stdout.write(`\n${record.body}\n`)
    }
    return
  }

  if (sub === "create") {
    const name = rest[0]
    if (!name) throw new Error('Usage: connore shelf create <name> [--schema text].')
    const result = await createShelf(root, name, flags.schema, report, {
      dryRun: flags.dryRun,
    })
    report.print(stdout)
    return
  }

  if (sub === "add-record") {
    const name = rest[0]
    const id = rest[1]
    const title = rest.slice(2).join(" ")
    if (!name || !id) {
      throw new Error('Usage: connore shelf add-record <name> <id> <title> [--description text] [--status text].')
    }
    const result = await addRecord(
      root,
      name,
      id,
      {
        title,
        description: flags.description,
        status: flags.status || "draft",
        body: flags.body,
      },
      report,
      { dryRun: flags.dryRun }
    )
    report.print(stdout)
    await rebuildIndex(root, report, { includeDrafts: flags.includeDrafts })
    return
  }

  if (sub === "status") {
    const name = rest[0]
    const id = rest[1]
    const status = rest[2]
    if (!name || !id || !status) {
      throw new Error('Usage: connore shelf status <name> <id> <status>.')
    }
    const result = await updateRecordStatus(
      root,
      name,
      id,
      status,
      report,
      { dryRun: flags.dryRun }
    )
    report.print(stdout)
    return
  }

  throw new Error(
    'Usage: connore shelf [create|add-record|status|list|show] ...'
  )
}
