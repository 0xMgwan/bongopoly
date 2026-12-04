import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Absolute site URL for link-preview tags (WhatsApp and other crawlers need full URLs).
// SITE_URL wins; otherwise Vercel's production domain (exposed at build time); otherwise the known domain.
const site = (process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'https://bongopoly.vercel.app')).replace(/\/$/, '')

// In dev the API runs on :8791 (scripts/dev.mjs); Vite forwards /api to it.
export default defineConfig({
  plugins: [react(), { name: 'site-url', transformIndexHtml: html => html.replaceAll('%SITE_URL%', site) }],
  server: { proxy: { '/api': 'http://localhost:8791' } },
})
