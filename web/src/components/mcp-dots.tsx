import { useEffect, useRef } from "react"
import { ToolLogo, toolMarks } from "@/components/tool-marks"
import { hwfRadius, hwfStep, hwfWarmth } from "@/components/ui/halftone-wordmark-footer"

const SOURCES = [
  { name: "Files", icon: "file" },
  { name: "Decisions", icon: "note" },
  { name: "Yours", icon: "folder" },
] as const

function SourceIcon({ icon }: { icon: (typeof SOURCES)[number]["icon"] }) {
  if (icon === "note") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6 4h8l4 4v12H6z" />
        <path d="M14 4v4h4M8 12h8M8 16h5" />
      </svg>
    )
  }
  if (icon === "folder") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 7h6l2 2h8v9H4z" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M7 3h7l5 5v13H7z" />
      <path d="M14 3v5h5" />
    </svg>
  )
}
type Box = { x: number; y: number; w: number; h: number }

function boxOf(board: DOMRect, el: Element): Box {
  const r = el.getBoundingClientRect()
  return { x: r.left - board.left, y: r.top - board.top, w: r.width, h: r.height }
}

function lengthOf(pts: number[][]) {
  let n = 0
  for (let i = 1; i < pts.length; i++) n += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
  return n
}

function pointAt(pts: number[][], dist: number) {
  let left = dist
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i][0] - pts[i - 1][0]
    const dy = pts[i][1] - pts[i - 1][1]
    const seg = Math.hypot(dx, dy)
    if (left <= seg) {
      const k = seg === 0 ? 0 : left / seg
      return [pts[i - 1][0] + dx * k, pts[i - 1][1] + dy * k] as const
    }
    left -= seg
  }
  const last = pts[pts.length - 1]
  return [last[0], last[1]] as const
}

export function McpDots({ ink = "dark" }: { ink?: "light" | "dark" }) {
  const boardRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const inkRef = useRef(ink)
  inkRef.current = ink

  useEffect(() => {
    const board = boardRef.current
    const canvas = canvasRef.current
    if (!board || !canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const mask = document.createElement("canvas")
    const mctx = mask.getContext("2d", { willReadFrequently: true })
    if (!mctx) return

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const GAP = 5
    let px = -1e5
    let py = -1e5
    let dots = new Float32Array(0)
    let cols = 0
    let rows = 0
    let raf = 0

    const ring = (b: Box, t: number, color: string) => {
      const inset = Math.min(t, b.w / 2.4, b.h / 2.4)
      mctx.fillStyle = color
      mctx.beginPath()
      mctx.rect(b.x, b.y, b.w, b.h)
      mctx.rect(b.x + inset, b.y + inset, Math.max(0, b.w - inset * 2), Math.max(0, b.h - inset * 2))
      mctx.fill("evenodd")
    }

    const stroke = (pts: number[][], width: number, color: string) => {
      if (pts.length < 2) return
      mctx.strokeStyle = color
      mctx.lineWidth = width
      mctx.lineCap = "round"
      mctx.lineJoin = "round"
      mctx.beginPath()
      mctx.moveTo(pts[0][0], pts[0][1])
      for (let i = 1; i < pts.length; i++) mctx.lineTo(pts[i][0], pts[i][1])
      mctx.stroke()
    }

    const frame = (now: number) => {
      const night = inkRef.current === "light"
      const ink: [number, number, number] = night ? [233, 228, 218] : [23, 21, 15]
      const warm: [number, number, number] = night ? [62, 224, 122] : [20, 148, 74]
      const inkCss = `rgb(${ink.join(",")})`
      const warmCss = `rgb(${warm.join(",")})`
      const rect = board.getBoundingClientRect()
      const w = Math.max(1, Math.round(rect.width))
      const h = Math.max(1, Math.round(rect.height))
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const nextCols = Math.ceil(w / GAP)
      const nextRows = Math.ceil(h / GAP)
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr)
        canvas.height = Math.round(h * dpr)
      }
      if (mask.width !== w || mask.height !== h || cols !== nextCols || rows !== nextRows) {
        mask.width = w
        mask.height = h
        cols = nextCols
        rows = nextRows
        dots = new Float32Array(cols * rows * 4)
      }

      const cardEls = [...board.querySelectorAll(".mcp-stack .mcp-card")]
      const active = cardEls.length ? Math.floor(now / 2200) % cardEls.length : 0
      cardEls.forEach((el, index) => el.classList.toggle("is-hot", !reduced && index === active))
      const cards = cardEls.map((el) => boxOf(rect, el))
      const markEl = board.querySelector(".mcp-mark")
      const agentEl = board.querySelector(".mcp-card-agent")
      const dbEl = board.querySelector(".mcp-db")
      const mark = markEl ? boxOf(rect, markEl) : null
      const agent = agentEl ? boxOf(rect, agentEl) : null
      const db = dbEl ? boxOf(rect, dbEl) : null
      const systemEl = board.querySelector(".mcp-system")
      const system = systemEl ? boxOf(rect, systemEl) : null
      const labels = [...board.querySelectorAll(".mcp-kicker, .mcp-row-label, .mcp-system-title, .mcp-prior, .mcp-or, .mcp-inject > span, .mcp-source span")].map((el) => boxOf(rect, el))
      const frames = [...cards, db, agent].filter((box): box is Box => Boolean(box))

      mctx.clearRect(0, 0, w, h)
      cards.forEach((card, index) => ring(card, 5, index === active ? warmCss : inkCss))
      if (db) ring(db, 5, inkCss)
      if (agent) ring(agent, 5, inkCss)
      if (mark) {
        mctx.fillStyle = warmCss
        mctx.fillRect(mark.x, mark.y, mark.w, mark.h)
        if (!reduced) {
          const scan = (now / 900) % 1
          mctx.fillStyle = "rgba(255,247,242,0.85)"
          mctx.fillRect(mark.x + scan * mark.w - 7, mark.y, 10, mark.h)
        }
      }

      if (mark && agent && db && cards.length && system) {
        const sourceBoxes = [...board.querySelectorAll(".mcp-stack .mcp-source")].map((el) => boxOf(rect, el))
        const bottoms = cards.map((card, index) => {
          const source = sourceBoxes[index]
          return { x: card.x + card.w / 2, y: source ? source.y + source.h : card.y + card.h }
        })
        const lowest = Math.max(...bottoms.map((point) => point.y))
        const rail = lowest + Math.max(12, Math.min(22, (system.y - lowest) / 2))
        const spine = mark.x + mark.w / 2
        const joinY = mark.y + mark.h / 2
        const dbX = db.x + db.w / 2
        const agentX = agent.x + agent.w / 2
        stroke(
          [
            [Math.min(bottoms[0].x, spine), rail],
            [Math.max(bottoms[bottoms.length - 1].x, spine), rail],
          ],
          5,
          inkCss,
        )
        bottoms.forEach((point, index) => {
          stroke(
            [
              [point.x, point.y],
              [point.x, rail],
            ],
            index === active ? 7 : 5,
            index === active ? warmCss : inkCss,
          )
        })
        stroke(
          [
            [spine, rail],
            [spine, mark.y],
          ],
          6,
          inkCss,
        )
        stroke(
          [
            [mark.x + mark.w, joinY],
            [db.x, joinY],
          ],
          6,
          inkCss,
        )
        const injectEl = board.querySelector(".mcp-inject .mcp-kicker")
        const injectBox = injectEl ? boxOf(rect, injectEl) : null
        let lane = dbX
        if (injectBox && dbX > injectBox.x - 6 && dbX < injectBox.x + injectBox.w + 6) {
          lane = injectBox.x + injectBox.w + 16
          if (lane > w - 18) lane = Math.max(12, injectBox.x - 16)
        }
        const elbow = injectBox ? Math.min(injectBox.y - 8, agent.y - 8) : agent.y - 8
        stroke(
          [
            [dbX, db.y + db.h],
            [dbX, elbow],
            [lane, elbow],
            [lane, agent.y],
            [agentX, agent.y],
          ],
          6,
          inkCss,
        )
        const route = [
          [spine, rail],
          [spine, mark.y],
          [mark.x + mark.w, mark.y],
          [mark.x + mark.w, joinY],
          [db.x, joinY],
          [dbX, joinY],
          [dbX, db.y + db.h],
          [dbX, elbow],
          [lane, elbow],
          [lane, agent.y],
          [agentX, agent.y],
        ]
        if (!reduced) {
          const total = lengthOf(route)
          const head = ((now % 1800) / 1800) * total
          mctx.strokeStyle = warmCss
          mctx.lineWidth = 8
          mctx.lineCap = "round"
          mctx.beginPath()
          for (let i = 0; i < 5; i++) {
            const [x, y] = pointAt(route, head - i * 10)
            if (i === 0) mctx.moveTo(x, y)
            else mctx.lineTo(x, y)
          }
          mctx.stroke()
        }
      }

      const img = mctx.getImageData(0, 0, w, h).data
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      const quiet = (x: number, y: number) =>
        labels.some((box) => x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h) ||
        frames.some((box) => x > box.x + 8 && x < box.x + box.w - 8 && y > box.y + 8 && y < box.y + box.h - 8)
      if (!reduced) {
        const t = now / 1400
        const step = 18
        for (let y = step / 2; y < h; y += step) {
          for (let x = step / 2; x < w; x += step) {
            if (quiet(x, y)) continue
            const wave = Math.sin(x * 0.02 + t) * Math.cos(y * 0.018 - t * 0.7)
            if (wave < 0.62) continue
            ctx.fillStyle = `rgba(${ink[0]},${ink[1]},${ink[2]},${(wave - 0.62) * 0.18})`
            ctx.beginPath()
            ctx.arc(x, y, 1, 0, Math.PI * 2)
            ctx.fill()
          }
        }
      }
      for (let gy = 0; gy < rows; gy++) {
        for (let gx = 0; gx < cols; gx++) {
          const hx = gx * GAP + GAP / 2
          const hy = gy * GAP + GAP / 2
          if (quiet(hx, hy)) {
            const j = (gy * cols + gx) * 4
            dots[j + 2] = 0
            dots[j + 3] = 0
            continue
          }
          let alpha = 0
          let sr = 0
          let sg = 0
          let sb = 0
          for (let sy = 0; sy < 2; sy++) {
            for (let sx = 0; sx < 2; sx++) {
              const x = Math.min(w - 1, Math.floor(gx * GAP + ((sx + 0.5) * GAP) / 2))
              const y = Math.min(h - 1, Math.floor(gy * GAP + ((sy + 0.5) * GAP) / 2))
              const i = (y * w + x) * 4
              alpha += img[i + 3]
              sr += img[i]
              sg += img[i + 1]
              sb += img[i + 2]
            }
          }
          const cov = alpha / (4 * 255)
          const j = (gy * cols + gx) * 4
          if (cov < 0.12) {
            dots[j + 2] = 0
            dots[j + 3] = 0
            continue
          }
          let x = dots[j] || hx
          let y = dots[j + 1] || hy
          let vx = dots[j + 2]
          let vy = dots[j + 3]
          if (!reduced) {
            const moved = hwfStep(x, y, vx, vy, hx, hy, px, py, 70)
            x = moved[0]
            y = moved[1]
            vx = moved[2]
            vy = moved[3]
          } else {
            x = hx
            y = hy
          }
          dots[j] = x
          dots[j + 1] = y
          dots[j + 2] = vx
          dots[j + 3] = vy
          const k = reduced ? 0 : hwfWarmth(x, y, hx, hy, 26)
          const mix = (from: number, to: number) => Math.round(from + (to - from) * k)
          ctx.globalAlpha = Math.min(1, cov * 1.35)
          ctx.fillStyle = `rgb(${mix(sr / 4, warm[0])},${mix(sg / 4, warm[1])},${mix(sb / 4, warm[2])})`
          ctx.beginPath()
          ctx.arc(x, y, hwfRadius(cov, GAP), 0, Math.PI * 2)
          ctx.fill()
        }
      }
      ctx.globalAlpha = 1
      raf = requestAnimationFrame(frame)
    }

    const onMove = (event: PointerEvent) => {
      const bounds = canvas.getBoundingClientRect()
      px = event.clientX - bounds.left
      py = event.clientY - bounds.top
    }
    const onLeave = () => {
      px = -1e5
      py = -1e5
    }
    canvas.addEventListener("pointermove", onMove)
    canvas.addEventListener("pointerleave", onLeave)
    frame(performance.now())
    return () => {
      cancelAnimationFrame(raf)
      canvas.removeEventListener("pointermove", onMove)
      canvas.removeEventListener("pointerleave", onLeave)
    }
  }, [])

  return (
    <figure className="mcp-flow">
      <div className="mcp-flow-board" ref={boardRef}>
        <canvas ref={canvasRef} className="mcp-flow-canvas" aria-hidden="true" />
        <div className="mcp-col">
          <p className="mcp-kicker">Raw data</p>
          <div className="mcp-stack">
            {SOURCES.map((source) => (
              <div className="mcp-source" key={source.name}>
                <div className="mcp-card"><SourceIcon icon={source.icon} /></div>
                <span>{source.name}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="mcp-system">
          <p className="mcp-system-title">connore</p>
          <p className="mcp-prior">Index in context</p>
          <div className="mcp-pair">
            <span className="mcp-mark" aria-hidden="true" />
            <div className="mcp-db">connore curated database</div>
            <span className="mcp-row-label">connore mcp</span>
          </div>
        </div>
        <div className="mcp-col mcp-inject">
          <p className="mcp-kicker">Inject via hooks</p>
          <div className="mcp-card mcp-card-agent" aria-label="Claude Code">
            <ToolLogo tool={toolMarks[0]} />
          </div>
          <span>Your agent’s context</span>
          <p className="mcp-or">or</p>
          <div className="mcp-logos">
            {toolMarks.map((tool) => (
              <span key={tool.name} title={tool.name} aria-label={tool.name}>
                <ToolLogo tool={tool} />
              </span>
            ))}
          </div>
        </div>
      </div>
      <figcaption>Raw data enters the curated database. Connore MCP opens one row, and hooks inject it into your agent’s context.</figcaption>
    </figure>
  )
}
