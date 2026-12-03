import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/plus-jakarta-sans/latin-400.css'
import '@fontsource/plus-jakarta-sans/latin-500.css'
import '@fontsource/plus-jakarta-sans/latin-600.css'
import '@fontsource/plus-jakarta-sans/latin-700.css'
import './index.css'
import App from './App.tsx'
import { ThemeProvider } from './state/themeStore'
import { describeDatabaseError, ensureDatabaseReady } from './data/dbRecovery'

// Register Service Worker (production/PWA use)
// Path relatif terhadap base agar tetap benar saat dilayani dari sub-path
// (mis. https://<user>.github.io/StudyPlan/).
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {
      // SW registration failed silently
    })
  })
}

function renderFatalDatabaseError(error: unknown): void {
  const root = document.getElementById('root')
  if (!root) return
  const detail = describeDatabaseError(error)
  root.innerHTML = `
    <div style="min-height:100dvh;display:flex;align-items:center;justify-content:center;padding:24px;background:#F8F9FF;color:#1A1B26;font-family:'Plus Jakarta Sans',system-ui,sans-serif;text-align:center;">
      <div style="max-width:380px;">
        <h1 style="font-size:20px;font-weight:700;margin:0 0 8px;">Data lokal tidak bisa dibuka</h1>
        <p style="font-size:14px;line-height:1.6;color:#5b5f6e;margin:0 0 16px;">
          StudyPlan tidak dapat mengakses penyimpanan lokal di perangkat ini.
          Tutup tab StudyPlan lain, lalu muat ulang halaman.
        </p>
        <p style="font-size:12px;color:#8b8f9c;margin:0 0 20px;word-break:break-word;">${detail}</p>
        <button onclick="window.location.reload()" style="border:0;border-radius:12px;padding:12px 20px;font-weight:600;font-size:14px;background:#4F46E5;color:#fff;cursor:pointer;">
          Muat ulang
        </button>
      </div>
    </div>
  `
}

// Pastikan database sehat (atau sudah dipulihkan) sebelum React memuat data.
// Tanpa langkah ini, skema IndexedDB yang rusak membuat semua layar berhenti
// di skeleton tanpa pesan kesalahan.
async function bootstrap(): Promise<void> {
  const result = await ensureDatabaseReady()

  if (result.status === 'failed') {
    renderFatalDatabaseError(result.error)
    return
  }

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <ThemeProvider>
        <App />
      </ThemeProvider>
    </StrictMode>,
  )
}

void bootstrap()
