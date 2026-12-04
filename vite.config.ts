import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
// In dev the API runs on :8791 (scripts/dev.mjs); Vite forwards /api to it.
export default defineConfig({ plugins: [react()], server: { proxy: { '/api': 'http://localhost:8791' } } })
