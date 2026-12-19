import { defineConfig } from 'vite'

// Builds the standalone motion film (film/) that scripts/render-film.mjs captures to video.
export default defineConfig({
  root: 'film',
  publicDir: '../public',
  build: { outDir: '../.film-dist', emptyOutDir: true, target: 'es2020' },
})
