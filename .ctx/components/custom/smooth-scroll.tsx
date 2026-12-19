"use client"

import { useEffect } from "react"
import Lenis from "lenis"
import { gsap, ScrollTrigger } from "@/lib/gsap"

const globalLenis = globalThis as typeof globalThis & { __lenis?: Lenis }

export function getLenis() {
  return globalLenis.__lenis
}

/** Smooth wheel scrolling for the marketing pages, driven by GSAP's ticker so ScrollTrigger stays in sync. */
export function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const lenis = new Lenis({ duration: 1.15, easing: (t) => 1 - Math.pow(1 - t, 4), anchors: { offset: -72 }, autoRaf: false })
    globalLenis.__lenis = lenis
    lenis.on("scroll", ScrollTrigger.update)
    const tick = (time: number) => lenis.raf(time * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)
    document.documentElement.classList.add("lenis-on")
    return () => {
      gsap.ticker.remove(tick)
      lenis.destroy()
      if (globalLenis.__lenis === lenis) globalLenis.__lenis = undefined
      document.documentElement.classList.remove("lenis-on")
    }
  }, [])
  return null
}
