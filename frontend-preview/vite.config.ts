import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
export default defineConfig({
  plugins: [
    react(),
    tailwind(),
    {
      name: 'developer-prototype-alias',
      configureServer(server) {
        server.middlewares.use((request, _response, next) => {
          if (request.url?.split('?')[0] === '/desain-warga.html') {
            request.url = '/review' + request.url
          }
          next()
        })
      },
    },
  ],
  server: {
    host: 'localhost',
    port: 5173,
    proxy: {
      '/api/factcheck': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
    fs: { strict: true },
    watch: { ignored: ['**/review/**', '**/test-results/**', '**/playwright-report/**', '**/tests/**', '**/*.spec.ts', '**/*.md'] },
  },
  preview: { host: 'localhost' },
  build: { rollupOptions: { output: { manualChunks: { motion: ['motion/react'] } } } },
})
