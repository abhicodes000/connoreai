import { Check, ChevronDown, Copy, Eye, GitBranch, Layers, Scale, Shield, Timer } from "lucide-react"
import React, { useState } from "react"
import { Link } from "react-router-dom"
import { Cube } from "@/components/cube"
import { PixelAnchor, PixelButton, PixelFill } from "@/components/pixel-fill"
import { BlurFade } from "@/components/ui/blur-fade"
import BlurTextAnimation from "@/components/ui/blur-text-animation"
import { ContactCards } from "@/components/ui/contact-cards"
import { WaitlistForm } from "@/components/waitlist-form"
import { useTheme } from "@/components/theme"
import { ToolLogo, toolMarks } from "@/components/tool-marks"
import { HARNESSES } from "@/harnesses"

const SETUP_PROMPT = `Set up connore in this repo.

Run npx connore install
Run npx connore init

install creates the context database: the folder map, the skill notes, and the route table. init copies the curated library into those folders. Skill files are ordinary entries. Open the rows the task needs. Do not open .ctx/vault.`

const CASES = [
  {
    id: "bug",
    label: "Fix a bug",
    title: "Find the row. Then fix it.",
    body: "The route table lists the rows for this kind of work, including a skill file when one is installed. The agent opens those files and leaves the rest closed.",
    checks: ["Indexed entries for the area that failed", "Decisions and failures already on disk", "A short row, ready for you to review"],
    screen: (
      <div className="mini">
        <div className="dim">.ctx/INDEX.md</div>
        <div><em>auth/session.md</em> · decision</div>
        <div>bugs/refresh.md · failure</div>
        <div>.ctx/START.md · start</div>
        <div className="dim">3 rows · opened for this task</div>
      </div>
    ),
  },
  {
    id: "feature",
    label: "Build a feature",
    title: "Load the plan before the diff.",
    body: "connore install lays down the folder map and the skill notes. connore init then copies the curated library into those folders.",
    checks: ["Architecture and workflow notes in plain files", "Your references sit above the built-in library", "An editable plan: basics, then phases"],
    screen: (
      <div className="mini">
        <div className="dim">connore plan next</div>
        <div><em>01</em> Read .ctx/START.md</div>
        <div><em>02</em> Open architecture entries</div>
        <div><em>03</em> Write against the plan</div>
        <div className="dim">Advisory. Skip a step when you should.</div>
      </div>
    ),
  },
  {
    id: "tests",
    label: "Write tests",
    title: "Give the agent the done-when.",
    body: "Conventions and the definition of done live next to the code. The agent loads that note with the task, and you still decide what merges.",
    checks: ["Project rules in the layer, not in a prompt", "Only the entries this test needs", "The files stay in the repo"],
    screen: (
      <div className="mini">
        <div className="dim">loaded for this task</div>
        <div><em>rules/testing.md</em></div>
        <div>decisions/auth.md</div>
        <div className="dim">index hit · 2 entries</div>
      </div>
    ),
  },
]

const BENEFITS = [
  {
    icon: Timer,
    title: "Skill files are rows",
    body: "Notes under .ctx/skills sit in the same index as the other files. The agent opens one when it matches, and does not treat it as a separate first step.",
  },
  {
    icon: Layers,
    title: "On your machine",
    body: "Plain files. No account and no cloud copy of the layer. The database stays in the repo.",
  },
  {
    icon: Scale,
    title: "One layer, every agent",
    body: "Claude, Cursor, Codex, Copilot, Windsurf, and Gemini each get a pointer. The layer itself is one set of files.",
  },
  {
    icon: Eye,
    title: "Full visibility",
    body: "Every entry is a file you can open. You can see what the agent was given, and why.",
  },
  {
    icon: GitBranch,
    title: "Repo native",
    body: "Connore lives beside the code. Commits, review, and connore undo stay in the workflow you already have.",
  },
  {
    icon: Shield,
    title: "Your files stay yours",
    body: "connore does not send the layer anywhere. Your agent still talks to its model provider as usual.",
  },
]

export function Home() {
  const { theme } = useTheme()
  const [copyNote, setCopyNote] = useState("")
  const [copiedTool, setCopiedTool] = useState("")
  const [promptNote, setPromptNote] = useState("")
  const [promptOpen, setPromptOpen] = useState(false)
  const [emailNote, setEmailNote] = useState("")
  const [caseId, setCaseId] = useState("bug")
  const current = CASES.find((item) => item.id === caseId) ?? CASES[0]

  async function copyText(text: string, setNote: (value: string) => void) {
    try {
      await navigator.clipboard.writeText(text)
      setNote("Copied.")
    } catch {
      setNote(text)
    }
  }

  async function copyEmail() {
    const email = "admin@connoreai.com"
    try {
      await navigator.clipboard.writeText(email)
      setEmailNote("Copied.")
    } catch {
      const input = document.createElement("textarea")
      input.value = email
      input.setAttribute("readonly", "")
      input.style.position = "fixed"
      input.style.left = "-9999px"
      document.body.appendChild(input)
      input.select()
      const copied = document.execCommand("copy")
      input.remove()
      setEmailNote(copied ? "Copied." : email)
    }
  }

  return (
    <>
      <section className="hero">
        <div className="wrap hero-grid">
          <BlurFade delay={0.05} inView>
            <div>
              <div className="hero-badge">
                <span className="badge-dot" aria-hidden="true"></span>
                <span>Local context database · MIT</span>
              </div>
              <BlurTextAnimation
                as="h1"
                text="The context layer for AI-built software."
                className="hero-line"
                fontSize=""
                fontFamily=""
                textColor=""
                repeat={false}
              />
              <p className="lede hero-lede">
                A local context database your coding agent reads before it writes. Build knowledge, a step-by-step workflow, and your own references — loaded only when the task needs them.
              </p>
              <div className="hero-actions">
                <PixelAnchor href="#install" arrow className="btn-primary">
                  Install in 30 seconds
                </PixelAnchor>
                <PixelAnchor className="btn-quiet" href="/setup">
                  See setup
                </PixelAnchor>
              </div>
              <p className="install-line">npx connore init</p>
              <p className="trust-line">
                Local-first. Works with Claude Code, Cursor, Codex, GitHub Copilot, Windsurf and Gemini CLI.
              </p>
            </div>
          </BlurFade>
          <BlurFade delay={0.16} inView>
            <div>
              <Cube ink={theme === "dark" ? "light" : "dark"} />
            </div>
          </BlurFade>
        </div>
      </section>

      <section className="logo-cloud" id="agents">
        <BlurFade inView>
          <div className="wrap">
            <p>Works with the agents you already run</p>
            <div className="logo-row">
              {toolMarks.map((tool) => (
                <span key={tool.name} title={tool.name}>
                  <ToolLogo tool={tool} />
                  {tool.name}
                </span>
              ))}
            </div>
          </div>
        </BlurFade>
      </section>

      <section className="section" id="features">
        <div className="wrap" id="memory">
          <BlurFade inView>
            <p className="kicker section-kicker">Features</p>
            <h2>Three steps. The rest stays closed.</h2>
            <p className="lede section-lede">Init does not dump the whole library into the project. It writes the small pack, the skills, and the route table.</p>
          </BlurFade>
          <div className="num-grid">
            <BlurFade className="h-full" inView>
              <article className="num-card">
                <div className="mini">
                  <div className="dim">$ connore search</div>
                  <div>&gt; Reading .ctx/INDEX.md</div>
                  <div>&gt; <em>14 files scanned</em></div>
                  <div>&gt; 3 entries for this task</div>
                </div>
                <b>01</b>
                <h3>A skill file is a row</h3>
                <p>It lives under .ctx/skills and shows up in the index. Open it when the task matches. It is not a step before the other files.</p>
              </article>
            </BlurFade>
            <BlurFade className="h-full" inView delay={0.06}>
              <article className="num-card">
                <div className="mini tree-mini">
                  <div>.ctx/</div>
                  <div>├ <em>INDEX.md</em></div>
                  <div>├ START.md</div>
                  <div>├ library/</div>
                  <div>└ mine/</div>
                  <div className="dim">plain files · one layer</div>
                </div>
                <b>02</b>
                <h3>A small pack by default</h3>
                <p>connore install writes the folder map and the skill notes. connore init copies the curated library into those folders.</p>
              </article>
            </BlurFade>
            <BlurFade className="h-full" inView delay={0.1}>
              <article className="num-card">
                <div className="mini sync-mini">
                  <div><i /> decision logged</div>
                  <div><i /> hook placed one row</div>
                  <div><i /> files still in the repo</div>
                  <div className="dim">connore undo reverses the last run</div>
                </div>
                <b>03</b>
                <h3>Your notes stay in mine</h3>
                <p>Update refreshes the library and leaves mine alone. <code>connore edit</code> only writes under mine. <code>connore undo</code> reverses the last connore run.</p>
              </article>
            </BlurFade>
          </div>
        </div>
      </section>

      <section className="section" id="use-cases">
        <div className="wrap">
          <BlurFade inView>
            <p className="kicker section-kicker">Use cases</p>
            <h2>The route table picks the task.</h2>
            <p className="lede section-lede">Frontend, backend, security, integrations, growth, and workflow each have a skill file. It is listed with the other rows for that task.</p>
            <div className="case-tabs" role="tablist">
              {CASES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={item.id === current.id}
                  className={item.id === current.id ? "is-on" : ""}
                  onClick={() => setCaseId(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="case-board">
              <div>
                <h3>{current.title}</h3>
                <p className="lede">{current.body}</p>
                <ul className="checks">
                  {current.checks.map((item) => (
                    <li key={item}><Check size={16} /> {item}</li>
                  ))}
                </ul>
                <div className="case-go">
                  <PixelAnchor href="#install" arrow>Install in 30 seconds</PixelAnchor>
                </div>
              </div>
              {current.screen}
            </div>
          </BlurFade>
        </div>
      </section>

      <section className="section" id="benefits">
        <div className="wrap">
          <BlurFade inView>
            <p className="kicker section-kicker">Benefits</p>
            <h2>What the folder actually holds.</h2>
          </BlurFade>
          <div className="benefit-grid">
            {BENEFITS.map((item, index) => (
              <BlurFade className="h-full" key={item.title} inView delay={index * 0.04}>
                <article className="benefit-card">
                  {React.createElement(item.icon, { size: 18 })}
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </article>
              </BlurFade>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="install">
        <div className="wrap">
          <BlurFade inView>
            <p className="kicker section-kicker">How it works</p>
            <h2>Install in the repo.</h2>
            <p className="lede section-lede">npx connore install builds the folder map and the skill notes. npx connore init copies the curated library into that map.</p>
          </BlurFade>
          <BlurFade inView delay={0.06}>
            <div className="install-cmd">
              <code>npx connore install{"\n"}npx connore init</code>
              <PixelButton onClick={() => copyText("npx connore install\nnpx connore init", setCopyNote)}>
                {copyNote || "Copy"}
              </PixelButton>
            </div>
          </BlurFade>
          <div className="install-tools">
            {HARNESSES.map((item, index) => {
              const tool = toolMarks.find((mark) => mark.name === item.logo)
              return (
                <BlurFade className="blur-slot" inView delay={index * 0.04} key={item.id}>
                  <article className="install-tool">
                    <Link to={`/setup#${item.id}`}>
                      {tool ? <ToolLogo tool={tool} /> : null}
                      <span>{item.name}</span>
                    </Link>
                    <div className="install-snip">
                      <code title={item.command}>{item.command}</code>
                      <button
                        type="button"
                        onClick={() => {
                          void copyText(item.command, (note) => {
                            if (note !== "Copied.") return
                            setCopiedTool(item.id)
                            window.setTimeout(() => setCopiedTool((currentId) => (currentId === item.id ? "" : currentId)), 1600)
                          })
                        }}
                      >
                        {copiedTool === item.id ? "Copied" : "Copy"}
                      </button>
                    </div>
                  </article>
                </BlurFade>
              )
            })}
          </div>
          <BlurFade inView>
            <div className={`prompt-box${promptOpen ? " open" : ""}`}>
              <div className="prompt-bar">
                <span className="prompt-label">{promptNote || "Copy setup prompt"}</span>
                <button type="button" aria-label="Copy setup prompt" onClick={() => copyText(SETUP_PROMPT, setPromptNote)}>
                  <PixelFill />
                  <Copy size={16} />
                </button>
                <button
                  type="button"
                  aria-label={promptOpen ? "Hide setup prompt" : "Show setup prompt"}
                  aria-expanded={promptOpen}
                  onClick={() => setPromptOpen((open) => !open)}
                >
                  <PixelFill />
                  <ChevronDown size={16} />
                </button>
              </div>
              {promptOpen && <pre className="prompt-body">{SETUP_PROMPT}</pre>}
            </div>
          </BlurFade>
        </div>
      </section>

      <section className="section waitlist-band" id="mcp">
        <div className="wrap waitlist-grid">
          <BlurFade inView>
            <div>
              <p className="kicker section-kicker">MCP</p>
              <h2>The files stay in the repo.</h2>
              <p className="lede section-lede">The CLI does not send the folder anywhere. Your agent still talks to its own model. Connore MCP is an early way to open one row. The command you install today is the same.</p>
              <WaitlistForm inline action="Try early" />
            </div>
          </BlurFade>
          <BlurFade inView delay={0.1}>
            <div className="waitlist-art">
              <div style={{ opacity: 0.3 }} />
            </div>
          </BlurFade>
        </div>
      </section>

      <section className="section" id="pricing">
        <div className="wrap">
          <BlurFade inView>
            <p className="kicker section-kicker">Pricing</p>
            <h2>Free on the machine. MCP is early.</h2>
            <p className="lede section-lede">The CLI is MIT. There is no hosted plan. Connore MCP is an early waitlist, not a paid tier.</p>
            <div className="price-trio">
              <article className="price-card">
                <h3>CLI</h3>
                <div className="amt">$0</div>
                <p>install writes the folder map and the skill notes. init copies the curated library.</p>
                <a className="btn btn-quiet" href="#install">Start for free</a>
                <ul className="checks">
                  {["npx connore install", "npx connore init", "Skill files in the same index", "MIT license"].map((item) => (
                    <li key={item}><Check size={16} /> {item}</li>
                  ))}
                </ul>
              </article>
              <article className="price-card">
                <h3>Connore MCP</h3>
                <div className="amt">Early</div>
                <p>An early way for an agent to open one row from the curated database.</p>
                <a className="btn btn-quiet" href="#mcp">Try early</a>
                <ul className="checks">
                  {["Call the curated database", "Open one row at a time", "Place that row with a hook", "The CLI you install today stays the same"].map((item) => (
                    <li key={item}><Check size={16} /> {item}</li>
                  ))}
                </ul>
              </article>
            </div>
          </BlurFade>
        </div>
      </section>

      <section className="section">
        <div className="wrap faq">
          <BlurFade inView>
            <div>
              <p className="kicker">FAQ</p>
              <h2>Questions we get first.</h2>
              <p className="lede section-lede">What init writes, where the full library is, and what never leaves the machine.</p>
            </div>
          </BlurFade>
          <BlurFade inView delay={0.08}>
            <div>
              <details>
                <summary><PixelFill /><span className="sum-label">What is connore for?</span></summary>
                <p>A local folder of plain files. Init adds a small pack, skill notes, and a route table. A skill note is another file in that folder. Your own notes go in mine.</p>
              </details>
              <details>
                <summary><PixelFill /><span className="sum-label">Does init copy the whole library?</span></summary>
                <p>install writes the folder map and the skill notes only. init copies the curated library, including the reference images, into those folders.</p>
              </details>
              <details>
                <summary><PixelFill /><span className="sum-label">Which agents does it work with?</span></summary>
                <p>Claude Code, Cursor, Codex, GitHub Copilot, Windsurf, Gemini CLI, and Antigravity. One layer, and each tool gets its own pointer.</p>
              </details>
              <details>
                <summary><PixelFill /><span className="sum-label">Will it overwrite my files?</span></summary>
                <p>Library updates do not edit mine. <code>connore edit</code> only writes under mine. <code>connore undo</code> reverses the last connore run.</p>
              </details>
              <details>
                <summary><PixelFill /><span className="sum-label">Does it send my data anywhere?</span></summary>
                <p>connore itself does not. Your agent talks to its model provider as usual.</p>
              </details>
              <details>
                <summary><PixelFill /><span className="sum-label">What does it cost?</span></summary>
                <p>The CLI is free and stays on the machine. There is no hosted plan. Connore MCP is an early waitlist, not a paid tier.</p>
              </details>
            </div>
          </BlurFade>
        </div>
      </section>

      <section className="finale">
        <BlurFade inView>
          <div className="wrap">
            <h2>Open the rows that match.</h2>
            <p className="lede hero-lede">Install the CLI in the repo. The index lists the library and the skill files together. The agent opens the ones the task needs. The rest stays on disk.</p>
            <PixelAnchor href="#install" arrow className="btn-primary">
              Install in 30 seconds
            </PixelAnchor>
          </div>
        </BlurFade>
      </section>

      <section className="section contact-end" id="contact">
        <BlurFade inView>
          <div className="wrap contact-split">
            <div>
              <p className="kicker"><i /> Contact</p>
              <h2>Send a note.</h2>
              <p className="lede section-lede">Questions about the pack, the skill notes, or a setup that did not land in the repo.</p>
              <button type="button" className={`btn founder-copy${emailNote ? " is-copied" : ""}`} onClick={copyEmail}>
                <span className="btn-label"><span>{emailNote || "admin@connoreai.com"}</span></span>
              </button>
              <ContactCards />
            </div>
            <figure className="founder-card">
              <img src="/founder-card.png?v=2" alt="Abhinay Singh on LinkedIn" />
            </figure>
          </div>
        </BlurFade>
      </section>
    </>
  )
}
