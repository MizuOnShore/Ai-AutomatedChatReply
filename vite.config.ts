import { fileURLToPath, URL } from 'node:url';

import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

const frontendRoot = fileURLToPath(new URL('./frontend', import.meta.url));
const frontendSrc = fileURLToPath(new URL('./frontend/src', import.meta.url));
const frontendOutDir = fileURLToPath(new URL('./dist/frontend', import.meta.url));
const frontendCacheDir = fileURLToPath(new URL('./frontend/.vite-cache', import.meta.url));

export default defineConfig({
  root: frontendRoot,
  cacheDir: frontendCacheDir,
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': frontendSrc,
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/health': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: frontendOutDir,
    emptyOutDir: false,
  },
});
