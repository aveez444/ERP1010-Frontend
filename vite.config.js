import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Big libraries get their own files. They change rarely, so browsers keep them cached across releases,
// and screens that don't draw charts or PDFs never download those libraries at all.
const VENDOR_CHUNKS = [
  ['vendor-react', ['react', 'react-dom', 'react-router', 'react-router-dom', 'scheduler', '@tanstack']],
  ['vendor-charts', ['recharts', 'd3-', 'victory-vendor', 'decimal.js-light', 'es-toolkit', 'immer', 'reselect', '@reduxjs', 'react-redux', 'redux']],
  ['vendor-pdf', ['jspdf', 'jspdf-autotable', 'html2canvas', 'dompurify', 'canvg', 'fflate', 'core-js']],
  ['vendor-motion', ['framer-motion', 'motion-dom', 'motion-utils']],
  ['vendor-http', ['axios']],
]

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          // Vite's tiny lazy-load helper must sit in an always-loaded chunk, or it drags a big one into the first screen
          if (id.includes('vite/preload-helper') || id.includes('commonjsHelpers')) return 'vendor-react'
          if (!id.includes('node_modules')) return undefined
          const pkg = id.split('node_modules/').pop()
          for (const [chunk, prefixes] of VENDOR_CHUNKS) {
            if (prefixes.some(p => pkg.startsWith(p.endsWith('-') ? p : `${p}/`))) return chunk
          }
          return undefined
        },
      },
    },
  },
})
