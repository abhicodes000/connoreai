import { execFile } from "node:child_process"
import { promisify } from "node:util"

const exec = promisify(execFile)

export function signalsFromGitLog(text) {
  const commits = []
  let current = null
  for (const line of String(text || "").split(/\r?\n/)) {
    if (!line.trim()) {
      if (current) commits.push(current)
      current = null
      continue
    }
    if (!current) {
      const [hash, date, ...rest] = line.split("\t")
      current = { hash, date, subject: rest.join("\t"), files: [] }
    } else current.files.push(line.trim())
  }
  if (current) commits.push(current)

  const signals = []
  const seen = new Map()
  for (const commit of commits.reverse()) {
    const when = Date.parse(commit.date)
    if (/^revert\b/i.test(commit.subject)) {
      signals.push({
        at: commit.date,
        kind: "failure",
        text: commit.subject,
        files: commit.files,
        source: "git",
      })
    }
    if (!/^fix\b/i.test(commit.subject)) {
      for (const file of commit.files) seen.set(file, when)
      continue
    }
    for (const file of commit.files) {
      const earlier = seen.get(file)
      if (Number.isFinite(earlier) && Number.isFinite(when) && Math.abs(when - earlier) <= 24 * 60 * 60 * 1000) {
        signals.push({
          at: commit.date,
          kind: "fix",
          text: `fix after a recent change in ${file}`,
          files: [file],
          source: "git",
        })
      }
    }
  }
  return signals
}

export async function readGitSignals(root) {
  try {
    const { stdout } = await exec("git", ["-C", root, "log", "-n", "80", "--pretty=format:%H%x09%cI%x09%s", "--name-only"], {
      timeout: 5000,
      windowsHide: true,
    })
    return signalsFromGitLog(stdout)
  } catch {
    return []
  }
}

export async function changedFiles(root) {
  try {
    const unstaged = await exec("git", ["-C", root, "diff", "--name-only", "HEAD"], { timeout: 5000, windowsHide: true })
    const staged = await exec("git", ["-C", root, "diff", "--name-only", "--cached"], { timeout: 5000, windowsHide: true })
    return [...new Set(`${unstaged.stdout}\n${staged.stdout}`.split(/\r?\n/).map((line) => line.trim()).filter(Boolean))]
  } catch {
    return []
  }
}
