import { readdir } from "node:fs/promises"
import { join } from "node:path"

export const GROUPS = [
  { id: "screenshots", label: "UI screenshots", target: 20 },
  { id: "pages", label: "Complete page references", target: 5 },
  { id: "tokens", label: "Design token system", target: 1 },
  { id: "rules", label: "Design rules", target: 10 },
  { id: "components", label: "Component notes", target: 15 },
  { id: "motion", label: "Motion notes", target: 10 },
  { id: "custom", label: "Custom components", target: 5 },
  { id: "golden", label: "Golden projects", target: 3 },
  { id: "blueprints", label: "Page blueprints", target: 5 },
  { id: "patterns", label: "Frontend patterns", target: 5 },
  { id: "architecture", label: "Backend architecture", target: 3 },
  { id: "schemas", label: "Database schemas", target: 5 },
  { id: "api", label: "API examples", target: 5 },
  { id: "auth", label: "Authentication workflows", target: 3 },
  { id: "docs", label: "Versioned documentation sets", target: 5 },
  { id: "coding-rules", label: "Coding rules", target: 10 },
  { id: "skills", label: "Agent skills", target: 5 },
]

export async function countGroup(root, id) {
  try {
    const names = await readdir(join(root, ".ctx", "mine", "catalog", id))
    return names.filter((name) => name.endsWith(".md")).length
  } catch (error) {
    if (error.code === "ENOENT") return 0
    throw error
  }
}
