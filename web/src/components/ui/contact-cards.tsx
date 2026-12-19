import { Instagram, Linkedin } from "lucide-react"
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { SOCIALS } from "@/site-links"

type Item = {
  label: string
  href: string
  icon: ReactNode
  title: string
  text: string
}

function XMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M14.7 10.3 22.4 1.5h-1.8l-6.7 7.6L8.4 1.5H1.6l8.1 11.5L1.6 22.5h1.8l7.1-8.1 5.7 8.1h6.8l-8.3-12.2Zm-2.5 2.8-.8-1.2L4.2 2.9h2.8l5.3 7.4.8 1.2 6.9 9.6h-2.8l-5.9-8z"
      />
    </svg>
  )
}

const ICONS: Record<string, ReactNode> = {
  Instagram: <Instagram strokeWidth={1.6} />,
  LinkedIn: <Linkedin strokeWidth={1.6} />,
  X: <XMark />,
}

const COPY: Record<string, string> = {
  Instagram: "Photos and short notes.",
  LinkedIn: "Founder.",
  X: "Short updates.",
}

const ITEMS: Item[] = SOCIALS.map((item) => ({
  label: item.name,
  href: item.href,
  icon: ICONS[item.name],
  title: item.name === "X" ? "@connoreai" : item.name === "LinkedIn" ? "Abhinay Singh" : "connore",
  text: COPY[item.name] ?? item.name,
}))

export function ContactCards() {
  const [open, setOpen] = useState(false)
  const [index, setIndex] = useState(0)
  const [direction, setDirection] = useState(1)
  const [outgoing, setOutgoing] = useState<{ index: number; direction: number; key: number }>()
  const [entryKey, setEntryKey] = useState(0)
  const [box, setBox] = useState({ left: 0, width: 0, height: 0 })
  const [morphing, setMorphing] = useState(false)
  const contentRef = useRef<HTMLDivElement>(null)
  const linkRefs = useRef<(HTMLAnchorElement | null)[]>([])

  useLayoutEffect(() => {
    const content = contentRef.current
    const link = linkRefs.current[index]
    if (!open || !content || !link) return
    setBox({
      left: link.offsetLeft + link.offsetWidth / 2,
      width: content.offsetWidth,
      height: content.offsetHeight,
    })
  }, [open, index, entryKey])

  useEffect(() => {
    if (!outgoing) return
    const timeout = window.setTimeout(() => setOutgoing(undefined), 400)
    return () => window.clearTimeout(timeout)
  }, [outgoing])

  function enter(next: number) {
    if (open && next === index) return
    if (open) {
      setOutgoing({ index, direction: Math.sign(next - index) || 1, key: entryKey })
      setDirection(Math.sign(next - index) || 1)
    }
    setMorphing(open)
    setIndex(next)
    setEntryKey((key) => key + 1)
    setOpen(true)
  }

  return (
    <div
      className="cc-row"
      onMouseLeave={() => {
        setOpen(false)
        setOutgoing(undefined)
        setMorphing(false)
      }}
    >
      {ITEMS.map((item, itemIndex) => (
        <a
          key={item.label}
          ref={(node) => {
            linkRefs.current[itemIndex] = node
          }}
          href={item.href}
          target="_blank"
          rel="noreferrer"
          aria-label={item.label}
          onMouseEnter={() => enter(itemIndex)}
          onFocus={() => enter(itemIndex)}
        >
          {item.icon}
        </a>
      ))}
      <div
        className={`cc-pop${open ? " is-open" : ""}${morphing ? " is-morph" : ""}`}
        style={{ left: box.left, width: box.width, height: box.height }}
        aria-hidden={!open}
      >
        {outgoing ? (
          <div key={`out-${outgoing.key}`} className="cc-card cc-out" style={{ ["--cc-dir" as string]: outgoing.direction }}>
            <strong>{ITEMS[outgoing.index]?.title}</strong>
            <span>{ITEMS[outgoing.index]?.text}</span>
          </div>
        ) : null}
        <div
          key={`in-${entryKey}`}
          ref={contentRef}
          className={`cc-card${morphing ? " cc-in" : ""}`}
          style={{ ["--cc-dir" as string]: direction }}
        >
          <strong>{ITEMS[index]?.title}</strong>
          <span>{ITEMS[index]?.text}</span>
        </div>
      </div>
    </div>
  )
}
