import { readFile, stat } from "node:fs/promises"
import { basename, join, relative, resolve } from "node:path"
import { readConfig } from "../lib/config.js"
import { readOptional, walkFiles } from "../lib/fs-safe.js"
import { twinStub, today } from "../lib/frontmatter.js"
import { ignoreNames } from "../lib/ignore.js"
import { rebuildIndex } from "../lib/index.js"
import { commitWrite } from "../lib/mutate.js"
import { ctxPath, fromRoot } from "../lib/paths.js"
import { secretHits } from "../lib/secrets.js"

const TYPES = new Set(["design-token", "component", "rule", "screenshot", "flow", "doc"])
const IMAGE = /\.(png|jpe?g|webp|gif|svg)$/i
const CODE = /\.(tsx|jsx|ts|js|mjs|cjs|css)$/i

function defaultType(name) {
  if (IMAGE.test(name)) return "screenshot"
  if (CODE.test(name)) return "component"
  return null
}

async function placeFile(source, target, root, flags, report) {
  const display = fromRoot(root, target)
  const bytes = await readFile(source)
  const hits = secretHits(bytes.toString("utf8"))
  if (hits.length) throw new Error(`Refusing to copy ${display} because it looks like a secret (${hits.join(", ")}).`)
  if (await readOptional(target)) report.add("skipped", display)
  else await commitWrite(target, bytes, report, display)
  const type = flags.type || defaultType(basename(target))
  if (!type || target.endsWith(".md")) return
  const twin = target.replace(/\.[^.]+$/, ".md")
  const twinDisplay = fromRoot(root, twin)
  if (await readOptional(twin)) {
    report.add("skipped", twinDisplay)
    return
  }
  const tags = flags.tags ? flags.tags.split(",").map((tag) => tag.trim()).filter(Boolean) : []
  const body = twinStub({ title: basename(twin, ".md"), type, tags, date: today() })
  await commitWrite(twin, body, report, twinDisplay)
}

export async function add(root, sourceArg, flags, report) {
  if (flags.type && !TYPES.has(flags.type)) throw new Error(`Unknown type "${flags.type}".`)
  if (!(await readOptional(join(root, ".ctx", "INDEX.md"))) && !(await readOptional(join(root, ".ctx", "PROCESS.md")))) {
    throw new Error("No .ctx/ folder. Run connore init first.")
  }
  const source = resolve(root, sourceArg)
  let info
  try {
    info = await stat(source)
  } catch {
    throw new Error(`Cannot read ${sourceArg}.`)
  }
  const mine = ctxPath(root, "mine")
  const ignore = await ignoreNames(root, (await readConfig(root)).config)
  if (info.isDirectory()) {
    const files = await walkFiles(source, ignore)
    for (const file of files) await placeFile(file, join(mine, basename(source), relative(source, file)), root, flags, report)
  } else await placeFile(source, join(mine, basename(source)), root, flags, report)
  await rebuildIndex(root, report, { includeDrafts: flags.includeDrafts })
}
