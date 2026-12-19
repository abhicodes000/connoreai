import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom"
import { Layout } from "@/components/layout"
import { ThemeProvider } from "@/components/theme"
import { Home } from "@/pages/home"
import { NotFound } from "@/pages/not-found"
import { Privacy } from "@/pages/privacy"
import { Setup } from "@/pages/setup"
import { Terms } from "@/pages/terms"

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <Routes>
          <Route
            path="/"
            element={
              <Layout>
                <Home />
              </Layout>
            }
          />
          <Route
            path="/setup"
            element={
              <Layout>
                <Setup />
              </Layout>
            }
          />
          <Route path="/product" element={<Navigate to="/setup" replace />} />
          <Route path="/agents" element={<Navigate to={{ pathname: "/", hash: "agents" }} replace />} />
          <Route path="/mcp" element={<Navigate to={{ pathname: "/", hash: "mcp" }} replace />} />
          <Route path="/contact" element={<Navigate to={{ pathname: "/", hash: "contact" }} replace />} />
          <Route path="/privacy" element={<Layout><Privacy /></Layout>} />
          <Route path="/terms" element={<Layout><Terms /></Layout>} />
          <Route path="/pricing" element={<Navigate to={{ pathname: "/", hash: "pricing" }} replace />} />
          <Route path="*" element={<Layout><NotFound /></Layout>} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  )
}
