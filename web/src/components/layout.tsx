import { useEffect, type ReactNode } from "react"
import { useLocation } from "react-router-dom"
import { useTheme } from "@/components/theme"
import { BlurFade } from "@/components/ui/blur-fade"
import HalftoneWordmarkFooter from "@/components/ui/halftone-wordmark-footer"
import { ShaderBackground } from "@/components/ui/mes-pour-mes-cartes"
import { Cube } from "@/components/cube"
import { Notice } from "@/components/notice"
import { LICENSE_HREF, SOCIALS } from "@/site-links"
import { track } from "@/track"

const NAV_LINKS = [
  { label: "Product", href: "/" },
  { label: "Setup", href: "/setup" },
  { label: "Agents", href: "/#agents" },
  { label: "MCP", href: "/#mcp" },
  { label: "Pricing", href: "/#pricing" },
  { label: "Contact", href: "/#contact" },
]

export function Layout({ children }: { children: ReactNode }) {
  const { theme, toggle } = useTheme()
  const location = useLocation()
  const dark = theme === "dark"

  useEffect(() => {
    const scroller = document.scrollingElement
    if (!scroller) return
    if (location.hash) {
      const target = document.querySelector(location.hash)
      if (!target) return
      const top = target.getBoundingClientRect().top + scroller.scrollTop - 64
      scroller.scrollTop = Math.max(0, top)
    } else {
      scroller.scrollTop = 0
    }
  }, [location])

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest("a")
      const href = link?.getAttribute("href") || ""
      if (href === "#install" || href === "/#install") track("install")
    }
    document.addEventListener("click", onClick)
    return () => document.removeEventListener("click", onClick)
  }, [])

  return (
    <>
      <ShaderBackground variant={theme} className="site-shader" />
      <div className="page-rules" aria-hidden="true">
        <span /><span /><span />
      </div>
      <header className="site-header">
        <div className="header-inner">
          <a href="/" className="logo">
            <span className="mark">
              <Cube fit="mark" ink={dark ? "light" : "dark"} />
            </span>
            <span className="wordmark">Connore</span>
          </a>
          <nav className="nav-links">
            {NAV_LINKS.map((item) => {
              const isCurrent =
                item.href === "/" ? location.pathname === "/" : location.pathname === item.href
              return (
                <a
                  key={item.label}
                  href={item.href}
                  className={isCurrent ? "active" : ""}
                >
                  {item.label}
                </a>
              )
            })}
          </nav>
          <div className="header-actions">
            <button
              className="theme-toggle"
              onClick={() => toggle()}
              aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
            >
              {dark ? "Light" : "Dark"}
            </button>
            <a href="#install" className="btn-primary" onClick={() => track("install")}>
              Install
            </a>
          </div>
        </div>
      </header>
      <main className="site-main">{children}</main>
      <Notice />
      <BlurFade inView>
      <HalftoneWordmarkFooter
        wordmark="connore"
        label="connore"
        meta={
          <>
            <a href={LICENSE_HREF}>MIT License</a>
            {" © 2026 connore. All rights reserved."}
          </>
        }
        preset={theme === "dark" ? "night" : "paper"}
        fontFamily='"Inter", "Helvetica Neue", Arial, sans-serif'
        monoFamily='"IBM Plex Mono", ui-monospace, monospace'
        height="520px"
        columns={[
          {
            title: "Product",
            links: [
              { label: "Home", href: "/" },
              { label: "Setup", href: "/setup" },
              { label: "Agents", href: "/#agents" },
              { label: "MCP", href: "/#mcp" },
              { label: "Pricing", href: "/#pricing" },
              { label: "Contact", href: "/#contact" },
              { label: "Privacy", href: "/privacy" },
              { label: "Terms", href: "/terms" },
            ],
          },
          {
            title: "Commands",
            links: [
              { label: "init", href: "/setup#commands" },
              { label: "add", href: "/setup#commands" },
              { label: "update", href: "/setup#commands" },
              { label: "plan", href: "/setup#planning" },
            ],
          },
          {
            title: "Social",
            links: SOCIALS.map((item) => ({ label: item.name, href: item.href })),
          },
        ]}
      />
      </BlurFade>
    </>
  )
}
