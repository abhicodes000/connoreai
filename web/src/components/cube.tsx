import { useEffect, useRef } from "react"
import { hwfHex, hwfRadius, hwfStep, hwfWarmth } from "@/components/ui/halftone-wordmark-footer"

// Same ink → warm pairs as the footer wordmark (night on dark, paper on light).
const NIGHT = { ink: hwfHex("#e9e4da")!, warm: hwfHex("#05C269")! }
const PAPER = { ink: hwfHex("#17150f")!, warm: hwfHex("#05C269")! }

const N = 5
const GAP = 6

function project(x: number, y: number, z: number, s: number) {
  return [(x - y) * s, (x + y) * s * 0.5 - z * s * 0.92] as const
}

function fill(ctx: CanvasRenderingContext2D, pts: readonly (readonly [number, number])[]) {
  ctx.beginPath()
  ctx.moveTo(pts[0][0], pts[0][1])
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1])
  ctx.closePath()
  ctx.fill()
}

export function Cube({ ink = "dark", fit = "stage" }: { ink?: "light" | "dark"; fit?: "stage" | "mark" | "panel" }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const inkRef = useRef(ink)
  const fitRef = useRef(fit)
  inkRef.current = ink
  fitRef.current = fit

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const mask = document.createElement("canvas")
    const mctx = mask.getContext("2d", { willReadFrequently: true })
    if (!mctx) return

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const cells: [number, number, number][] = []
    for (let z = 0; z < N; z++) {
      for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) cells.push([x, y, z])
      }
    }

    let angle = 0.55
    let raf = 0
    let px = -1e5
    let py = -1e5
    let dots = new Float32Array(0)
    let cols = 0
    let rows = 0
    // One top-face block, chosen again on the next page load.
    const accent = { x: Math.floor(Math.random() * N), y: Math.floor(Math.random() * N) }

    const paint = (context: CanvasRenderingContext2D, w: number, h: number, theta: number) => {
      const mark = fitRef.current === "mark"
      const panel = fitRef.current === "panel"
      const pad = mark ? 1 : 28
      const raw = Math.min(w, h) / (N * 2.15)
      const span = 1.92 * N * raw
      const s = mark
        ? Math.min((w - pad * 2) / (2 * N), (h - pad * 2) / (1.92 * N))
        : panel
          ? Math.min((w * 0.5) / (2 * N), (h * 0.62) / (1.92 * N))
          : span + pad * 2 > h
            ? raw * ((h - pad * 2) / span)
            : raw
      const topE = 0.92 * N * s
      const botE = N * s
      const ox = mark || panel ? w / 2 : w - 16 - N * s
      // The hero cube stays inside the stage, level with the headline. The mark and the waitlist panel center the same cube.
      const oy = mark || panel
        ? h / 2 - (botE - topE) / 2
        : Math.min(h - pad - botE, Math.max(pad + topE, h * 0.42 - (botE - topE) / 2))
      const c = Math.cos(theta)
      const sn = Math.sin(theta)
      const mid = (N - 1) / 2
      const palette = inkRef.current === "light" ? NIGHT : PAPER
      const face = (amount: number) => {
        const rgb =
          inkRef.current === "light"
            ? palette.ink.map((channel) => Math.round(channel * amount))
            : palette.ink.map((channel, index) =>
                Math.round(channel + ([176, 170, 160][index] - channel) * amount),
              )
        return `rgb(${rgb.join(",")})`
      }
      const tone = (part: "top" | "side", band: boolean) => {
        if (!mark) {
          return face(
            inkRef.current === "light"
              ? band
                ? part === "top"
                  ? 0.3
                  : 0.17
                : part === "top"
                  ? 1
                  : 0.8
              : band
                ? part === "top"
                  ? 138 / 255
                  : 90 / 255
                : part === "top"
                  ? 23 / 255
                  : 58 / 255,
          )
        }
        return face(
          inkRef.current === "light"
            ? band
              ? part === "top"
                ? 0.34
                : 0.16
              : part === "top"
                ? 1
                : 0.62
            : band
              ? part === "top"
                ? 0.62
                : 0.78
              : part === "top"
                ? 0.05
                : 0.38,
        )
      }
      const drawn = []
      for (const [x0, y0, z] of cells) {
        const dx = x0 - mid
        const dy = y0 - mid
        const x = dx * c - dy * sn + mid
        const y = dx * sn + dy * c + mid
        const corners = [
          [x, y, z],
          [x + 1, y, z],
          [x + 1, y + 1, z],
          [x, y + 1, z],
          [x, y, z + 1],
          [x + 1, y, z + 1],
          [x + 1, y + 1, z + 1],
          [x, y + 1, z + 1],
        ].map(([a, b, d]) => {
          const p = project(a, b, d, s)
          return [p[0] + ox, p[1] + oy] as const
        })
        const band = z === N - 1
        const accented = !mark && band && x0 === accent.x && y0 === accent.y
        drawn.push({
          depth: x + y + z,
          gradient: accented,
          side: accented ? "#039654" : tone("side", band),
          top: accented ? "#05C269" : tone("top", band),
          faces: {
            top: [corners[4], corners[5], corners[6], corners[7]],
            right: [corners[1], corners[2], corners[6], corners[5]],
            left: [corners[3], corners[2], corners[6], corners[7]],
          },
        })
      }
      drawn.sort((a, b) => a.depth - b.depth)
      for (const block of drawn) {
        context.fillStyle = block.side
        fill(context, block.faces.left)
        fill(context, block.faces.right)
        if (block.gradient) {
          const pts = block.faces.top
          const xs = pts.map((p) => p[0])
          const ys = pts.map((p) => p[1])
          const wash = context.createLinearGradient(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys))
          wash.addColorStop(0, "#8eebc0")
          wash.addColorStop(0.45, "#05C269")
          wash.addColorStop(1, "#039654")
          context.fillStyle = wash
        } else {
          context.fillStyle = block.top
        }
        fill(context, block.faces.top)
      }
    }

    const frame = (now: number) => {
      const rect = canvas.getBoundingClientRect()
      const w = Math.max(1, Math.round(rect.width))
      const h = Math.max(1, Math.round(rect.height))
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const gap = fitRef.current === "mark" ? Math.max(2.4, Math.min(w, h) / 16) : GAP
      const nextCols = Math.ceil(w / gap)
      const nextRows = Math.ceil(h / gap)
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
      if (!reduced) angle = now / 5200
      mctx.clearRect(0, 0, w, h)
      paint(mctx, w, h, angle)
      const img = mctx.getImageData(0, 0, w, h).data
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      if (fitRef.current === "panel") {
        const t = reduced ? 0 : now / 1400
        const dust = inkRef.current === "light" ? [233, 228, 218] : [23, 21, 15]
        const warm = inkRef.current === "light" ? [62, 224, 122] : [20, 148, 74]
        const step = 12
        for (let y = step / 2; y < h; y += step) {
          for (let x = step / 2; x < w; x += step) {
            const wave =
              Math.sin(x * 0.011 + t * 0.55) * Math.cos(y * 0.013 - t * 0.4) +
              0.55 * Math.sin((x * 0.6 + y) * 0.01 + t * 0.25)
            if (wave < 0.12) continue
            const bloom = Math.exp(-((x - w * 0.5) ** 2 + (y - h * 0.48) ** 2) / (Math.min(w, h) ** 2 * 0.08))
            const alpha = Math.min(0.55, (wave - 0.12) * 0.42 + bloom * 0.08)
            const mix = bloom * 0.35
            const r = Math.round(dust[0] + (warm[0] - dust[0]) * mix)
            const g = Math.round(dust[1] + (warm[1] - dust[1]) * mix)
            const b = Math.round(dust[2] + (warm[2] - dust[2]) * mix)
            ctx.fillStyle = `rgba(${r},${g},${b},${alpha})`
            ctx.beginPath()
            ctx.arc(x, y, 1.35, 0, Math.PI * 2)
            ctx.fill()
          }
        }
      }
      const palette = inkRef.current === "light" ? NIGHT : PAPER
      for (let gy = 0; gy < rows; gy++) {
        for (let gx = 0; gx < cols; gx++) {
          let alpha = 0
          let sr = 0
          let sg = 0
          let sb = 0
          for (let sy = 0; sy < 3; sy++) {
            for (let sx = 0; sx < 3; sx++) {
              const x = Math.min(w - 1, Math.floor(gx * gap + ((sx + 0.5) * gap) / 3))
              const y = Math.min(h - 1, Math.floor(gy * gap + ((sy + 0.5) * gap) / 3))
              const i = (y * w + x) * 4
              alpha += img[i + 3]
              sr += img[i]
              sg += img[i + 1]
              sb += img[i + 2]
            }
          }
          const cov = alpha / (9 * 255)
          const j = (gy * cols + gx) * 4
          if (cov < 0.08) {
            dots[j + 2] = 0
            dots[j + 3] = 0
            continue
          }
          const hx = gx * gap + gap / 2
          const hy = gy * gap + gap / 2
          let x = dots[j] || hx
          let y = dots[j + 1] || hy
          let vx = dots[j + 2]
          let vy = dots[j + 3]
          if (!reduced && fitRef.current !== "mark") {
            const step = hwfStep(x, y, vx, vy, hx, hy, px, py, 78)
            x = step[0]
            y = step[1]
            vx = step[2]
            vy = step[3]
            if (Math.abs(vx) + Math.abs(vy) < 0.02 && Math.abs(x - hx) + Math.abs(y - hy) < 0.05) {
              x = hx
              y = hy
              vx = 0
              vy = 0
            }
          } else {
            x = hx
            y = hy
          }
          dots[j] = x
          dots[j + 1] = y
          dots[j + 2] = vx
          dots[j + 3] = vy
          const k = fitRef.current === "mark" ? 0 : hwfWarmth(x, y, hx, hy, 28)
          const mix = (from: number, to: number) => Math.round(from + (to - from) * k)
          ctx.fillStyle = `rgb(${mix(sr / 9, palette.warm[0])},${mix(sg / 9, palette.warm[1])},${mix(sb / 9, palette.warm[2])})`
          ctx.beginPath()
          ctx.arc(x, y, hwfRadius(cov, gap), 0, Math.PI * 2)
          ctx.fill()
        }
      }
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
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      canvas.removeEventListener("pointermove", onMove)
      canvas.removeEventListener("pointerleave", onLeave)
    }
  }, [])

  return (
    <div className={fit === "mark" ? "cube-mark" : fit === "panel" ? "cube-panel" : "stage"} aria-hidden="true">
      <canvas ref={ref} />
    </div>
  )
}
