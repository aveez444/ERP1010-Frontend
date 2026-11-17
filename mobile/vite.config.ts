/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
import { BASE, pwaPlugin } from './build/pwa';

// Local development: the app calls /api on its own address and Vite passes it on to the HR server,
// so no CORS setup is needed. HR_BACKEND_URL picks the server (default = the ERP backend on port 8010).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const backend = process.env.HR_BACKEND_URL || 'http://127.0.0.1:8010';
  return {
    // Served by the ERP site under /m/ (erp.apocorptech.com/m/). Phones opening the ERP are sent here (ERP index.html).
    base: BASE,
    plugins: [react(), pwaPlugin(env)],
    // 127.0.0.1 + fixed ports, so "adb reverse tcp:5190 tcp:5190" lets a USB phone open http://localhost:5190
    // (phones treat localhost as secure: GPS and "Install app" work without https).
    server: {
      host: '127.0.0.1',
      port: 5190,
      strictPort: true,
      proxy: { '/api': { target: backend, changeOrigin: true } },
    },
    // "npm run phone": the real production build (offline + installable) on port 5191, still using the local ERP.
    preview: {
      host: '127.0.0.1',
      port: 5191,
      strictPort: true,
      proxy: { '/api': { target: backend, changeOrigin: true } },
    },
    build: {
      // Lands inside the ERP's build output, so one Vercel deploy ships both (ERP package.json "build" runs this).
      outDir: '../dist/m',
      emptyOutDir: true,
      target: 'es2020',
      sourcemap: false,
      cssCodeSplit: true,
      chunkSizeWarningLimit: 400,
      rollupOptions: {
        // Libraries in their own file: they rarely change, so phones keep them cached across app updates.
        output: { manualChunks: (id) => (id.includes('node_modules') ? 'vendor' : undefined) },
      },
    },
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: ['./src/test/setup.ts'],
      css: false,
      restoreMocks: true,
      include: ['src/**/*.test.{ts,tsx}', 'build/**/*.test.ts'],
    },
  };
});
