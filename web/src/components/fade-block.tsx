import { useEffect, useRef, type ReactNode } from "react"

export function FadeBlock({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (reduce) {
      el.style.opacity = "1"
      el.style.transform = "none"
      return
    }
    let frame = 0
    const tick = () => {
      frame = 0
      const box = el.getBoundingClientRect()
      const view = window.innerHeight || 1
      const center = box.top + box.height / 2
      const distance = Math.abs(center - view * 0.46) / (view * 0.55)
      const opacity = Math.max(0, Math.min(1, 1 - distance))
      el.style.opacity = opacity.toFixed(3)
      el.style.transform = `translateY(${((1 - opacity) * 22).toFixed(1)}px)`
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(tick)
    }
    tick()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)
    return () => {
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
      cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <section ref={ref} className="fade-block">
      <div className="wrap fade-block-inner">{children}</div>
    </section>
  )
}
