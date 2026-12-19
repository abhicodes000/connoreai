import { mkdir, readFile } from "node:fs/promises"
import { join, relative } from "node:path"
import { installHook } from "./hook.js"
import { ensureConfig } from "../lib/config.js"
import { ensureLocalIgnores } from "../lib/ignore.js"
import { readOptional, walkFiles } from "../lib/fs-safe.js"
import { collectEntries, rebuildIndex } from "../lib/index.js"
import { ensurePrompts } from "../lib/prompts.js"
import { ensureSkills } from "../lib/skills.js"
import { renderRoutes } from "../lib/routes.js"
import { commitWrite } from "../lib/mutate.js"
import { packRoot, toPosix } from "../lib/paths.js"
import { packDir } from "../lib/packs.js"
import { detectTools, parseTools, patchTools } from "../lib/pointers.js"
import { saveGraph } from "../lib/graph.js"
import { syncTree } from "../lib/sync.js"
import { analyzeProject } from "../lib/analyze.js"
import { generateArchitecture, findExistingArchitecture } from "../lib/structure.js"

export const PROCESS_MD = `---
title: Process the inbox
type: doc
tags: [inbox]
source: library
updated: 2026-11-19
description: How an agent turns raw inbox files into entries under mine/.
---

# Process the inbox

When asked to process \`.ctx/inbox\`, write only inside \`.ctx/\`.

1. List the inbox files before moving anything.
2. Copy each finished entry into \`.ctx/mine/\`. Do not edit \`.ctx/library/\`.
3. Every image or code file needs a same-name \`.md\` twin. Frontmatter: title, type, tags, source: user, updated, description.
4. Spec the twin in concrete terms: hex colors, font and size, spacing, radius, shadow, animation, and components. Mark anything you cannot see as TODO.
5. Leave the raw file in \`inbox/\` until the twin exists, then you may remove that inbox file.
6. Rebuild the index with \`connore index\`.
7. On later tasks, read \`INDEX.md\` and open only the relevant rows. Prefer the text spec over the image.
`

const VAULT_README = `# Vault

Put secrets and local credentials here. connore does not index this folder, copy it into a pack, or send it to a provider.
`

async function writeNew(file, contents, display, report) {
  if (await readOptional(file)) {
    report.add("skipped", display)
    return
  }
  await commitWrite(file, contents, report, display)
}

async function libraryFolders(root, report) {
  const source = await packDir("knowledge")
  const dirs = new Set()
  for (const file of await walkFiles(source)) {
    const rel = toPosix(relative(source, file))
    if (rel.startsWith("catalog/")) continue
    const slash = rel.lastIndexOf("/")
    if (slash === -1) continue
    const dir = rel.slice(0, slash)
    const parts = dir.split("/")
    for (let index = 1; index <= parts.length; index += 1) dirs.add(parts.slice(0, index).join("/"))
  }
  const sorted = [...dirs].sort()
  if (!report.dryRun) {
    for (const dir of sorted) await mkdir(join(root, ".ctx", "library", dir), { recursive: true })
  }
  const map = `---
title: Library map
type: doc
tags: [library, map]
source: library
updated: 2026-12-07
description: Folder map of the context database. Curated files arrive with connore init.
---

# Library map

These folders are the context database. Skill notes are already under \`.ctx/skills/\`. \`connore init\` copies the curated library into the folders below. Open a folder only when the task matches it.

${sorted.map((dir) => `- \`${dir}/\``).join("\n")}
`
  await writeNew(join(root, ".ctx", "library", "MAP.md"), map, ".ctx/library/MAP.md", report)
}

function toolsFor(flags, detected) {
  if (flags.tools) return parseTools(flags.tools)
  return detected.length ? detected : ["claude", "codex"]
}

async function prepare(root, flags, report) {
  const detected = await detectTools(root)
  const tools = toolsFor(flags, detected)
  await libraryFolders(root, report)
  await writeNew(join(root, ".ctx", "inbox", ".gitkeep"), "", ".ctx/inbox/.gitkeep", report)
  await writeNew(join(root, ".ctx", "mine", ".gitkeep"), "", ".ctx/mine/.gitkeep", report)
  await writeNew(join(root, ".ctx", "vault", "README.md"), VAULT_README, ".ctx/vault/README.md", report)
  await ensureConfig(root, report, tools, { replaceTools: Boolean(flags.tools) })
  await writeNew(join(root, ".ctx", "PROCESS.md"), PROCESS_MD, ".ctx/PROCESS.md", report)
  await writeNew(join(root, ".ctx", "START.md"), await readFile(join(packRoot, "packs", "base", "planning", "START.md")), ".ctx/START.md", report)
  await ensureLocalIgnores(root, report)
  await patchTools(root, tools, report)
  if (flags.hooks) await installHook(root, report)
  await ensurePrompts(root, report)
  await ensureSkills(root, report)
  await saveGraph(root, report, { includeDrafts: flags.includeDrafts })
  await rebuildIndex(root, report, { includeDrafts: flags.includeDrafts })
  const entries = await collectEntries(root, { includeDrafts: flags.includeDrafts })
  await writeNew(join(root, ".ctx", "routes.md"), renderRoutes(entries.map((entry) => entry.path)), ".ctx/routes.md", report)
}

export async function install(root, flags, report) {
  await prepare(root, flags, report)
}

export async function init(root, flags, report) {
  await prepare(root, flags, report)
  const pack = flags.pack || "knowledge"
  const source = await packDir(pack)
  await syncTree(source, join(root, ".ctx", "library"), root, {
    overwrite: false,
    report,
    includeDrafts: flags.includeDrafts,
  })
  const tools = toolsFor(flags, await detectTools(root))
  await ensureConfig(root, report, tools, { replaceTools: Boolean(flags.tools), pack })
  await saveGraph(root, report, { includeDrafts: flags.includeDrafts })
  await rebuildIndex(root, report, { includeDrafts: flags.includeDrafts })
  const entries = await collectEntries(root, { includeDrafts: flags.includeDrafts })
  await commitWrite(join(root, ".ctx", "routes.md"), renderRoutes(entries.map((entry) => entry.path)), report, ".ctx/routes.md")

  if (flags.analyze) {
    const analysis = await analyzeProject(root, { includeDrafts: flags.includeDrafts })
    const existing = await findExistingArchitecture(root)
    if (existing.length) {
      for (const rel of existing) {
        report.add("skipped", `.ctx/mine/${rel}`)
      }
    }
    await generateArchitecture(root, analysis, report, {
      dryRun: flags.dryRun,
      overwrite: false,
    })
    await rebuildIndex(root, report, { includeDrafts: flags.includeDrafts })
  }
}
