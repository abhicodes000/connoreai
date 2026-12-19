import { useState } from "react"
import { Link } from "react-router-dom"

const KEY = "connore-notice"

export function Notice() {
  const [open, setOpen] = useState(() => {
    try {
      return localStorage.getItem(KEY) !== "1"
    } catch {
      return true
    }
  })

  if (!open) return null

  return (
    <div className="notice" role="dialog" aria-label="Privacy notice">
      <p>
        connore does not set tracking cookies. Your theme stays on this device. An email you submit for the early list is stored so we can write when Connore MCP is ready.{" "}
        <Link to="/privacy">Privacy</Link>
      </p>
      <button
        type="button"
        className="btn"
        onClick={() => {
          try {
            localStorage.setItem(KEY, "1")
          } catch {
            /* the notice can close without storage */
          }
          setOpen(false)
        }}
      >
        OK
      </button>
    </div>
  )
}
