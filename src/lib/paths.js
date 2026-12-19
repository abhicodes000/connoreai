import { dirname, join, relative, resolve, sep } from "node:path"
import { fileURLToPath } from "node:url"

export const packRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..")

export const TOOLS = ["claude", "cursor", "codex", "copilot", "windsurf", "gemini"]

export const POINTER =
  "Before building UI or backend features, read .ctx/INDEX.md and load only the entries relevant to the task. Prefer text specs over opening images. Before new work, read .ctx/START.md and .ctx/routes.md. The folder architecture and entry links are in .ctx/GRAPH.md. Files under .ctx/skills/ are ordinary entries. When a moment matches a file in .ctx/prompts/, run that command. Record a decision with connore log. Edit user entries with connore edit under mine/. Do not open .ctx/vault."

export function toPosix(filePath) {
  return filePath.split(sep).join("/")
}

export function fromRoot(root, filePath) {
  return toPosix(relative(root, filePath))
}

export function ctxPath(root, ...parts) {
  return resolve(root, ".ctx", ...parts)
}

export function absFromPosix(root, posixPath) {
  return join(root, ...posixPath.split("/"))
}
