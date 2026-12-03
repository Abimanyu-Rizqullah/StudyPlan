/**
 * Menghasilkan ikon PWA (SVG + PNG) dari satu desain master.
 * Jalankan: node scripts/generate-icons.mjs
 */
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const SIZES = [72, 96, 128, 144, 152, 192, 384, 512]
const OUT_DIR = path.resolve('public/icons')

const artwork = `
  <path d="M-176 -18 L0 -96 L176 -18 L0 60 Z" fill="#FFFFFF"/>
  <path d="M-120 24 L-120 104 C-120 104 -66 136 0 136 C66 136 120 104 120 104 L120 24 L0 88 Z" fill="#E0E7FF"/>
  <path d="M136 10 L136 132" stroke="#FBBF24" stroke-width="14" stroke-linecap="round"/>
  <circle cx="136" cy="150" r="20" fill="#FBBF24"/>
  <path d="M-48 128 L0 152 L48 128" fill="none" stroke="#2563EB" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>`

const svg = (size, maskable = false) => `<svg width="${size}" height="${size}" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#3B82F6" />
      <stop offset="100%" stop-color="#1E3A5F" />
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="${maskable ? 0 : 112}" fill="url(#bg)"/>
  <circle cx="400" cy="104" r="44" fill="#FFFFFF" opacity="0.12"/>
  <circle cx="104" cy="420" r="64" fill="#FFFFFF" opacity="0.08"/>
  <g transform="translate(256 ${maskable ? 256 : 244})${maskable ? ' scale(0.76)' : ''}">
    ${artwork}
  </g>
</svg>
`

await mkdir(OUT_DIR, { recursive: true })

for (const size of SIZES) {
  const markup = svg(size)
  await writeFile(path.join(OUT_DIR, `icon-${size}.svg`), markup)

  await sharp(Buffer.from(markup))
    .resize(size, size)
    .png({ compressionLevel: 9 })
    .toFile(path.join(OUT_DIR, `icon-${size}.png`))
}

for (const size of [192, 512]) {
  const markup = svg(size, true)
  await sharp(Buffer.from(markup))
    .resize(size, size)
    .png({ compressionLevel: 9 })
    .toFile(path.join(OUT_DIR, `maskable-${size}.png`))
}

console.log(`Ikon dibuat: ${SIZES.map((size) => `${size}px`).join(', ')} + maskable 192/512`)
