# Fase 0 — Fondasi: Setup Proyek, Design System & Layout Shell (F-00)

**Estimasi:** 1–2 hari · **Dependensi:** — · **Fitur terkait:** F-00 (dan fondasi semua fase)

## Tujuan
Menyiapkan proyek *mobile-first* yang bisa di-build & dijalankan, dengan design system sesuai PRD/Figma, layout shell (bottom navigation 5 tab), database lokal offline-first, dan baseline PWA.

## Tugas

### Infrastruktur & Build
- [ ] **[Infra]** `npm create vite@latest` (React + TS), setup Tailwind CSS, ESLint/Prettier, path alias `@/`.
- [ ] **[Infra]** Struktur folder sesuai `00 - Ringkasan & Arsitektur.md` bagian E.1.
- [ ] **[Infra]** Pindahkan 2 file `.md` ke `docs/` sebagai sumber spesifikasi (jangan dihapus dari root bila masih diinginkan sebagai acuan cepat).
- [ ] **[Infra]** `index.html`: `viewport` dengan `viewport-fit=cover`, `theme-color`, lang="id", manifest link.
- [ ] **[Infra]** PWA baseline: `public/manifest.webmanifest` (name StudyPlan, icons 192/512, standalone, portrait), service worker shell caching (Workbox atau manual sederhana).
- [ ] **[Infra]** Google Fonts vs self-host: unduh **Plus Jakarta Sans** subset latin, simpan di `public/fonts/`, definisikan `@font-face` + fallback system.

### Design System (tokens)
- [ ] **[UI]** `src/styles/tokens.css`: variabel warna sesuai PRD/Figma — `--color-primary:#2563EB`, `--color-text:#1A1B26`, `--color-surface:#FFFFFF`, `--color-bg:#F8F9FF`, `--color-success` (emerald), `--color-warning` (oranye deadline), `--color-danger` (merah prioritas tinggi), `--color-primary-container` (indigo lembut).
- [ ] **[UI]** Palet **Dark Mode** (`#1A1B26` sebagai bg/surface, kontras teks WCAG AA) — strategi: `darkMode:'class'` di Tailwind + CSS variables; `html.dark` toggle dari `settingsStore`.
- [ ] **[UI]** Tipografi: skala (display 32/heading 24/label 14/metadata 12), weight (SemiBold/Bold), `Plus Jakarta Sans`.
- [ ] **[UI]** Radius & shadow: card 16–24px, chip full-round, button 12–14px, shadow lembut (mis. `0 4px 16px rgba(26,27,38,.08)`).
- [ ] **[UI]** Primitif `components/ui/`: `Button` (variant primary/secondary/ghost/destructive, size), `Card`, `Chip`, `Badge` (variant warna prioritas), `Input`, `Select`, `Checkbox`, `Toggle` (biru ON sesuai Figma), `ProgressBar`, `SegmentedControl`, `Modal/Dialog`, `EmptyState`, `Skeleton`, `Toast`.

### Layout Shell & Navigasi
- [ ] **[UI]** `MobileShell`: kontainer maks ±480px di desktop (tengah), safe-area `env(safe-area-inset-*)`, tanpa mock status bar (pakai status bar asli perangkat).
- [ ] **[UI]** `BottomNav` 5 tab — **Home, Calendar, Tasks, Focus, Profile**; active state pill biru lembut; ikon inline SVG; tinggi ~75px; animasi transisi halus.
- [ ] **[UI]** `ScreenHeader` (TopAppBar) untuk sub-layar (tombol back + judul + subtitle).
- [ ] **[UI]** `FAB` 56px (untuk `/tasks`, arahkan ke `/tasks/new`).
- [ ] **[UI]** Router: rute sesuai tabel E.2; `ProtectedRoute` sederhana (redirect `/login` bila belum ada sesi) — boleh diaktifkan di Fase 1.

### Data & State
- [ ] **[Logic]** Daftarkan Dexie DB (`studyplan`) + schema v1: `users, courses, tasks, subtasks, focus_sessions, settings, sync_queue`.
- [ ] **[Logic]** Repositori dasar: `userRepo`, `courseRepo`, `taskRepo`, `focusRepo`, `settingsRepo` (CRUD + query helper `tasksByDate`, `coursesByDay`).
- [ ] **[Logic]** Zustand stores: `authStore`, `settingsStore` (theme + preferensi), `uiStore` (toast/global loading). Store tugas & kalender dibuat di fase masing-masing.
- [ ] **[Logic]** Default `settings` row saat pertama run (theme: system, focus 25m, break 5m).

## Kriteria Selesai
- Aplikasi *build* & jalan tanpa error (`npm run dev` + preview), tampil rapi pada viewport 360–430px.
- Navigasi 5 tab berfungsi & 60fps, memakai tipografi & palet sesuai design system.
- CRUD dasar pada IndexedDB berjalan offline (tes via DevTools offline).
- PWA bisa di-*install* di Chrome Android; aset & shell ter-cache.
- Dark mode mengikuti preferensi sistem (`prefers-color-scheme`) saat pertama kali.

## Referensi Desain
- Bottom nav: Home `1:626`, Calendar `1:86`, Tasks `1:439`, Focus (Gamifikasi) `1:1230`, Profile `1:1513`; versi dark: `8:102`, `8:298`, `8:652`, `8:1505`, `8:1306`.
- Palet & tipografi: PRD §5.4; verifikasi token warna via Figma Inspect (warna hardcoded di desain).

## Catatan Web
- Jangan pakai mock status bar iOS dari Figma; gunakan status bar asli + `safe-area-inset`.
- `touch-action`, `-webkit-tap-highlight-color` di-reset untuk feel native.
- Simpan preferensi tema di `settings` table (persisten), terapkan kelas `dark` tanpa reload.