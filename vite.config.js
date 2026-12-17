import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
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
