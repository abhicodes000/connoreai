import { readFile, readdir, stat } from "node:fs/promises"
import { join } from "node:path"
import { readOptional, walkFiles } from "./fs-safe.js"
import { redactSecrets } from "./secrets.js"
import { toPosix } from "./paths.js"

const CONFIDENCE = { high: "high", medium: "medium", low: "low", unknown: "unknown" }

// A detector inspects the project root and returns findings for one category.
// Each finding is tagged verified (read directly from a config/manifest file)
// or inferred (derived from file presence/naming conventions).
// Detectors must not read file contents that could contain secrets beyond the
// allow-listed manifest files they explicitly inspect.

function finding(category, verified, confidence, evidence, inferences = []) {
  return {
    category,
    verified,
    confidence,
    evidence,
    inferences,
    source: verified ? "manifest" : "inference",
  }
}

// Read a JSON manifest safely, returning null on any failure.
async function readJson(file) {
  try {
    const raw = await readFile(file, "utf8")
    return JSON.parse(raw)
  } catch {
    return null
  }
}

// Check whether a file exists.
async function exists(file) {
  try {
    await stat(file)
    return true
  } catch {
    return false
  }
}

// ---------------------------------------------------------------------------
// Language detectors
// ---------------------------------------------------------------------------

async function detectJavaScript(root) {
  const pkg = await readJson(join(root, "package.json"))
  const hasTsConfig = await exists(join(root, "tsconfig.json"))
  const hasJsFiles = await hasFileMatching(root, /\.(js|mjs|cjs)$/i)
  const hasTsFiles = await hasFileMatching(root, /\.(ts|tsx)$/i)

  const evidence = { files: [] }
  if (pkg) evidence.files.push("package.json")
  if (hasTsConfig) evidence.files.push("tsconfig.json")
  if (hasJsFiles) evidence.files.push("*.js / *.mjs / *.cjs")
  if (hasTsFiles) evidence.files.push("*.ts / *.tsx")

  const inferences = []
  if (pkg && pkg.dependencies) {
    const deps = Object.keys(pkg.dependencies)
    if (deps.includes("react")) inferences.push("React UI library present")
    if (deps.includes("next")) inferences.push("Next.js framework present")
    if (deps.includes("express")) inferences.push("Express server present")
    if (deps.includes("vue")) inferences.push("Vue framework present")
    if (deps.includes("angular/core")) inferences.push("Angular framework present")
    if (deps.includes("svelte")) inferences.push("Svelte framework present")
    if (deps.includes("fastify")) inferences.push("Fastify server present")
    if (deps.includes("koa")) inferences.push("Koa server present")
    if (deps.includes("nestjs/core")) inferences.push("NestJS framework present")
  }

  let confidence = CONFIDENCE.unknown
  if (pkg) confidence = CONFIDENCE.high
  else if (hasJsFiles || hasTsFiles) confidence = CONFIDENCE.medium

  if (!pkg && !hasJsFiles && !hasTsFiles) return null

  return finding("language", !!pkg, confidence, evidence, inferences)
    .category === "language"
      ? {
          category: "language",
          name: "JavaScript/TypeScript",
          verified: !!pkg,
          confidence,
          evidence,
          inferences,
          source: pkg ? "manifest" : "inference",
        }
      : null
}

async function detectPython(root) {
  const hasRequirements = await exists(join(root, "requirements.txt"))
  const hasPkg = await exists(join(root, "pyproject.toml"))
  const hasSetup = await exists(join(root, "setup.py")) || await exists(join(root, "setup.cfg"))
  const hasPipfile = await exists(join(root, "Pipfile"))
  const hasPyFiles = await hasFileMatching(root, /\.py$/i)

  const evidence = { files: [] }
  if (hasRequirements) evidence.files.push("requirements.txt")
  if (hasPkg) evidence.files.push("pyproject.toml")
  if (hasSetup) evidence.files.push("setup.py / setup.cfg")
  if (hasPipfile) evidence.files.push("Pipfile")
  if (hasPyFiles) evidence.files.push("*.py")

  const inferences = []
  if (hasPkg) {
    const toml = await readFile(join(root, "pyproject.toml"), "utf8").catch(() => "")
    if (/django/i.test(toml)) inferences.push("Django framework detected")
    if (/flask/i.test(toml)) inferences.push("Flask framework detected")
    if (/fastapi/i.test(toml)) inferences.push("FastAPI framework detected")
    if (/pytest/i.test(toml)) inferences.push("pytest test framework detected")
  }

  let confidence = CONFIDENCE.unknown
  if (hasRequirements || hasPkg || hasSetup || hasPipfile) confidence = CONFIDENCE.high
  else if (hasPyFiles) confidence = CONFIDENCE.medium

  if (!hasRequirements && !hasPkg && !hasSetup && !hasPipfile && !hasPyFiles) return null

  return {
    category: "language",
    name: "Python",
    verified: hasRequirements || hasPkg || hasSetup || hasPipfile,
    confidence,
    evidence,
    inferences,
    source: confidence === CONFIDENCE.high ? "manifest" : "inference",
  }
}

async function detectGo(root) {
  const hasGoMod = await exists(join(root, "go.mod"))
  const hasGoFiles = await hasFileMatching(root, /\.go$/i)

  const evidence = { files: [] }
  if (hasGoMod) evidence.files.push("go.mod")
  if (hasGoFiles) evidence.files.push("*.go")

  let confidence = CONFIDENCE.unknown
  if (hasGoMod) confidence = CONFIDENCE.high
  else if (hasGoFiles) confidence = CONFIDENCE.medium

  if (!hasGoMod && !hasGoFiles) return null

  return {
    category: "language",
    name: "Go",
    verified: hasGoMod,
    confidence,
    evidence,
    inferences: [],
    source: hasGoMod ? "manifest" : "inference",
  }
}

async function detectRust(root) {
  const hasCargo = await exists(join(root, "Cargo.toml"))
  const hasRsFiles = await hasFileMatching(root, /\.rs$/i)

  const evidence = { files: [] }
  if (hasCargo) evidence.files.push("Cargo.toml")
  if (hasRsFiles) evidence.files.push("*.rs")

  let confidence = CONFIDENCE.unknown
  if (hasCargo) confidence = CONFIDENCE.high
  else if (hasRsFiles) confidence = CONFIDENCE.medium

  if (!hasCargo && !hasRsFiles) return null

  return {
    category: "language",
    name: "Rust",
    verified: hasCargo,
    confidence,
    evidence,
    inferences: [],
    source: hasCargo ? "manifest" : "inference",
  }
}

async function detectJava(root) {
  const hasPom = await exists(join(root, "pom.xml"))
  const hasGradle = await exists(join(root, "build.gradle")) || await exists(join(root, "build.gradle.kts"))
  const hasJavaFiles = await hasFileMatching(root, /\.java$/i)

  const evidence = { files: [] }
  if (hasPom) evidence.files.push("pom.xml")
  if (hasGradle) evidence.files.push("build.gradle / build.gradle.kts")
  if (hasJavaFiles) evidence.files.push("*.java")

  let confidence = CONFIDENCE.unknown
  if (hasPom || hasGradle) confidence = CONFIDENCE.high
  else if (hasJavaFiles) confidence = CONFIDENCE.medium

  if (!hasPom && !hasGradle && !hasJavaFiles) return null

  return {
    category: "language",
    name: "Java",
    verified: hasPom || hasGradle,
    confidence,
    evidence,
    inferences: [],
    source: (hasPom || hasGradle) ? "manifest" : "inference",
  }
}

// ---------------------------------------------------------------------------
// Framework detectors (JavaScript/TypeScript)
// ---------------------------------------------------------------------------

async function detectNextJs(root, pkg) {
  if (!pkg || !pkg.dependencies && !pkg.devDependencies) return null
  const allDeps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) }
  if (!allDeps.next) return null

  const evidence = { files: ["package.json"] }
  const hasAppRouter = await exists(join(root, "app"))
  const hasPagesRouter = await exists(join(root, "pages"))
  const hasNextConfig = await exists(join(root, "next.config.js")) || await exists(join(root, "next.config.mjs"))
  const inferences = []
  if (hasAppRouter) inferences.push("App Router directory present")
  if (hasPagesRouter) inferences.push("Pages Router directory present")
  if (hasNextConfig) evidence.files.push("next.config.js / next.config.mjs")

  return {
    category: "framework",
    name: "Next.js",
    verified: true,
    confidence: CONFIDENCE.high,
    evidence,
    inferences,
    source: "manifest",
    details: { appRouter: hasAppRouter, pagesRouter: hasPagesRouter },
  }
}

async function detectReact(root, pkg) {
  if (!pkg) return null
  const allDeps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) }
  if (!allDeps.react) return null

  const evidence = { files: ["package.json"] }
  const hasVite = await exists(join(root, "vite.config.js")) || await exists(join(root, "vite.config.ts"))
  const hasWebpack = await exists(join(root, "webpack.config.js"))
  const inferences = []
  if (hasVite) inferences.push("Vite build tool detected")
  if (hasWebpack) inferences.push("Webpack build tool detected")

  return {
    category: "framework",
    name: "React",
    verified: true,
    confidence: CONFIDENCE.high,
    evidence,
    inferences,
    source: "manifest",
    details: { vite: hasVite, webpack: hasWebpack },
  }
}

async function detectExpress(root, pkg) {
  if (!pkg) return null
  const allDeps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) }
  if (!allDeps.express) return null

  return {
    category: "framework",
    name: "Express",
    verified: true,
    confidence: CONFIDENCE.high,
    evidence: { files: ["package.json"] },
    inferences: [],
    source: "manifest",
  }
}

async function detectFastify(root, pkg) {
  if (!pkg) return null
  const allDeps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) }
  if (!allDeps.fastify) return null

  return {
    category: "framework",
    name: "Fastify",
    verified: true,
    confidence: CONFIDENCE.high,
    evidence: { files: ["package.json"] },
    inferences: [],
    source: "manifest",
  }
}

async function detectNestJS(root, pkg) {
  if (!pkg) return null
  const allDeps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) }
  if (!allDeps["@nestjs/core"]) return null

  return {
    category: "framework",
    name: "NestJS",
    verified: true,
    confidence: CONFIDENCE.high,
    evidence: { files: ["package.json"] },
    inferences: [],
    source: "manifest",
  }
}

async function detectDjango(root) {
  const hasSettings = await exists(join(root, "manage.py"))
  if (!hasSettings) return null
  return {
    category: "framework",
    name: "Django",
    verified: true,
    confidence: CONFIDENCE.high,
    evidence: { files: ["manage.py"] },
    inferences: [],
    source: "manifest",
  }
}

async function detectFlask(root) {
  const hasPyFiles = await hasFileMatching(root, /\.py$/i)
  if (!hasPyFiles) return null
  // Flask is inferred from import patterns; we only flag if requirements mention it
  const req = await readOptional(join(root, "requirements.txt"))
  if (!req || !/flask/i.test(req.toString("utf8"))) return null
  return {
    category: "framework",
    name: "Flask",
    verified: true,
    confidence: CONFIDENCE.high,
    evidence: { files: ["requirements.txt"] },
    inferences: [],
    source: "manifest",
  }
}

async function detectFastAPI(root) {
  const req = await readOptional(join(root, "requirements.txt"))
  const toml = await readOptional(join(root, "pyproject.toml"))
  const text = [...(req ? [req.toString("utf8")] : []), ...(toml ? [toml.toString("utf8")] : [])].join("\n")
  if (!/fastapi/i.test(text)) return null
  return {
    category: "framework",
    name: "FastAPI",
    verified: true,
    confidence: CONFIDENCE.high,
    evidence: { files: ["requirements.txt / pyproject.toml"] },
    inferences: [],
    source: "manifest",
  }
}

// ---------------------------------------------------------------------------
// Build system detectors
// ---------------------------------------------------------------------------

async function detectBuildSystems(root, pkg) {
  const findings = []

  if (pkg) {
    const scripts = pkg.scripts || {}
    const scriptNames = Object.keys(scripts)
    if (scriptNames.includes("build")) findings.push({ name: "npm script 'build'", verified: true, source: "manifest" })
    if (scriptNames.includes("start")) findings.push({ name: "npm script 'start'", verified: true, source: "manifest" })
    if (scriptNames.includes("test")) findings.push({ name: "npm script 'test'", verified: true, source: "manifest" })
    if (scriptNames.includes("dev")) findings.push({ name: "npm script 'dev'", verified: true, source: "manifest" })
    if (scriptNames.includes("lint")) findings.push({ name: "npm script 'lint'", verified: true, source: "manifest" })
  }

  const hasVite = await exists(join(root, "vite.config.js")) || await exists(join(root, "vite.config.ts"))
  const hasWebpack = await exists(join(root, "webpack.config.js"))
  const hasRollup = await exists(join(root, "rollup.config.js"))
  const hasTsBuild = await exists(join(root, "tsconfig.build.json"))

  if (hasVite) findings.push({ name: "Vite", verified: true, source: "manifest" })
  if (hasWebpack) findings.push({ name: "Webpack", verified: true, source: "manifest" })
  if (hasRollup) findings.push({ name: "Rollup", verified: true, source: "manifest" })
  if (hasTsBuild) findings.push({ name: "TypeScript build config", verified: true, source: "manifest" })

  const hasMakefile = await exists(join(root, "Makefile"))
  const hasCmake = await exists(join(root, "CMakeLists.txt"))
  if (hasMakefile) findings.push({ name: "Make", verified: true, source: "manifest" })
  if (hasCmake) findings.push({ name: "CMake", verified: true, source: "manifest" })

  return findings
}

// ---------------------------------------------------------------------------
// Test system detectors
// ---------------------------------------------------------------------------

async function detectTestSystems(root, pkg) {
  const findings = []

  if (pkg) {
    const devDeps = pkg.devDependencies || {}
    const allDeps = { ...(pkg.dependencies || {}), ...devDeps }
    if (allDeps.jest) findings.push({ name: "Jest", verified: true, source: "manifest" })
    if (allDeps.vitest) findings.push({ name: "Vitest", verified: true, source: "manifest" })
    if (allDeps.mocha) findings.push({ name: "Mocha", verified: true, source: "manifest" })
    if (allDeps.playwright) findings.push({ name: "Playwright", verified: true, source: "manifest" })
    if (allDeps["cypress"]) findings.push({ name: "Cypress", verified: true, source: "manifest" })
    if (allDeps["@testing-library/react"]) findings.push({ name: "React Testing Library", verified: true, source: "manifest" })
  }

  const hasPytest = await exists(join(root, "pytest.ini")) || await exists(join(root, "conftest.py"))
  const hasGoTest = await hasFileMatching(root, /_test\.go$/i)
  const hasJavaTest = await hasFileMatching(root, /Test\.java$/i)

  if (hasPytest) findings.push({ name: "pytest", verified: true, source: "manifest" })
  if (hasGoTest) findings.push({ name: "Go testing", verified: true, source: "manifest" })
  if (hasJavaTest) findings.push({ name: "JUnit-style tests", verified: true, source: "manifest" })

  return findings
}

// ---------------------------------------------------------------------------
// Entry point detection
// ---------------------------------------------------------------------------

async function detectEntryPoints(root, pkg) {
  const entries = []

  if (pkg) {
    if (pkg.main) entries.push({ file: pkg.main, type: "main", verified: true, source: "manifest" })
    if (pkg.exports) entries.push({ file: "exports map", type: "exports", verified: true, source: "manifest" })
    if (pkg.bin) entries.push({ file: "bin", type: "bin", verified: true, source: "manifest" })
  }

  const hasAppRouter = await exists(join(root, "app"))
  const hasPagesRouter = await exists(join(root, "pages"))
  const hasSrc = await exists(join(root, "src"))
  const hasServer = await exists(join(root, "server"))
  const hasApi = await exists(join(root, "api"))
  const hasLib = await exists(join(root, "lib"))
  const hasComponents = await exists(join(root, "components"))

  if (hasAppRouter) entries.push({ file: "app/", type: "Next.js App Router", verified: true, source: "manifest" })
  if (hasPagesRouter) entries.push({ file: "pages/", type: "Next.js Pages Router", verified: true, source: "manifest" })
  if (hasSrc) entries.push({ file: "src/", type: "source directory", verified: true, source: "manifest" })
  if (hasServer) entries.push({ file: "server/", type: "server directory", verified: true, source: "manifest" })
  if (hasApi) entries.push({ file: "api/", type: "API directory", verified: true, source: "manifest" })
  if (hasLib) entries.push({ file: "lib/", type: "library directory", verified: true, source: "manifest" })
  if (hasComponents) entries.push({ file: "components/", type: "components directory", verified: true, source: "manifest" })

  return entries
}

// ---------------------------------------------------------------------------
// Frontend / backend boundary detection
// ---------------------------------------------------------------------------

async function detectBoundaries(root, pkg) {
  const boundaries = []

  const hasFrontend = await exists(join(root, "frontend"))
  const hasClient = await exists(join(root, "client"))
  const hasBackend = await exists(join(root, "backend"))
  const hasServer = await exists(join(root, "server"))
  const hasApi = await exists(join(root, "api"))

  if (hasFrontend && (hasBackend || hasServer || hasApi)) {
    boundaries.push({
      type: "split",
      frontend: "frontend/",
      backend: hasBackend ? "backend/" : hasServer ? "server/" : "api/",
      verified: true,
      source: "manifest",
    })
  } else if (hasClient && (hasServer || hasApi)) {
    boundaries.push({
      type: "split",
      frontend: "client/",
      backend: hasServer ? "server/" : "api/",
      verified: true,
      source: "manifest",
    })
  } else if (pkg && pkg.dependencies && pkg.dependencies.next) {
    const hasApp = await exists(join(root, "app"))
    const hasPages = await exists(join(root, "pages"))
    if (hasApp || hasPages) {
      boundaries.push({
        type: "fullstack",
        description: "Next.js full-stack (frontend + API routes in same project)",
        verified: true,
        source: "manifest",
      })
    }
  } else {
    boundaries.push({
      type: "single",
      description: "No clear frontend/backend split detected",
      verified: true,
      source: "inference",
    })
  }

  return boundaries
}

// ---------------------------------------------------------------------------
// Configuration detection
// ---------------------------------------------------------------------------

async function detectConfigFiles(root) {
  const configFiles = []
  const known = [
    "tsconfig.json", "jsconfig.json", "next.config.js", "next.config.mjs",
    "vite.config.js", "vite.config.ts", "webpack.config.js", "rollup.config.js",
    "tailwind.config.js", "tailwind.config.ts", "postcss.config.js",
    "eslintrc.js", "eslintrc.json", ".eslintrc", "prettier.config.js",
    ".prettierrc", "babel.config.js", "babel.config.json", "dockerfile",
    "docker-compose.yml", "docker-compose.yaml", ".env.example",
  ]
  for (const name of known) {
    if (await exists(join(root, name))) configFiles.push(name)
  }
  return configFiles
}

// ---------------------------------------------------------------------------
// Dependency summary
// ---------------------------------------------------------------------------

async function detectDependencies(root, pkg) {
  if (!pkg) return { verified: false, confidence: CONFIDENCE.unknown, evidence: [], inferences: [], source: "inference" }

  const deps = pkg.dependencies || {}
  const devDeps = pkg.devDependencies || {}
  const all = { ...deps, ...devDeps }

  const key = Object.keys(all)
    .filter((d) => ["react", "next", "express", "fastify", "vue", "vue", "angular/core", "svelte", "django", "flask", "fastapi", "typescript", "tailwindcss"].includes(d))
    .sort()

  return {
    verified: true,
    confidence: CONFIDENCE.high,
    evidence: { files: ["package.json"], count: key.length },
    inferences: key.length ? [`Key dependencies: ${key.join(", ")}`] : [],
    source: "manifest",
  }
}

// ---------------------------------------------------------------------------
// Helper: check if any file matches a pattern (respecting ignores)
// ---------------------------------------------------------------------------

async function hasFileMatching(root, pattern) {
  try {
    const files = await walkFiles(root)
    return files.some((file) => pattern.test(file))
  } catch {
    return false
  }
}

// ---------------------------------------------------------------------------
// Main analysis
// ---------------------------------------------------------------------------

const LANGUAGE_DETECTORS = [detectJavaScript, detectPython, detectGo, detectRust, detectJava]
const FRAMEWORK_DETECTORS = [detectNextJs, detectReact, detectExpress, detectFastify, detectNestJS, detectDjango, detectFlask, detectFastAPI]

export async function analyzeProject(root, options = {}) {
  const { includeDrafts = false } = options

  const pkg = await readJson(join(root, "package.json"))

  // Detect languages
  const languages = []
  for (const detect of LANGUAGE_DETECTORS) {
    const result = await detect(root)
    if (result) languages.push(result)
  }

  // Detect frameworks (only for languages that have framework detectors)
  const frameworks = []
  for (const detect of FRAMEWORK_DETECTORS) {
    const result = await detect(root, pkg)
    if (result) frameworks.push(result)
  }

  // Build systems, test systems, entry points, boundaries, config, dependencies
  const buildSystems = await detectBuildSystems(root, pkg)
  const testSystems = await detectTestSystems(root, pkg)
  const entryPoints = await detectEntryPoints(root, pkg)
  const boundaries = await detectBoundaries(root, pkg)
  const configFiles = await detectConfigFiles(root)
  const dependencies = await detectDependencies(root, pkg)

  // Determine primary language
  const primary = languages.find((l) => l.confidence === CONFIDENCE.high) || languages[0] || null

  // Determine project type from evidence
  const projectType = inferProjectType(languages, frameworks, boundaries)

  return {
    analyzedAt: new Date().toISOString(),
    root: toPosix(root),
    projectType,
    primaryLanguage: primary ? { name: primary.name, verified: primary.verified, confidence: primary.confidence } : null,
    languages,
    frameworks,
    buildSystems,
    testSystems,
    entryPoints,
    boundaries,
    configFiles,
    dependencies,
    manifest: pkg ? { name: pkg.name, version: pkg.version, description: pkg.description } : null,
  }
}

function inferProjectType(languages, frameworks, boundaries) {
  const hasNext = frameworks.some((f) => f.name === "Next.js")
  const hasReact = frameworks.some((f) => f.name === "React")
  const hasExpress = frameworks.some((f) => f.name === "Express")
  const hasFastify = frameworks.some((f) => f.name === "Fastify")
  const hasNest = frameworks.some((f) => f.name === "NestJS")
  const hasDjango = frameworks.some((f) => f.name === "Django")
  const hasFlask = frameworks.some((f) => f.name === "Flask")
  const hasFastAPI = frameworks.some((f) => f.name === "FastAPI")

  const isSplit = boundaries.some((b) => b.type === "split")
  const isFullstack = boundaries.some((b) => b.type === "fullstack")

  if (hasNext && isFullstack) return "nextjs-fullstack"
  if (hasNext) return "nextjs"
  if (hasReact) return "react"
  if (hasExpress || hasFastify || hasNest) return "nodejs-backend"
  if (hasDjango || hasFlask || hasFastAPI) return "python-backend"
  if (isSplit) return "fullstack"
  if (languages.some((l) => l.name === "Python")) return "python"
  if (languages.some((l) => l.name === "JavaScript/TypeScript")) return "nodejs"
  return "unknown"
}

export function redactFinding(finding) {
  const redacted = { ...finding }
  if (redacted.evidence && typeof redacted.evidence === "object") {
    redacted.evidence = JSON.stringify(redacted.evidence)
  }
  if (redacted.inferences) {
    redacted.inferences = redacted.inferences.map((i) => redactSecrets(String(i)))
  }
  if (redacted.details) {
    redacted.details = JSON.stringify(redacted.details)
  }
  return redactSecrets(JSON.stringify(redacted))
}
