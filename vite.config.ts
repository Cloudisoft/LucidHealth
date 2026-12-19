import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 1200,
    // three.js loads after first paint (lazy chunk): don't preload it from the HTML
    modulePreload: {
      resolveDependencies: (_file, deps, ctx) => (ctx.hostType === 'html' ? deps.filter((d) => !/three|r3f/.test(d)) : deps),
    },
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          r3f: ['@react-three/fiber', '@react-three/drei', '@react-three/postprocessing', 'postprocessing'],
        },
      },
    },
  },
})
