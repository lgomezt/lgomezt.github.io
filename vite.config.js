import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { PAGES } from './src/constants/pages.js'

const SITE = 'https://lgomezt.github.io'

const escape = (text) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

function pageHtml(html, page) {
  const url = SITE + page.path
  const tags = [
    `<title>${escape(page.title)}</title>`,
    `<meta name="description" content="${escape(page.description)}">`,
    `<link rel="canonical" href="${url}">`,
    ...Object.entries({
      'og:type': 'website',
      'og:url': url,
      'og:title': page.title,
      'og:description': page.description,
      'og:image': SITE + encodeURI(page.image),
    }).map(([name, value]) => `<meta property="${name}" content="${escape(value)}">`),
    `<meta name="twitter:card" content="${page.path.split('/').length > 2 || page.path === '/mxc' ? 'summary_large_image' : 'summary'}">`,
  ]
  return html.replace(/<title>.*<\/title>/, () => tags.join('\n    '))
}

// GitHub Pages answers 404 for an address without a file, even though the app can show it.
// Both forms are written: /about.html for /about, and /about/index.html for /about/.
function writePages() {
  return {
    name: 'write-pages',
    apply: 'build',
    enforce: 'post',
    generateBundle(options, bundle) {
      const index = bundle['index.html']
      const html = index.source
      for (const page of PAGES) {
        const source = pageHtml(html, page)
        if (page.path === '/') index.source = source
        for (const path of [page.path, ...(page.also ?? [])]) {
          if (path === '/') continue
          for (const fileName of [`${path.slice(1)}.html`, `${path.slice(1)}/index.html`]) {
            this.emitFile({ type: 'asset', fileName, source })
          }
        }
      }
    },
  }
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), writePages()],
  base: '/', // Root domain for lgomezt.github.io
  server: {
    fs: {
      deny: ['.env', '.env.*', '*.{crt,pem}', '**/.research-drafts/**', '**/.site-drafts/**'],
    },
  },
  resolve: {
    alias: {
      'lucide-react': fileURLToPath(new URL('./src/utils/icons.jsx', import.meta.url)),
    },
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
  },
})
