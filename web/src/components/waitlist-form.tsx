import { FormEvent, useState } from "react"
import { PixelButton } from "@/components/pixel-fill"
import { track } from "@/track"

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function WaitlistForm({ inline = false, action = "Join" }: { inline?: boolean; action?: string }) {
  const [email, setEmail] = useState("")
  const [company, setCompany] = useState("")
  const [status, setStatus] = useState<"idle" | "saving" | "done" | "error">("idle")
  const [message, setMessage] = useState("")

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    const next = email.trim()
    if (!EMAIL.test(next) || next.length > 254) {
      setStatus("error")
      setMessage("Enter a valid email.")
      return
    }
    setStatus("saving")
    setMessage("")
    try {
      const response = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: next, product: "mcp", company }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        setStatus("error")
        setMessage(data.error || "Could not join. Try again.")
        return
      }
      setStatus("done")
      setMessage(data.already ? "That email is already on the MCP list." : "You're on the Connore MCP list.")
      setEmail("")
      if (!company.trim()) track("waitlist")
    } catch {
      setStatus("error")
      setMessage("Could not join. Try again.")
    }
  }

  const field = (
    <>
      <input
        type="email"
        name="email"
        inputMode="email"
        autoComplete="email"
        required
        maxLength={254}
        placeholder="you@domain"
        aria-label="Email"
        aria-invalid={status === "error" || undefined}
        value={email}
        disabled={status === "saving"}
        onChange={(event) => setEmail(event.target.value)}
      />
      <input
        className="hp"
        type="text"
        name="company"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        value={company}
        onChange={(event) => setCompany(event.target.value)}
      />
    </>
  )

  if (inline) {
    return (
      <form className="waitlist-inline" noValidate onSubmit={onSubmit}>
        {field}
        <PixelButton type="submit" disabled={status === "saving"}>
          {status === "saving" ? "Sending" : action}
        </PixelButton>
        <p className="note" role="status">{message}</p>
      </form>
    )
  }

  return (
    <form className="waitlist-form" noValidate onSubmit={onSubmit}>
      <label>
        <span className="kicker">Email</span>
        {field}
      </label>
      <PixelButton type="submit" arrow disabled={status === "saving"}>
        {status === "saving" ? "Joining" : "Join the waitlist"}
      </PixelButton>
      <p className="note" role="status">{message}</p>
    </form>
  )
}
