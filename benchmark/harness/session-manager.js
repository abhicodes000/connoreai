// Session manager for benchmark experiments

import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"

export class SessionManager {
  constructor() {
    this.sessions = new Map()
  }

  async createSession(experimentId) {
    const sessionId = `session-${experimentId}-${Date.now()}`
    const workDir = await mkdtemp(join(tmpdir(), `bench-${experimentId}-`))
    const session = {
      id: sessionId,
      experimentId,
      workDir,
      createdAt: new Date().toISOString(),
      status: "created",
      metadata: {},
    }
    this.sessions.set(sessionId, session)
    return session
  }

  async cleanupSession(sessionId) {
    const session = this.sessions.get(sessionId)
    if (!session) throw new Error(`Session not found: ${sessionId}`)
    try {
      await rm(session.workDir, { recursive: true, force: true })
    } catch (error) {
      // best effort cleanup
    }
    session.status = "cleaned"
    return session
  }

  getSession(sessionId) {
    return this.sessions.get(sessionId) || null
  }

  listSessions() {
    return [...this.sessions.values()]
  }

  async cleanupAll() {
    for (const [id] of this.sessions) {
      await this.cleanupSession(id).catch(() => {})
    }
  }
}