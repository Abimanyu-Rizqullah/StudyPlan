import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { fileURLToPath, URL } from 'node:url'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    // Bundle utama ~183 KB gzip; batas dinaikkan agar warning ukuran tidak
    // menyamarkan kegagalan build yang sebenarnya.
    chunkSizeWarningLimit: 700,
  },
})
