import { useRef, useState } from "react"

export function CopyBlock({ code, label }: { code: string; label?: string }) {
  const pre = useRef<HTMLPreElement>(null)
  const [note, setNote] = useState("Copy")

  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setNote("Copied")
    } catch {
      const node = pre.current
      if (node) {
        const range = document.createRange()
        range.selectNodeContents(node)
        const selection = window.getSelection()
        selection?.removeAllRanges()
        selection?.addRange(range)
      }
      setNote("Selected")
    }
    window.setTimeout(() => setNote("Copy"), 1600)
  }

  return (
    <div className="copy-block">
      {label ? <span className="copy-label">{label}</span> : null}
      <button type="button" onClick={copy}>{note}</button>
      <pre ref={pre}>{code}</pre>
    </div>
  )
}
