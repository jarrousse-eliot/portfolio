import { defineConfig } from 'vite'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { copyFileSync, existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

// Where the site is published: https://jarrousse-eliot.github.io/portfolio/
const SITE_ORIGIN = 'https://jarrousse-eliot.github.io'
const BASE = '/portfolio/'

/** Pages every visitor can open; project and article pages come from the data files. */
const STATIC_ROUTES = ['', 'formations', 'projects', 'blog', 'work', 'contact', 'legal']

const xmlEscape = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')

type SitemapEntry = { path: string; lastmod?: string }

/** Every public URL, with the date the file last changed when it is known. */
const sitemapEntries = (): SitemapEntry[] => {
  const today = new Date().toISOString().slice(0, 10)
  const entries: SitemapEntry[] = STATIC_ROUTES.map((route) => ({ path: route, lastmod: today }))

  const projectsFile = join(process.cwd(), 'src', 'data', 'projects.json')
  if (existsSync(projectsFile)) {
    const projects = JSON.parse(readFileSync(projectsFile, 'utf8')) as { title: string }[]
    for (const project of projects) {
      entries.push({ path: `projects/${encodeURIComponent(project.title)}`, lastmod: today })
    }
  }

  const postsDir = join(process.cwd(), 'content', 'blog')
  if (existsSync(postsDir)) {
    for (const file of readdirSync(postsDir)) {
      const match = /^(.+)\.(md|tex)$/i.exec(file)
      if (!match) continue

      const text = readFileSync(join(postsDir, file), 'utf8')
      const date = /^date:\s*(\d{4}-\d{2}-\d{2})\s*$/im.exec(text) ?? /\\date\{(\d{4}-\d{2}-\d{2})\}/.exec(text)
      entries.push({ path: `blog/${encodeURIComponent(match[1])}`, lastmod: date?.[1] })
    }
  }

  return entries
}

const sitemapXml = (): string => {
  const urls = sitemapEntries().map((entry) => {
    const loc = xmlEscape(`${SITE_ORIGIN}${BASE}${entry.path}`)
    const lastmod = entry.lastmod ? `\n    <lastmod>${entry.lastmod}</lastmod>` : ''
    return `  <url>\n    <loc>${loc}</loc>${lastmod}\n  </url>`
  })

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
}

/**
 * GitHub Pages has no server to rewrite deep links to index.html, so 404.html is the app itself.
 * sitemap.xml is written from the same data, so it lists every page the build publishes.
 */
const staticHosting = (): Plugin => {
  let outDir = ''
  let build = false

  return {
    name: 'static-hosting',
    configResolved(config) {
      outDir = config.build.outDir
      build = config.command === 'build'
    },
    closeBundle() {
      if (!build) return

      const index = join(outDir, 'index.html')
      if (!existsSync(index)) return

      copyFileSync(index, join(outDir, '404.html'))
      writeFileSync(join(outDir, 'sitemap.xml'), sitemapXml())
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react({
      babel: {
        plugins: [['babel-plugin-react-compiler']],
      },
    }),
    staticHosting(),
  ],
  base: BASE,
})
