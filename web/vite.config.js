import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const shared = fileURLToPath(new URL('../shared', import.meta.url))

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@shared': shared } },
  server: {
    port: 5174,
    fs: { allow: ['.', shared] },
    // The API runs on :8787 in dev; the browser talks to one origin so cookies just work.
    proxy: { '/api': 'http://localhost:8787', '/auth': 'http://localhost:8787' },
  },
})
