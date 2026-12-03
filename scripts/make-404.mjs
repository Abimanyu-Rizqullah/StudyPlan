/**
 * Menyalin `dist/index.html` → `dist/404.html`.
 *
 * GitHub Pages mengembalikan 404 untuk path yang tidak dikenal, sehingga
 * deep-link SPA (mis. /StudyPlan/tasks/123 yang dibuka langsung/refresh)
 * akan gagal. Menyediakan 404.html = index.html membuat router client-side
 * tetap mengambil alih dan merender halaman yang benar.
 *
 * Jalankan setelah `vite build`: `npm run build && npm run make:404`
 */
import { copyFile } from 'node:fs/promises'
import path from 'node:path'

const distDir = path.resolve('dist')

try {
  await copyFile(path.join(distDir, 'index.html'), path.join(distDir, '404.html'))
  console.log('404.html dibuat dari dist/index.html (SPA fallback siap).')
} catch (error) {
  console.error('Gagal membuat 404.html — jalankan `npm run build` lebih dulu:', error.message)
  process.exit(1)
}