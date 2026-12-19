import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { add } from "./commands/add.js"
import { catalog } from "./commands/catalog.js"
import { doctor } from "./commands/doctor.js"
import { edit, remove } from "./commands/edit.js"
import { graph } from "./commands/graph.js"
import { handoff } from "./commands/handoff.js"
import { health } from "./commands/health.js"
import { packs } from "./commands/packs.js"
import { printIndex } from "./commands/hook.js"
import { init, install } from "./commands/init.js"
import { learn } from "./commands/learn.js"
import { lint } from "./commands/lint.js"
import { list } from "./commands/list.js"
import { memory } from "./commands/memory.js"
import { log } from "./commands/log.js"
import { outcome } from "./commands/outcome.js"
import { plan } from "./commands/plan.js"
import { search } from "./commands/search.js"
import { reindex } from "./commands/reindex.js"
import { routes } from "./commands/routes.js"
import { review } from "./commands/review.js"
import { sequence } from "./commands/sequence.js"
import { shelf } from "./commands/shelf.js"
import { stats } from "./commands/stats.js"
import { undo } from "./commands/undo.js"
import { update } from "./commands/update.js"
import { ensureConfig } from "./lib/config.js"
import { readOptional } from "./lib/fs-safe.js"
import { withLock } from "./lib/lock.js"
import { packDir } from "./lib/packs.js"
import { packRoot } from "./lib/paths.js"
import { parseTools } from "./lib/pointers.js"
import { createReport } from "./lib/report.js"
import { closeRun, openRun, sealRun } from "./lib/run.js"

const USAGE = `connore <command> [options]

  install [--tools all|claude,cursor,codex,copilot,windsurf,gemini] [--hooks] [--dry-run] [--json]
  init [--tools all|claude,cursor,codex,copilot,windsurf,gemini] [--pack knowledge] [--hooks] [--include-drafts] [--analyze] [--dry-run] [--json]
  add <path> [--type t] [--tags a,b] [--dry-run] [--json]
  edit mine/<file>.md [--title t] [--description d] [--tags a,b] [--text body] [--json]
  remove mine/<file>.md [--json]
  update [--pack name] [--include-drafts] [--dry-run] [--json]
  list [--json]
  index [--include-drafts] [--dry-run] [--json]
  hook [--json]
  lint [--strict] [--json]
  doctor [--json]
  health [changes|handoff-package|fresh-agent] [--json]
  graph [--include-drafts] [--typed] [--json]
  packs [--json]
  undo [--json]
  log <decision|fix|failure|note> "text" [--files a,b] [--json]
  memory [project|architecture|decision|agent|preferences|task|knowledge] ["text"] [--json]
  catalog [list|show|create|add] [--json]
  sequence [create|add-stage|status|list|show] [--json]
  shelf [create|add-record|status|list|show] [--json]
  learn [--input file] [--yes] [--json]
  review [accept|reject|edit <id>] [--mistake text] [--fix text] [--json]
  stats [--json]
  search "query" [--related] [--include-drafts] [--run id] [--no-capture] [--json]
  routes [--include-drafts] [--dry-run] [--json]
  handoff ["note"] [--json]
  plan init <blueprint> | status | next | done <task> [--json]
  outcome <merged|tests-passed|rework-required|reverted|row-wrong|row-stale|row-irrelevant|...> [--row path] [--run id] [--json]
  outcomes explain <path> [--json]
  outcomes proposals [--json]

  --version   print the package version
  --help      print this message
`

const VALUE_FLAGS = new Set(["--tools", "--pack", "--type", "--tags", "--files", "--mistake", "--fix", "--input", "--title", "--description", "--text", "--schema", "--status", "--when", "--relationship", "--generated", "--instructions", "--row", "--run"])
const WRITES = new Set(["install", "init", "add", "update", "index", "undo", "log", "learn", "review", "plan", "memory", "routes", "handoff", "edit", "remove", "sequence", "shelf", "catalog", "health", "outcome"])

function usage(message) {
  const error = new Error(message)
  error.exitCode = 2
  return error
}

function parse(argv) {
  const flags = { dryRun: false, hooks: false, json: false, includeDrafts: false, yes: false, strict: false, analyze: false }
  const positionals = []
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]
    if (arg === "--dry-run") flags.dryRun = true
    else if (arg === "--hooks") flags.hooks = true
    else if (arg === "--json") flags.json = true
    else if (arg === "--include-drafts") flags.includeDrafts = true
    else if (arg === "--yes") flags.yes = true
    else if (arg === "--strict") flags.strict = true
    else if (arg === "--analyze") flags.analyze = true
    else if (arg === "--typed") flags.typed = true
    else if (arg === "--related") flags.related = true
    else if (arg === "--no-capture") flags.noCapture = true
    else if (arg === "--version" || arg === "-v") flags.version = true
    else if (arg === "--help" || arg === "-h") flags.help = true
    else if (VALUE_FLAGS.has(arg)) {
      const value = argv[index + 1]
      if (!value || value.startsWith("--")) throw usage(`Missing value for ${arg}.`)
      flags[arg.slice(2)] = value
      index += 1
    } else if (arg.startsWith("--")) throw usage(`Unknown flag ${arg}.`)
    else positionals.push(arg)
  }
  return { command: positionals[0], args: positionals.slice(1), flags }
}

function printJson(stdout, payload) {
  stdout.write(`${JSON.stringify(payload)}\n`)
}

export async function run(argv, io = {}) {
  const stdout = io.stdout || process.stdout
  const stderr = io.stderr || process.stderr
  const cwd = io.cwd || process.cwd()
  let flags = { json: argv.includes("--json") }
  try {
    const parsed = parse(argv)
    flags = parsed.flags
    const { command, args } = parsed
    if (flags.version) {
      const pkg = JSON.parse(await readFile(join(packRoot, "package.json"), "utf8"))
      if (flags.json) printJson(stdout, { ok: true, version: pkg.version })
      else stdout.write(`${pkg.version}\n`)
      return 0
    }
    if (flags.help) {
      stdout.write(USAGE)
      return 0
    }
    if (!command) {
      if (flags.json) printJson(stdout, { ok: false, error: "Missing command." })
      else stdout.write(USAGE)
      return 2
    }
    if (command === "install" || command === "init") {
      if (args.length) throw usage(`${command} does not take a path. Run it inside the project.`)
      if (command === "install" && flags.pack) throw usage("--pack is only valid with init and update.")
      if (flags.tools) {
        try {
          parseTools(flags.tools)
        } catch (error) {
          error.exitCode = 2
          throw error
        }
      }
      if (command === "init") {
        try {
          await packDir(flags.pack || "knowledge")
        } catch (error) {
          error.exitCode = 2
          throw error
        }
      }
    }
    const report = createReport(flags.dryRun, { json: flags.json })
    const body = async () => {
      if (command !== "init" && command !== "install" && WRITES.has(command)) {
        if (!(await readOptional(join(cwd, ".ctx", "PROCESS.md")))) throw new Error("No .ctx/ folder. Run connore init first.")
        await ensureConfig(cwd, report)
      }
      if (command === "install") {
        await install(cwd, flags, report)
        report.print(stdout)
        return
      }
      if (command === "init") {
        await init(cwd, flags, report)
        report.print(stdout)
        return
      }
      if (flags.hooks) throw usage("--hooks is only valid with install and init.")
      if (flags.tools) throw usage("--tools is only valid with install and init.")
      if (command === "edit") {
        if (args.length !== 1) throw usage("Usage: connore edit mine/<file>.md [--title t] [--description d] [--tags a,b] [--text body].")
        const result = await edit(cwd, args[0], flags, report)
        if (flags.json) printJson(stdout, { ok: true, ...result, summary: countEvents(report) })
        else report.print(stdout)
        return
      }
      if (command === "remove") {
        if (args.length !== 1) throw usage("Usage: connore remove mine/<file>.md.")
        const result = await remove(cwd, args[0], report)
        if (flags.json) printJson(stdout, { ok: true, ...result, summary: countEvents(report) })
        else report.print(stdout)
        return
      }
      if (command === "add") {
        if (flags.pack) throw usage("--pack is only valid with init and update.")
        if (args.length !== 1) throw usage("Usage: connore add <path>.")
        await add(cwd, args[0], flags, report)
        report.print(stdout)
        return
      }
      if (flags.type || flags.tags) throw usage("--type and --tags are only valid with add.")
      if (flags.title || flags.text) throw usage("--title and --text are only valid with edit.")
      if (flags.description && command !== "edit" && command !== "sequence" && command !== "catalog" && command !== "shelf") {
        throw usage("--description is only valid with edit, sequence create, catalog create, and shelf add-record.")
      }
      if (command === "update") {
        if (args.length) throw usage("update does not take a path.")
        await update(cwd, flags, report)
        report.print(stdout)
        return
      }
      if (flags.pack) throw usage("--pack is only valid with init and update.")
      if (command === "list") {
        if (flags.json) {
          const { collectEntries } = await import("./lib/index.js")
          if (!(await readOptional(join(cwd, ".ctx", "PROCESS.md")))) throw new Error("No .ctx/ folder. Run connore init first.")
          printJson(stdout, { ok: true, entries: await collectEntries(cwd, { includeDrafts: flags.includeDrafts }) })
        } else await list(cwd, stdout)
        return
      }
      if (command === "index") {
        await reindex(cwd, flags, report)
        report.print(stdout)
        return
      }
      if (command === "hook") {
        let output = ""
        await printIndex(cwd, { write(chunk) { output += chunk } })
        if (flags.json) printJson(stdout, { ok: true, output })
        else stdout.write(output)
        return
      }
      if (command === "lint") {
        const { errors, warnings, scope } = await lint(cwd, { includeDrafts: flags.includeDrafts })
        const failed = errors.length > 0 || (flags.strict && warnings.length > 0)
        printJsonish(stdout, flags, { ok: !failed, scope, errors, warnings }, () => {
          for (const problem of errors) stdout.write(`error  ${problem}\n`)
          for (const problem of warnings) stdout.write(`warn   ${problem}\n`)
          if (!errors.length && !warnings.length) stdout.write(`lint clean (${scope})\n`)
          else stdout.write(`${errors.length} errors, ${warnings.length} warnings (${scope})\n`)
        })
        if (failed) throw Object.assign(new Error("lint failed"), { exitCode: 1, handled: true })
        return
      }
      if (command === "graph") {
        if (args.length) throw usage("graph does not take a path.")
        if (!(await readOptional(join(cwd, ".ctx", "PROCESS.md")))) throw new Error("No .ctx/ folder. Run connore init first.")
        const code = await graph(cwd, flags, stdout, report)
        if (code) throw Object.assign(new Error("graph found broken references"), { exitCode: 1, handled: true })
        return
      }
      if (command === "packs") {
        if (args.length) throw usage("packs does not take a path.")
        await packs(cwd, flags, stdout)
        return
      }
      if (command === "doctor") {
        const problems = await doctor(cwd)
        printJsonish(stdout, flags, { ok: problems.length === 0, problems }, () => {
          for (const problem of problems) stdout.write(`${problem}\n`)
          stdout.write(problems.length ? `${problems.length} problems\n` : "doctor clean\n")
        })
        if (problems.length) throw Object.assign(new Error("doctor failed"), { exitCode: 1, handled: true })
        return
      }
      if (command === "health") {
        const code = await health(cwd, args, flags, stdout, report)
        if (code) throw Object.assign(new Error("health check failed"), { exitCode: code, handled: true })
        return
      }
      if (command === "undo") {
        if (args.length) throw usage("undo does not take a path.")
        await undo(cwd, report)
        report.print(stdout)
        return
      }
      if (command === "catalog") {
        await catalog(cwd, args, flags, stdout, report)
        if (!flags.json) report.print(stdout)
        return
      }
      if (command === "memory") {
        await memory(cwd, args, report, stdout, flags)
        if (args.length) report.print(stdout)
        return
      }
      if (command === "log") {
        if (args.length !== 2) throw usage('Usage: connore log <decision|fix|failure|note> "text".')
        await log(cwd, args[0], args[1], flags, report)
        report.print(stdout)
        return
      }
      if (command === "learn") {
        const result = await learn(cwd, flags, report, io)
        if (flags.json) printJson(stdout, { ok: true, ...result, summary: countEvents(report) })
        else {
          if (!result.proposals) stdout.write("No pattern has 3 occurrences yet.\n")
          else if (!result.wrote) stdout.write(`${result.preview}\nRe-run with --yes to write proposals.\n`)
          report.print(stdout)
        }
        return
      }
      if (command === "review") {
        const result = await review(cwd, args, flags, report)
        if (!args[0]) {
          if (flags.json) printJson(stdout, { ok: true, proposals: result.proposals })
          else if (!result.proposals.length) stdout.write("No proposals.\n")
          else {
            for (const lesson of result.proposals) {
              stdout.write(`${lesson.id}\t${lesson.evidence}\t${lesson.mistake}\n`)
            }
          }
          return
        }
        report.print(stdout)
        return
      }
      if (command === "routes") {
        if (args.length) throw usage("routes does not take a path.")
        const text = await routes(cwd, flags, report)
        if (flags.json) printJson(stdout, { ok: true, output: text, summary: countEvents(report) })
        else {
          stdout.write(text)
          report.print(stdout)
        }
        return
      }
      if (command === "handoff") {
        if (args.length > 1) throw usage('Usage: connore handoff "note".')
        const result = await handoff(cwd, args[0] || "", report)
        if (flags.json) printJson(stdout, { ok: true, ...result, summary: countEvents(report) })
        else report.print(stdout)
        return
      }
      if (command === "search") {
        if (!args.length) throw usage('Usage: connore search "query".')
        const { runId, captured, results } = await search(cwd, args.join(" "), flags)
        if (flags.json) printJson(stdout, { ok: true, runId, captured, results })
        else if (!results.length) stdout.write("No entries match.\n")
        else {
          for (const hit of results) stdout.write(`${hit.score}\t${hit.path}\t${hit.description}\n`)
          if (captured) stdout.write(`run\t${runId}\n`)
        }
        return
      }
      if (command === "plan") {
        if (!args.length) throw usage("Usage: connore plan init <blueprint> | status | next | done <task>.")
        const view = await plan(cwd, args, report)
        if (flags.json) printJson(stdout, { ok: true, ...view })
        else {
          stdout.write(`Phase ${view.phase}\nNext: ${view.next}\n`)
          if (view.failedGate) stdout.write(`Failed gate: ${view.failedGate}\n`)
          stdout.write(`${view.done}/${view.total} done\n`)
        }
        return
      }
      if (command === "outcome" || command === "outcomes") {
        const result = await outcome(cwd, args, flags, report, stdout)
        if (command === "outcome") {
          if (flags.json) printJson(stdout, { ok: true, ...result, summary: countEvents(report) })
          else report.print(stdout)
        }
        return
      }
      if (command === "stats") {
        const data = await stats(cwd)
        if (flags.json) printJson(stdout, { ok: true, ...data })
        else if (!data.weeks.length) stdout.write("No signals yet.\n")
        else {
          for (const week of data.weeks) {
            stdout.write(`${week.week}\tsignals ${week.signals}\taccepted ${week.accepted}\trecurring ${week.recurring}\n`)
          }
        }
        return
      }
      if (command === "sequence") {
        await sequence(cwd, args, flags, report, stdout)
        if (!flags.json) report.print(stdout)
        return
      }
      if (command === "shelf") {
        await shelf(cwd, args, flags, report, stdout)
        if (!flags.json) report.print(stdout)
        return
      }
      throw usage(`Unknown command "${command}".`)
    }

    // undo restores from a manifest, so it must not open one of its own: that
    // manifest would be the newest and undo would read its own empty record.
    const writeAhead = !flags.dryRun && WRITES.has(command) && command !== "undo"
    const guarded = async () => {
      const handle = writeAhead ? await openRun(cwd, command, report) : null
      try {
        await body()
      } finally {
        await closeRun(cwd, handle)
      }
      if (!writeAhead && !flags.dryRun && WRITES.has(command)) await sealRun(cwd, command, report)
    }

    if (!flags.dryRun && WRITES.has(command) && (command === "init" || (await readOptional(join(cwd, ".ctx", "PROCESS.md"))))) {
      await withLock(cwd, guarded)
    } else {
      await guarded()
    }
    return 0
  } catch (error) {
    if (error.handled) return error.exitCode || 1
    const code = error.exitCode || 1
    if (flags.json) printJson(stdout, { ok: false, error: error.message })
    else stderr.write(`${error.message}\n`)
    return code
  }
}

// Tests and embedders call this with a captured io.
export const main = run

function countEvents(report) {
  const count = (kind) => report.events.filter((event) => event.kind === kind).length
  return { created: count("created"), changed: count("changed"), skipped: count("skipped"), removed: count("removed") }
}

function printJsonish(stdout, flags, payload, text) {
  if (flags.json) printJson(stdout, payload)
  else text()
}
