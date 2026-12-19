import { fileURLToPath, URL } from "node:url"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import type { Plugin } from "vite"
import { defineConfig } from "vite"
import { addLocal, normalizeEmail } from "./server/waitlist-store.mjs"

function waitlistApi(): Plugin {
  return {
    name: "connore-waitlist",
    configureServer(server) {
      server.middlewares.use("/api/waitlist", (req, res, next) => {
        if (req.method !== "POST") {
          next()
          return
        }
        const chunks: Buffer[] = []
        req.on("data", (chunk) => chunks.push(chunk))
        req.on("end", async () => {
          try {
            const body = JSON.parse(Buffer.concat(chunks).toString() || "{}")
            const email = normalizeEmail(body.email)
            if (!email) {
              res.statusCode = 400
              res.setHeader("content-type", "application/json")
              res.end(JSON.stringify({ error: "Enter a valid email." }))
              return
            }
            const result = await addLocal(email)
            res.statusCode = 200
            res.setHeader("content-type", "application/json")
            res.end(JSON.stringify(result))
          } catch {
            res.statusCode = 500
            res.setHeader("content-type", "application/json")
            res.end(JSON.stringify({ error: "Could not save that email." }))
          }
        })
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), waitlistApi()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
})
