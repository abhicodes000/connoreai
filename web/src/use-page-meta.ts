import { useEffect } from "react"

const ORIGIN = "https://connoreai.com"

function read(selector: string) {
  return document.head.querySelector(selector)?.getAttribute("content") ?? ""
}

function write(selector: string, content: string) {
  document.head.querySelector(selector)?.setAttribute("content", content)
}

export function usePageMeta(title: string, description: string, path = "/", robots = "index,follow") {
  useEffect(() => {
    const previous = {
      title: document.title,
      description: read('meta[name="description"]'),
      ogTitle: read('meta[property="og:title"]'),
      ogDescription: read('meta[property="og:description"]'),
      twitterTitle: read('meta[name="twitter:title"]'),
      twitterDescription: read('meta[name="twitter:description"]'),
      robots: read('meta[name="robots"]'),
      canonical: document.head.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? "",
    }
    document.title = title
    write('meta[name="description"]', description)
    write('meta[property="og:title"]', title)
    write('meta[property="og:description"]', description)
    write('meta[name="twitter:title"]', title)
    write('meta[name="twitter:description"]', description)
    write('meta[name="robots"]', robots)
    document.head.querySelector('link[rel="canonical"]')?.setAttribute("href", `${ORIGIN}${path}`)
    return () => {
      document.title = previous.title
      write('meta[name="description"]', previous.description)
      write('meta[property="og:title"]', previous.ogTitle)
      write('meta[property="og:description"]', previous.ogDescription)
      write('meta[name="twitter:title"]', previous.twitterTitle)
      write('meta[name="twitter:description"]', previous.twitterDescription)
      write('meta[name="robots"]', previous.robots)
      document.head.querySelector('link[rel="canonical"]')?.setAttribute("href", previous.canonical)
    }
  }, [title, description, path, robots])
}
