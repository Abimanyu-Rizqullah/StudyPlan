# StudyPlan

Perencana akademik offline-first untuk mahasiswa: jadwal kuliah, daftar tugas, Focus Mode Pomodoro, alarm akademik, dan gamifikasi ringan.

Dibangun dengan **React 19 + TypeScript + Vite**, **Tailwind CSS v4**, **Zustand**, dan **Dexie (IndexedDB)**. Dapat dipasang sebagai PWA dan tetap berfungsi tanpa internet.

## Menjalankan

```bash
npm install
cp .env.example .env   # isi VITE_GOOGLE_CLIENT_ID untuk Google Sign-In (opsional)
npm run dev
```

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server pengembangan (Vite) |
| `npm run build` | Typecheck + build produksi |
| `npm run preview` | Melayani hasil build (PWA/service worker aktif) |
| `npm run typecheck` | Cek TypeScript saja |
| `npm run lint` | Lint dengan oxlint |

## Struktur

```
src/
  app/          Router + layout global (guard onboarding & auth)
  components/   UI primitif dan layout (MobileShell, BottomNav, dst.)
  constants/    Konstanta rute (ROUTES)
  data/         Dexie schema + repositories
  features/     Layar per domain: onboarding, auth, home, tasks, calendar, focus, alarm, profile, settings
  lib/          Utilitas (scheduling, password hashing, Google auth)
  state/        Zustand stores (auth, settings, theme, ui)
  types/        Tipe domain
public/         Manifest PWA, service worker, ikon, font
docs/           Catatan internal & status pekerjaan
plan/           Spesifikasi fase pengembangan
scripts/        Utilitas (generate ikon PWA)
tests/          Rencana unit (Vitest) & E2E (Playwright) — belum dipasang
```

## Fase & dokumen acuan

- `plan/00 - Ringkasan & Arsitektur.md` — arsitektur dan rencana fase
- `plan/fase 0.md` … `plan/fase 10.md` — rincian tugas per fase
- `docs/PRD studyplan.md` — kebutuhan produk
- `docs/fase-0-sisa-tugas.md` — catatan sisa pekerjaan Fase 0

## Catatan pengembangan

- Data (profil, tugas, jadwal, sesi fokus) disimpan lokal di IndexedDB; logout tidak menghapus data tugas.
- Kata sandi lokal disimpan sebagai hash SHA-256 (bukan plaintext) — ini simulasi karena belum ada backend.
- Google Sign-In memakai Google Identity Services. Tanpa `VITE_GOOGLE_CLIENT_ID`, tombol Google menawarkan **mode lokal**.
- Regenerasi ikon PWA: `node scripts/generate-icons.mjs` (membutuhkan `sharp`).
