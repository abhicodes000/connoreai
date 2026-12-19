const N = 5

function project(x, y, z) {
  const s = 28
  return [(x - y) * s, (x + y) * s * 0.5 - z * s * 0.92]
}

function face(pts) {
  return pts.map((p) => p.map((n) => n.toFixed(1)).join(",")).join(" ")
}

function mountCube(svg) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  let angle = 0.55
  const cells = []
  for (let z = 0; z < N; z++) {
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) cells.push([x, y, z])
    }
  }

  function frame(now) {
    if (!reduce) angle = now / 4800
    const c = Math.cos(angle)
    const s = Math.sin(angle)
    const mid = (N - 1) / 2
    const drawn = []
    for (const [x0, y0, z] of cells) {
      const dx = x0 - mid
      const dy = y0 - mid
      const x = dx * c - dy * s + mid
      const y = dx * s + dy * c + mid
      const corners = [
        [x, y, z],
        [x + 1, y, z],
        [x + 1, y + 1, z],
        [x, y + 1, z],
        [x, y, z + 1],
        [x + 1, y, z + 1],
        [x + 1, y + 1, z + 1],
        [x, y + 1, z + 1],
      ].map(([a, b, d]) => project(a, b, d))
      const dark = z === 2
      drawn.push({
        depth: x + y + z,
        dark,
        top: [corners[4], corners[5], corners[6], corners[7]],
        right: [corners[1], corners[2], corners[6], corners[5]],
        left: [corners[3], corners[2], corners[6], corners[7]],
      })
    }
    drawn.sort((a, b) => a.depth - b.depth)
    const parts = []
    for (const block of drawn) {
      const top = block.dark ? "#4a4a48" : "#f7f7f4"
      const left = block.dark ? "#1a1a1a" : "#cfcfcb"
      const right = block.dark ? "#2c2c2a" : "#e6e6e2"
      parts.push(`<polygon points="${face(block.left)}" fill="${left}" stroke="#161616" stroke-width="0.6"/>`)
      parts.push(`<polygon points="${face(block.right)}" fill="${right}" stroke="#161616" stroke-width="0.6"/>`)
      parts.push(`<polygon points="${face(block.top)}" fill="${top}" stroke="#161616" stroke-width="0.6"/>`)
    }
    svg.innerHTML = `<g transform="translate(250 300)">${parts.join("")}</g>`
    if (!reduce) requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}

function ready(fn) {
  if (document.readyState !== "loading") fn()
  else document.addEventListener("DOMContentLoaded", fn)
}

ready(() => {
  document.querySelectorAll("[data-cube]").forEach(mountCube)
  const menu = document.querySelector(".menu-btn")
  const links = document.querySelector(".nav-links")
  if (menu && links) menu.addEventListener("click", () => links.classList.toggle("open"))

  document.querySelectorAll(".card").forEach((card) => {
    card.addEventListener("pointermove", (event) => {
      const rect = card.getBoundingClientRect()
      card.style.setProperty("--mx", `${event.clientX - rect.left}px`)
      card.style.setProperty("--my", `${event.clientY - rect.top}px`)
    })
  })

  document.querySelectorAll("[data-copy]").forEach((button) => {
    button.addEventListener("click", async () => {
      const text = button.getAttribute("data-copy")
      try {
        await navigator.clipboard.writeText(text)
        const note = button.closest("div").querySelector(".note")
        if (note) note.textContent = "Copied."
      } catch {
        const note = button.closest("div").querySelector(".note")
        if (note) note.textContent = text
      }
    })
  })

  const form = document.querySelector("[data-subscribe]")
  if (form) {
    form.addEventListener("submit", (event) => {
      event.preventDefault()
      const note = form.querySelector(".note")
      const email = form.querySelector("input")
      if (!email.value.includes("@")) {
        if (note) note.textContent = "Enter an email address."
        return
      }
      if (note) note.textContent = "Noted on this page only. Nothing was sent."
      email.value = ""
    })
  }
})
