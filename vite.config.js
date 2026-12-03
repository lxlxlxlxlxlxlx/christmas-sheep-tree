import { writeFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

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
