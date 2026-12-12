import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Relative base + hash routing: the built site works from any path (GitHub Pages project URL, a sub-folder, a file
// server) without configuration. The library packages are consumed as TypeScript sources, like every app here.
export default defineConfig({
  base: './',
  plugins: [react()],
  server: { port: 8791, fs: { allow: ['../..'] } },
  build: { outDir: 'dist', chunkSizeWarningLimit: 1500 },
})
