import { cpSync, writeFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Keep the runtime paired with the pinned JS package. Pages serves these on demand.
cpSync('node_modules/@mediapipe/tasks-vision/wasm', 'public/vision/wasm', { recursive: true })

export default defineConfig({
  base: './',
  plugins: [
    react(),
    {
      name: 'github-pages-nojekyll',
      closeBundle() { writeFileSync('docs/.nojekyll', '') },
    },
  ],
  build: { outDir: 'docs', emptyOutDir: true },
})
