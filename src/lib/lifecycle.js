import { join } from "node:path"
import { readFile } from "node:fs/promises"
import { readOptional, walkFiles } from "./fs-safe.js"
import { parseFrontmatter } from "./frontmatter.js"
import { changedFiles, readGitSignals } from "./gitlog.js"
import { listSequences, readSequence } from "./sequences.js"
import { listShelves, readShelf } from "./shelves.js"
import { listCatalogs, readCatalog } from "./catalogs.js"
import { buildGraph, RELATIONSHIP_TYPES } from "./graph.js"
import { ctxPath } from "./paths.js"

export const CHANGE_STATUS = {
  CHANGED: "changed",
  ADDED: "added",
  REMOVED: "removed",
  POTENTIALLY_AFFECTED: "potentially-affected",
  UNVERIFIED: "unverified",
}

export async function detectChanges(root) {
  const files = await changedFiles(root)
  const gitSignals = await readGitSignals(root)
  const result = {
    changed: [],
    added: [],
    removed: [],
    potentiallyAffected: [],
    unverified: [],
    signals: gitSignals,
  }
  for (const file of files) {
    const exists = await readOptional(join(root, file))
    if (exists) {
      // Check if it's a new file or modified
      result.changed.push({ file, status: CHANGE_STATUS.CHANGED })
    } else {
      result.removed.push({ file, status: CHANGE_STATUS.REMOVED })
    }
  }
  // Potentially affected context entries
  try {
    const built = await buildGraph(root)
    for (const edge of built.broken) {
      result.potentiallyAffected.push({
        file: edge,
        status: CHANGE_STATUS.POTENTIALLY_AFFECTED,
      })
    }
  } catch {
    // graph may not exist yet
  }
  return result
}

export async function validateSequences(root) {
  const issues = []
  const names = await listSequences(root)
  for (const name of names) {
    try {
      const seq = await readSequence(root, name)
      if (!seq.definition) {
        issues.push({ file: `sequences/${name}/sequence.md`, severity: "error", message: "Missing sequence definition." })
      }
      if (!seq.stages.length) {
        issues.push({ file: `sequences/${name}/sequence.md`, severity: "warning", message: "Sequence has no stages." })
      }
      for (const stage of seq.stages) {
        if (!stage.title) {
          issues.push({ file: `sequences/${name}/${stage.file}`, severity: "error", message: "Stage missing title." })
        }
        const deps = Array.isArray(stage.depends_on) ? stage.depends_on : []
        for (const dep of deps) {
          const target = seq.stages.find((s) => Number(s.stage) === Number(dep))
          if (!target && !Number.isNaN(Number(dep))) {
            issues.push({ file: `sequences/${name}/${stage.file}`, severity: "error", message: `Stage depends on missing stage ${dep}.` })
          }
        }
      }
    } catch (error) {
      issues.push({ file: `sequences/${name}`, severity: "error", message: error.message })
    }
  }
  return issues
}

export async function validateShelves(root) {
  const issues = []
  const names = await listShelves(root)
  for (const name of names) {
    try {
      const shelf = await readShelf(root, name)
      if (!shelf.definition) {
        issues.push({ file: `shelves/${name}/shelf.md`, severity: "error", message: "Missing shelf definition." })
      }
      if (shelf.records.length === 0) {
        issues.push({ file: `shelves/${name}/shelf.md`, severity: "info", message: "Shelf has no records." })
      }
      for (const record of shelf.records) {
        if (!record.title) {
          issues.push({ file: `shelves/${name}/${record.file}`, severity: "error", message: "Record missing title." })
        }
        if (!record.status) {
          issues.push({ file: `shelves/${name}/${record.file}`, severity: "warning", message: "Record missing status." })
        }
      }
    } catch (error) {
      issues.push({ file: `shelves/${name}`, severity: "error", message: error.message })
    }
  }
  return issues
}

export async function validateCatalogs(root) {
  const issues = []
  const names = await listCatalogs(root)
  for (const name of names) {
    try {
      const cat = await readCatalog(root, name)
      // Check for entries referencing non-existent files
      const entryRegex = /### (.+)\n\n- Path: (.+)\n- When: (.+)\n- Relationship: (.+)\n- Generated: (.+)\n- Description: (.+)/g
      let match
      while ((match = entryRegex.exec(cat.body)) !== null) {
        const path = match[2].trim()
        if (path) {
          const full = join(root, path)
          const exists = await readOptional(full)
          if (!exists) {
            issues.push({ file: `catalogs/${name}.md`, severity: "warning", message: `Catalog entry "${match[1]}" references missing file: ${path}` })
          }
        }
      }
    } catch (error) {
      issues.push({ file: `catalogs/${name}.md`, severity: "error", message: error.message })
    }
  }
  return issues
}

export async function validateGraph(root) {
  const issues = []
  try {
    const built = await buildGraph(root)
    for (const broken of built.broken) {
      issues.push({ file: "GRAPH.md", severity: "error", message: broken })
    }
    for (const unconnected of built.unconnected) {
      issues.push({ file: unconnected, severity: "info", message: "Entry is not linked to any other entry." })
    }
  } catch (error) {
    issues.push({ file: "GRAPH.md", severity: "error", message: error.message })
  }
  return issues
}

export async function validateMetadata(root) {
  const issues = []
  for (const dir of ["library", "mine", "memory"]) {
    const base = ctxPath(root, dir)
    try {
      for (const file of await walkFiles(base)) {
        if (!file.endsWith(".md")) continue
        const text = await readFile(file, "utf8")
        const data = parseFrontmatter(text)
        if (!data) {
          issues.push({ file: file.replace(root + "\\", "").replace(/\\/g, "/"), severity: "warning", message: "Missing frontmatter." })
          continue
        }
        if (!data.title) {
          issues.push({ file: file.replace(root + "\\", "").replace(/\\/g, "/"), severity: "warning", message: "Missing title in frontmatter." })
        }
        if (!data.type) {
          issues.push({ file: file.replace(root + "\\", "").replace(/\\/g, "/"), severity: "info", message: "Missing type in frontmatter." })
        }
      }
    } catch {
      // directory may not exist
    }
  }
  return issues
}

export async function validateAll(root) {
  const [seqIssues, shelfIssues, catalogIssues, graphIssues, metaIssues] = await Promise.all([
    validateSequences(root),
    validateShelves(root),
    validateCatalogs(root),
    validateGraph(root),
    validateMetadata(root),
  ])
  const all = [...seqIssues, ...shelfIssues, ...catalogIssues, ...graphIssues, ...metaIssues]
  const errors = all.filter((i) => i.severity === "error")
  const warnings = all.filter((i) => i.severity === "warning")
  const infos = all.filter((i) => i.severity === "info")
  return { issues: all, errors, warnings, infos, total: all.length }
}

export function formatHealthReport(result, json = false) {
  if (json) {
    return JSON.stringify({
      ok: result.errors.length === 0,
      errors: result.errors,
      warnings: result.warnings,
      infos: result.infos,
      total: result.total,
    }, null, 2)
  }
  const lines = []
  lines.push(`Context Health: ${result.errors.length} errors, ${result.warnings.length} warnings, ${result.infos.length} info`)
  lines.push("")
  for (const issue of result.errors) {
    lines.push(`ERROR: ${issue.file} - ${issue.message}`)
  }
  for (const issue of result.warnings) {
    lines.push(`WARN:  ${issue.file} - ${issue.message}`)
  }
  for (const issue of result.infos) {
    lines.push(`INFO:  ${issue.file} - ${issue.message}`)
  }
  if (result.total === 0) {
    lines.push("No issues found.")
  }
  return lines.join("\n")
}

export async function generateHandoffPackage(root, note = "") {
  // Collect project identity, progress, decisions, files changed, context refs
  const pkg = {
    generatedAt: new Date().toISOString(),
    note,
    sequences: [],
    shelves: [],
    catalogs: [],
    changedFiles: [],
    graphSummary: null,
  }
  try {
    const names = await listSequences(root)
    for (const name of names) {
      const seq = await readSequence(root, name)
      pkg.sequences.push({
        name,
        stages: seq.stages.map((s) => ({ stage: s.stage, title: s.title, status: s.status })),
      })
    }
  } catch {}
  try {
    const names = await listShelves(root)
    for (const name of names) {
      const shelf = await readShelf(root, name)
      pkg.shelves.push({ name, recordCount: shelf.records.length })
    }
  } catch {}
  try {
    const names = await listCatalogs(root)
    for (const name of names) {
      pkg.catalogs.push(name)
    }
  } catch {}
  try {
    pkg.changedFiles = await changedFiles(root)
  } catch {}
  try {
    const built = await buildGraph(root)
    pkg.graphSummary = { entries: built.nodes.length, edges: built.edges.length, broken: built.broken.length }
  } catch {}
  return pkg
}

export async function generateFreshAgentPackage(root, taskDescription = "") {
  const pkg = await generateHandoffPackage(root, taskDescription)
  const validation = await validateAll(root)
  return {
    ...pkg,
    taskDescription,
    contextHealth: {
      errors: validation.errors.length,
      warnings: validation.warnings.length,
      infos: validation.infos.length,
    },
    evaluationInstructions: [
      "1. Read .ctx/START.md and .ctx/INDEX.md",
      "2. Identify relevant context entries for the task",
      "3. Check .ctx/GRAPH.md for relationships",
      "4. Review sequences, shelves, and catalogs",
      "5. Verify all references resolve",
      "6. Report missing or misleading context",
    ],
  }
}
