import { join, sep } from "node:path"
import { exists, readOptional } from "./fs-safe.js"
import { commitWrite } from "./mutate.js"
import { POINTER } from "./paths.js"

const START = "<!-- ctx:start -->"
const END = "<!-- ctx:end -->"
const BLOCK = `${START}\n${POINTER}\n${END}\n`

const FILES = {
  claude: { path: "CLAUDE.md" },
  codex: { path: "AGENTS.md" },
  copilot: { path: join(".github", "copilot-instructions.md") },
  gemini: { path: "GEMINI.md" },
  cursor: {
    path: join(".cursor", "rules", "ctx.mdc"),
    preface: "---\ndescription: Load the project context pack before building\nalwaysApply: true\n---\n\n",
  },
  windsurf: {
    path: join(".windsurf", "rules", "ctx.md"),
    preface: "---\ntrigger: always_on\n---\n\n",
  },
}

export function parseTools(value) {
  if (value === "all") return Object.keys(FILES)
  const names = value.split(",").map((part) => part.trim()).filter(Boolean)
  const unknown = names.filter((name) => !FILES[name])
  if (names.length === 0 || unknown.length) {
    throw new Error(`Unknown tool "${unknown[0] || value}". Use all or ${Object.keys(FILES).join(",")}.`)
  }
  return [...new Set(names)]
}

export async function detectTools(root) {
  const found = []
  if ((await exists(join(root, "CLAUDE.md"))) || (await exists(join(root, ".claude")))) found.push("claude")
  if ((await exists(join(root, ".cursor"))) || (await exists(join(root, ".cursorrules")))) found.push("cursor")
  if ((await exists(join(root, ".codex"))) || (await exists(join(root, "AGENTS.md")))) found.push("codex")
  if (await exists(join(root, ".github", "copilot-instructions.md"))) found.push("copilot")
  if ((await exists(join(root, ".windsurf"))) || (await exists(join(root, ".windsurfrules")))) found.push("windsurf")
  if ((await exists(join(root, "GEMINI.md"))) || (await exists(join(root, ".gemini")))) found.push("gemini")
  return found
}

export function pointerTargets(root, tools) {
  return tools.map((tool) => ({
    tool,
    file: join(root, FILES[tool].path),
    relative: FILES[tool].path.split(sep).join("/"),
    preface: FILES[tool].preface || "",
  }))
}

export async function patchPointer(file, preface, report, relative) {
  const current = await readOptional(file)
  const text = current ? current.toString("utf8") : null
  let next
  if (text === null) next = `${preface}${BLOCK}`
  else if (text.includes(START) && text.includes(END)) next = text.replace(new RegExp(`${START}[\\s\\S]*?${END}\\n?`), BLOCK)
  else if (text.includes(START) || text.includes(END)) {
    throw new Error(`${relative} has a broken ctx marker. Fix the file by hand, then run init again.`)
  } else next = `${text.replace(/\s*$/, "\n\n")}${BLOCK}`

  if (text === next) {
    report.add("skipped", relative)
    return
  }
  await commitWrite(file, next, report, relative)
}

export async function patchTools(root, tools, report) {
  for (const target of pointerTargets(root, tools)) {
    await patchPointer(target.file, target.preface, report, target.relative)
  }
}
