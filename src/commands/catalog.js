import { join } from "node:path"
import { readOptional } from "../lib/fs-safe.js"
import { GROUPS, countGroup } from "../lib/catalog.js"
import {
  listCatalogs,
  readCatalog,
  createCatalog,
  addCatalogEntry,
} from "../lib/catalogs.js"

export async function catalog(root, args, flags, stdout, report) {
  if (!(await readOptional(join(root, ".ctx", "PROCESS.md")))) throw new Error("No .ctx/ folder. Run connore init first.")

  const [sub, ...rest] = args || []

  if (sub === "list") {
    const names = await listCatalogs(root)
    if (flags.json) {
      stdout.write(`${JSON.stringify({ ok: true, catalogs: names })}\n`)
      return
    }
    if (names.length === 0) {
      stdout.write("No catalogs.\n")
      return
    }
    for (const name of names) stdout.write(`${name}\n`)
    return
  }

  if (sub === "show") {
    const name = rest[0]
    if (!name) throw new Error('Usage: connore catalog show <name>.')
    const cat = await readCatalog(root, name)
    if (flags.json) {
      stdout.write(`${JSON.stringify({ ok: true, ...cat }, null, 2)}\n`)
      return
    }
    stdout.write(`# Catalog: ${cat.name}\n`)
    stdout.write(`Description: ${cat.description || ""}\n`)
    stdout.write(`\n${cat.body || ""}\n`)
    return
  }

  if (sub === "create") {
    const name = rest[0]
    if (!name) throw new Error('Usage: connore catalog create <name> [--description text].')
    const result = await createCatalog(root, name, flags.description, report, {
      dryRun: flags.dryRun,
    })
    report.print(stdout)
    return
  }

  if (sub === "add") {
    const catalogName = rest[0]
    const entryId = rest[1]
    const path = rest[2]
    if (!catalogName || !entryId || !path) {
      throw new Error('Usage: connore catalog add <catalog> <id> <path> [--when text] [--relationship text] [--description text].')
    }
    const result = await addCatalogEntry(
      root,
      catalogName,
      entryId,
      {
        path,
        when: flags.when,
        relationship: flags.relationship || "related_to",
        description: flags.description,
        generated: flags.generated === true,
      },
      report,
      { dryRun: flags.dryRun }
    )
    report.print(stdout)
    return
  }

  // Default: existing group counting behavior
  const groups = []
  for (const group of GROUPS) {
    const count = await countGroup(root, group.id)
    groups.push({ ...group, count, met: count >= group.target })
  }
  const started = groups.filter((group) => group.count > 0).length
  if (flags.json) {
    stdout.write(`${JSON.stringify({ ok: true, started, total: groups.length, groups })}\n`)
    return
  }
  stdout.write(`${started}/${groups.length} groups started\n`)
  for (const group of groups) {
    stdout.write(`${group.count}/${group.target}\t${group.label}\t.ctx/mine/catalog/${group.id}\n`)
  }
}
