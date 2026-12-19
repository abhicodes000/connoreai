export const POINTER = `Before building UI or backend features, read .ctx/INDEX.md and load only the entries relevant to the task. Prefer text specs over opening images. Files under .ctx/skills are ordinary entries. npx connore install writes the folder map and the skill notes. npx connore init copies the curated library into those folders. Do not open .ctx/vault.`

export type Harness = {
  id: string
  name: string
  logo: string
  file: string
  note: string
  command: string
}

export const HARNESSES: Harness[] = [
  {
    id: "claude",
    name: "Claude Code",
    logo: "Claude Code",
    file: "CLAUDE.md",
    note: "Init writes a marked block in CLAUDE.md. --hooks merges a SessionStart command in .claude/settings.json. JSONC files are left untouched.",
    command: "npx connore init --tools claude --hooks",
  },
  {
    id: "cursor",
    name: "Cursor",
    logo: "Cursor",
    file: ".cursor/rules/ctx.mdc",
    note: "A rule with alwaysApply. Plain markdown in that directory is ignored, so the file is mdc.",
    command: "npx connore init --tools cursor",
  },
  {
    id: "codex",
    name: "Codex",
    logo: "Codex",
    file: "AGENTS.md",
    note: "Codex reads AGENTS.md. There is no separate pointer file.",
    command: "npx connore init --tools codex",
  },
  {
    id: "copilot",
    name: "GitHub Copilot",
    logo: "VS Code",
    file: ".github/copilot-instructions.md",
    note: "The block is appended to the project instructions file. Copilot in VS Code reads this file.",
    command: "npx connore init --tools copilot",
  },
  {
    id: "vscode",
    name: "VS Code",
    logo: "VS Code",
    file: ".github/copilot-instructions.md",
    note: "There is no separate VS Code pointer. Copilot in the editor reads .github/copilot-instructions.md, and this command writes that file.",
    command: "npx connore init --tools copilot",
  },
  {
    id: "windsurf",
    name: "Windsurf",
    logo: "Windsurf",
    file: ".windsurf/rules/ctx.md",
    note: "A rule with trigger always_on. That path is the legacy import Windsurf still loads.",
    command: "npx connore init --tools windsurf",
  },
  {
    id: "gemini",
    name: "Gemini CLI",
    logo: "Gemini CLI",
    file: "GEMINI.md",
    note: "The project-root GEMINI.md. The filename can be changed in Gemini’s own config. Init writes the default.",
    command: "npx connore init --tools gemini",
  },
  {
    id: "antigravity",
    name: "Antigravity",
    logo: "Antigravity",
    file: "AGENTS.md and GEMINI.md",
    note: "Antigravity loads AGENTS.md and GEMINI.md from the project. Init writes those two files. It does not write a separate .agents/rules file.",
    command: "npx connore init --tools codex,gemini",
  },
]

export function promptFor(name: string, command: string) {
  return `Set up connore for ${name} in this repo.\n\nRun ${command}\n\n${POINTER}`
}
