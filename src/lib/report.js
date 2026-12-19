export function createReport(dryRun, { json = false } = {}) {
  const events = []
  return {
    dryRun,
    json,
    events,
    mutations: [],
    // Set by openRun so each change reaches the manifest before the next write.
    sink: null,
    add(kind, file, meta) {
      events.push({ kind, file })
      if (meta && Object.prototype.hasOwnProperty.call(meta, "previous")) {
        this.mutations.push({ kind, file, previous: meta.previous })
      }
    },
    async record(kind, file, meta) {
      this.add(kind, file, meta)
      if (this.sink && meta && Object.prototype.hasOwnProperty.call(meta, "previous")) {
        await this.sink({ kind, file, previous: meta.previous })
      }
    },
    print(stdout) {
      const count = (kind) => events.filter((event) => event.kind === kind).length
      const summary = {
        created: count("created"),
        changed: count("changed"),
        skipped: count("skipped"),
        removed: count("removed"),
      }
      if (json) {
        stdout.write(`${JSON.stringify({ ok: true, dryRun, events, summary })}\n`)
        return
      }
      for (const event of events) stdout.write(`${event.kind} ${event.file}\n`)
      const mode = dryRun ? " (dry-run)" : ""
      stdout.write(
        `summary: ${summary.created} created, ${summary.changed} changed, ${summary.skipped} skipped, ${summary.removed} removed${mode}\n`,
      )
    },
  }
}
