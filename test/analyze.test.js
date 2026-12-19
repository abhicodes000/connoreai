import assert from "node:assert/strict"
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"
import { run } from "../src/cli.js"
import { readOptional } from "../src/lib/fs-safe.js"
import { analyzeProject } from "../src/lib/analyze.js"
import { findExistingArchitecture, generateArchitecture } from "../src/lib/structure.js"

async function project() {
  return mkdtemp(join(tmpdir(), "connore-analyze-"))
}

async function exec(cwd, args, extra = {}) {
  let out = ""
  let err = ""
  const code = await run(args, {
    cwd,
    ...extra,
    stdout: { write(chunk) { out += chunk } },
    stderr: { write(chunk) { err += chunk } },
  })
  return { code, out, err }
}

async function writePkg(dir, pkg) {
  await writeFile(join(dir, "package.json"), JSON.stringify(pkg, null, 2))
}

async function writeFiles(dir, files) {
  for (const [rel, content] of Object.entries(files)) {
    const full = join(dir, rel)
    await mkdir(join(dir, ...rel.split("/").slice(0, -1)), { recursive: true })
    await writeFile(full, content)
  }
}

// ---------------------------------------------------------------------------
// analyzeProject unit tests
// ---------------------------------------------------------------------------

test("analyzeProject detects a Next.js app", async () => {
  const dir = await project()
  try {
    await writePkg(dir, {
      name: "my-app",
      version: "1.0.0",
      dependencies: { next: "14.0.0", react: "18.0.0" },
    })
    await mkdir(join(dir, "app"), { recursive: true })
    await writeFile(join(dir, "app", "page.tsx"), "export default function Page() { return null }")
    await writeFile(join(dir, "next.config.js"), "module.exports = {}")

    const analysis = await analyzeProject(dir)
    assert.equal(analysis.projectType, "nextjs-fullstack")
    assert.ok(analysis.languages.some((l) => l.name === "JavaScript/TypeScript" && l.verified))
    assert.ok(analysis.frameworks.some((f) => f.name === "Next.js" && f.verified))
    assert.ok(analysis.frameworks.some((f) => f.name === "React" && f.verified))
    assert.ok(analysis.dependencies.verified)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("analyzeProject detects a React app with Vite", async () => {
  const dir = await project()
  try {
    await writePkg(dir, {
      name: "my-react-app",
      dependencies: { react: "18.0.0" },
      devDependencies: { vite: "5.0.0" },
    })
    await mkdir(join(dir, "src"), { recursive: true })
    await writeFile(join(dir, "vite.config.js"), "export default {}")
    await writeFile(join(dir, "src", "App.jsx"), "export default function App() {}")

    const analysis = await analyzeProject(dir)
    assert.equal(analysis.projectType, "react")
    assert.ok(analysis.frameworks.some((f) => f.name === "React"))
    assert.ok(analysis.buildSystems.some((b) => b.name === "Vite"))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("analyzeProject detects a Node.js Express backend", async () => {
  const dir = await project()
  try {
    await writePkg(dir, {
      name: "my-api",
      dependencies: { express: "4.18.0" },
    })
    await writeFile(join(dir, "server.js"), "const app = require('express')()")

    const analysis = await analyzeProject(dir)
    assert.equal(analysis.projectType, "nodejs-backend")
    assert.ok(analysis.frameworks.some((f) => f.name === "Express"))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("analyzeProject detects a Python FastAPI backend", async () => {
  const dir = await project()
  try {
    await writeFile(join(dir, "requirements.txt"), "fastapi==0.100.0\nuvicorn==0.20.0\n")
    await writeFile(join(dir, "main.py"), "from fastapi import FastAPI")

    const analysis = await analyzeProject(dir)
    assert.equal(analysis.projectType, "python-backend")
    assert.ok(analysis.languages.some((l) => l.name === "Python"))
    assert.ok(analysis.frameworks.some((f) => f.name === "FastAPI"))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("analyzeProject detects unknown project", async () => {
  const dir = await project()
  try {
    await writeFile(join(dir, "README.md"), "# Unknown Project")

    const analysis = await analyzeProject(dir)
    assert.equal(analysis.projectType, "unknown")
    assert.equal(analysis.primaryLanguage, null)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("analyzeProject respects ignored directories", async () => {
  const dir = await project()
  try {
    await writePkg(dir, { name: "test", dependencies: { next: "14.0.0" } })
    await mkdir(join(dir, "node_modules", "some-package"), { recursive: true })
    await writeFile(join(dir, "node_modules", "some-package", "index.js"), "console.log('ignored')")
    await mkdir(join(dir, ".next"), { recursive: true })
    await writeFile(join(dir, ".next", "build-manifest.json"), "{}")

    const analysis = await analyzeProject(dir)
    // Should still detect Next.js from package.json, not from node_modules/.next contents
    assert.ok(analysis.frameworks.some((f) => f.name === "Next.js"))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("analyzeProject distinguishes verified from inferred", async () => {
  const dir = await project()
  try {
    // No package.json, just a .ts file -> inferred TypeScript
    await writeFile(join(dir, "main.ts"), "const x: number = 1")

    const analysis = await analyzeProject(dir)
    const tsLang = analysis.languages.find((l) => l.name === "JavaScript/TypeScript")
    assert.ok(tsLang, "TypeScript should be detected")
    assert.equal(tsLang.verified, false, "Without package.json, TS is inferred not verified")
    assert.equal(tsLang.confidence, "medium")
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("analyzeProject excludes secrets from output", async () => {
  const dir = await project()
  try {
    await writePkg(dir, { name: "test" })
    await writeFile(join(dir, ".env"), "API_KEY=sk_live_1234567890abcdef\n")

    const analysis = await analyzeProject(dir)
    const json = JSON.stringify(analysis)
    assert.doesNotMatch(json, /sk_live/)
    assert.doesNotMatch(json, /API_KEY/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("analyzeProject handles nested repositories", async () => {
  const dir = await project()
  try {
    await writePkg(dir, { name: "parent", dependencies: { express: "4.18.0" } })
    await mkdir(join(dir, "packages", "backend"), { recursive: true })
    await writePkg(join(dir, "packages", "backend"), { name: "backend", dependencies: { fastify: "4.0.0" } })

    const analysis = await analyzeProject(dir)
    // Root-level analysis should detect Express at the root
    assert.ok(analysis.frameworks.some((f) => f.name === "Express"))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("analyzeProject returns manifest info", async () => {
  const dir = await project()
  try {
    await writePkg(dir, {
      name: "my-app",
      version: "2.1.0",
      description: "A test application",
    })

    const analysis = await analyzeProject(dir)
    assert.equal(analysis.manifest.name, "my-app")
    assert.equal(analysis.manifest.version, "2.1.0")
    assert.equal(analysis.manifest.description, "A test application")
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

// ---------------------------------------------------------------------------
// structure.js unit tests
// ---------------------------------------------------------------------------

test("generateArchitecture creates all four files", async () => {
  const dir = await project()
  try {
    const analysis = {
      analyzedAt: "2026-12-14T00:00:00.000Z",
      root: toPosix(dir),
      projectType: "react",
      primaryLanguage: { name: "JavaScript/TypeScript", verified: true, confidence: "high" },
      languages: [],
      frameworks: [{ name: "React", verified: true, confidence: "high", inferences: [] }],
      buildSystems: [{ name: "Vite", verified: true, source: "manifest" }],
      testSystems: [{ name: "Vitest", verified: true, source: "manifest" }],
      entryPoints: [{ file: "src/App.jsx", type: "source directory", verified: true, source: "manifest" }],
      boundaries: [{ type: "single", description: "No clear frontend/backend split detected", verified: true, source: "inference" }],
      configFiles: ["vite.config.js"],
      dependencies: { verified: true, confidence: "high", evidence: { files: ["package.json"], count: 1 }, inferences: ["Key dependencies: react"], source: "manifest" },
      manifest: { name: "my-app", version: "1.0.0", description: "A test app" },
    }

    const report = { dryRun: false, events: [], add() {}, async record() {} }
    const results = await generateArchitecture(dir, analysis, report)

    assert.equal(results.length, 4)
    for (const result of results) {
      assert.equal(result.action, "created")
    }
    const projectMd = await readFile(join(dir, ".ctx", "mine", "PROJECT.md"), "utf8")
    assert.match(projectMd, /# Project/)
    assert.match(projectMd, /React/)
    const overviewMd = await readFile(join(dir, ".ctx", "mine", "architecture", "OVERVIEW.md"), "utf8")
    assert.match(overviewMd, /# Architecture Overview/)
    const systemMapMd = await readFile(join(dir, ".ctx", "mine", "architecture", "SYSTEM_MAP.md"), "utf8")
    assert.match(systemMapMd, /# System Map/)
    const conventionsMd = await readFile(join(dir, ".ctx", "mine", "architecture", "CONVENTIONS.md"), "utf8")
    assert.match(conventionsMd, /# Coding Conventions/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("generateArchitecture skips existing files", async () => {
  const dir = await project()
  try {
    await mkdir(join(dir, ".ctx", "mine"), { recursive: true })
    await writeFile(join(dir, ".ctx", "mine", "PROJECT.md"), "---\ntitle: Existing\ntype: project\n---\n\n# Existing\n")

    const analysis = {
      analyzedAt: "2026-12-14T00:00:00.000Z",
      root: toPosix(dir),
      projectType: "react",
      primaryLanguage: null,
      languages: [],
      frameworks: [],
      buildSystems: [],
      testSystems: [],
      entryPoints: [],
      boundaries: [],
      configFiles: [],
      dependencies: { verified: false, confidence: "unknown", evidence: [], inferences: [], source: "inference" },
      manifest: null,
    }

    const report = { dryRun: false, events: [], add(kind, file) { this.events.push({ kind, file }) }, async record() {} }
    const results = await generateArchitecture(dir, analysis, report)

    const skipped = results.filter((r) => r.action === "skipped")
    assert.equal(skipped.length, 1)
    assert.equal(skipped[0].rel, "PROJECT.md")

    const existing = await findExistingArchitecture(dir)
    assert.ok(existing.includes("PROJECT.md"))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("generateArchitecture dry-run writes nothing", async () => {
  const dir = await project()
  try {
    const analysis = {
      analyzedAt: "2026-12-14T00:00:00.000Z",
      root: toPosix(dir),
      projectType: "unknown",
      primaryLanguage: null,
      languages: [],
      frameworks: [],
      buildSystems: [],
      testSystems: [],
      entryPoints: [],
      boundaries: [],
      configFiles: [],
      dependencies: { verified: false, confidence: "unknown", evidence: [], inferences: [], source: "inference" },
      manifest: null,
    }

    const report = { dryRun: true, events: [], add() {}, async record() {} }
    await generateArchitecture(dir, analysis, report)

    assert.equal(await readOptional(join(dir, ".ctx", "mine", "PROJECT.md")), null)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

// ---------------------------------------------------------------------------
// CLI integration tests: init --analyze
// ---------------------------------------------------------------------------

test("init --analyze generates architecture files for a Next.js project", async () => {
  const dir = await project()
  try {
    await writePkg(dir, { name: "my-app", dependencies: { next: "14.0.0", react: "18.0.0" } })
    await mkdir(join(dir, "app"), { recursive: true })
    await writeFile(join(dir, "app", "page.tsx"), "export default function Page() {}")

    const result = await exec(dir, ["init", "--analyze"])
    assert.equal(result.code, 0, result.err)

    const projectMd = await readFile(join(dir, ".ctx", "mine", "PROJECT.md"), "utf8")
    assert.match(projectMd, /# Project/)
    assert.match(projectMd, /Next\.js/)

    const overviewMd = await readFile(join(dir, ".ctx", "mine", "architecture", "OVERVIEW.md"), "utf8")
    assert.match(overviewMd, /# Architecture Overview/)

    const systemMapMd = await readFile(join(dir, ".ctx", "mine", "architecture", "SYSTEM_MAP.md"), "utf8")
    assert.match(systemMapMd, /# System Map/)

    const conventionsMd = await readFile(join(dir, ".ctx", "mine", "architecture", "CONVENTIONS.md"), "utf8")
    assert.match(conventionsMd, /# Coding Conventions/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("init --analyze --dry-run writes nothing", async () => {
  const dir = await project()
  try {
    await writePkg(dir, { name: "my-app", dependencies: { express: "4.18.0" } })
    await writeFile(join(dir, "server.js"), "const app = require('express')()")

    const result = await exec(dir, ["init", "--analyze", "--dry-run"])
    assert.equal(result.code, 0, result.err)
    assert.match(result.out, /\(dry-run\)/)

    assert.equal(await readOptional(join(dir, ".ctx", "mine", "PROJECT.md")), null)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("init --analyze --json outputs JSON", async () => {
  const dir = await project()
  try {
    await writePkg(dir, { name: "my-app" })
    await writeFile(join(dir, "main.py"), "print('hello')")

    const result = await exec(dir, ["init", "--analyze", "--json"])
    assert.equal(result.code, 0, result.err)
    const parsed = JSON.parse(result.out)
    assert.equal(parsed.ok, true)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("init --analyze does not overwrite existing user files", async () => {
  const dir = await project()
  try {
    await writePkg(dir, { name: "my-app" })
    await mkdir(join(dir, ".ctx", "mine", "architecture"), { recursive: true })
    await writeFile(join(dir, ".ctx", "mine", "PROJECT.md"), "---\ntitle: User Project\ntype: project\nsource: user\n---\n\n# User Project\n")

    const result = await exec(dir, ["init", "--analyze"])
    assert.equal(result.code, 0, result.err)

    const projectMd = await readFile(join(dir, ".ctx", "mine", "PROJECT.md"), "utf8")
    assert.match(projectMd, /# User Project/)
    assert.doesNotMatch(projectMd, /Generated by connore/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("init --analyze is idempotent on repeated runs", async () => {
  const dir = await project()
  try {
    await writePkg(dir, { name: "my-app" })
    await writeFile(join(dir, "main.py"), "print('hello')")

    const first = await exec(dir, ["init", "--analyze"])
    assert.equal(first.code, 0, first.err)

    const firstProject = await readFile(join(dir, ".ctx", "mine", "PROJECT.md"), "utf8")

    const second = await exec(dir, ["init", "--analyze"])
    assert.equal(second.code, 0, second.err)

    const secondProject = await readFile(join(dir, ".ctx", "mine", "PROJECT.md"), "utf8")
    assert.equal(firstProject, secondProject)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test("init without --analyze does not generate architecture files", async () => {
  const dir = await project()
  try {
    await writePkg(dir, { name: "my-app" })

    const result = await exec(dir, ["init"])
    assert.equal(result.code, 0, result.err)

    assert.equal(await readOptional(join(dir, ".ctx", "mine", "PROJECT.md")), null)
    assert.equal(await readOptional(join(dir, ".ctx", "mine", "architecture", "OVERVIEW.md")), null)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

function toPosix(p) {
  return p.split(/\\/).join("/")
}
