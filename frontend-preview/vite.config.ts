import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
export default defineConfig({
  plugins: [react(), tailwind()],
  server: {
    host: 'localhost',
    port: 5173,
    fs: { strict: true },
    watch: { ignored: ['**/review/**', '**/test-results/**', '**/playwright-report/**', '**/tests/**', '**/*.spec.ts', '**/*.md'] },
  },
  preview: { host: 'localhost' },
  build: { rollupOptions: { output: { manualChunks: { motion: ['motion/react'] } } } },
})
