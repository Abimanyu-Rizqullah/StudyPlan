import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { fileURLToPath, URL } from 'node:url'

/**
 * Base path aset hasil build.
 *
 * - Default `/` untuk dev & deploy di root (Vercel, Netlify, self-host).
 * - Di GitHub Actions otomatis memakai `/<nama-repo>/` karena GitHub Pages
 *   menyajikan project site di sub-path, bukan root domain.
 * - Bisa dioverride manual: `BASE_PATH=/app/ npm run build`.
 *
 * Base harus ABSOLUT (bukan './') agar deep-link SPA tetap jalan: file HTML
 * yang dilayani di /<repo>/tasks/new akan mencari aset di /<repo>/assets/…
 */
function resolveBase(): string {
  if (process.env.BASE_PATH) return process.env.BASE_PATH

  if (process.env.GITHUB_ACTIONS === 'true' && process.env.GITHUB_REPOSITORY) {
    const repo = process.env.GITHUB_REPOSITORY.split('/')[1]
    if (repo) return `/${repo}/`
  }

  return '/'
}

// https://vite.dev/config/
export default defineConfig({
  base: resolveBase(),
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