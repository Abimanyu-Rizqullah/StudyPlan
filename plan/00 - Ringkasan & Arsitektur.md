# StudyPlan — Ringkasan Analisis & Arsitektur (Mobile-First Web App)

**Tanggal:** 1 Desember 2026
**Sumber acuan:** `PRD studyplan.md` + `daftar_fitur_teknis_studyplan.md` (folder proyek) + desain Figma `StudyPlan` (fileKey `ZgMMLeGPk1sRW5J1TYcC2P`)
**Dokumen ini adalah induk dari file `fase 0.md` … `fase 10.md`.**

---

## A. Keputusan yang Sudah Dikonfirmasi

| Aspek | Keputusan |
|---|---|
| Platform | **Mobile-first web app, berbasis PWA** (bukan native Flutter/RN) |
| Stack | **React 18 + TypeScript + Vite + Tailwind CSS + Zustand + Dexie.js (IndexedDB) + React Router** |
| Bahasa UI | **Bahasa Indonesia** (layout mengikuti Figma 1:1, copy diterjemahkan) |
| Fitur bergantung OS | Adaptasi web-only: Academic Alarm → Web Notifications + layar in-app; Focus Mode → versi web (self-blocker/overlay) |
| Tema | Light + Dark Mode aktif sejak awal (desain Figma sudah punya ±30 varian dark) |
| Offline | Offline-first via IndexedDB + service worker |

---

## B. Analisis Struktur Proyek Saat Ini

```
D:\OpenCode\Aplikasi StudyPlan\
├── PRD studyplan.md                  (176 baris — spesifikasi produk & KPI)
└── daftar_fitur_teknis_studyplan.md  (275 baris — breakdown F-00 s/d F-17 siap eksekusi)
```

**Temuan penting:**
1. **Belum ada kode aplikasi** — proyek *greenfield*; struktur folder harus dirancang dari nol.
2. Kedua dokumen menargetkan **aplikasi mobile native** (Flutter/RN + izin OS: AlarmManager, AccessibilityService, WidgetKit). Permintaan aktual adalah **web app mobile-first** → butuh adaptasi arsitektur (bagian F).
3. Tidak ada git repo, `package.json`, konfigurasi build, maupun design token file — semuanya masuk Fase 0.
4. Dokumentasi lengkap & konsisten dengan desain Figma (bottom nav 5 tab, skema DB, acceptance criteria) → bisa langsung dieksekusi bertahap.

---

## C. Pemahaman Dokumentasi (Ringkas)

### PRD v1.0
- **Problem:** pencatatan tercecer, prokrastinasi, distraksi HP (8,4 juta mahasiswa; riset 62 responden).
- **Solusi:** all-in-one academic planner + 2 fitur unggulan: **Academic Alarm (F-05)** & **Selective Focus Mode (F-06)**.
- **P0 (MVP):** F-01 Auth & Profil, F-02 Onboarding, F-03 Jadwal/Kalender, F-04 Tugas + Prioritas + Breakdown, F-05 Alarm, F-06 Focus, F-07 Penjadwalan Waktu Pengerjaan.
- **P1:** F-08 Google Classroom/Calendar sync, F-09 Load Balancing, F-10 Gamifikasi & Statistik, F-11 Pomodoro & Kustomisasi, F-12 Widget & Notifikasi Bertingkat, F-13 Dark Mode.
- **P2:** F-14 SIAKAD/BeSmart, F-15 AI Breakdown, F-16 RPS & IPK, F-17 Kolaborasi Kelompok.
- **NPR:** offline-first, ringan, 60fps, gratis & bebas iklan.
- **Design System PRD §5.4:** Primary `#2563EB`, Text `#1A1B26`, Surface `#FFFFFF`, Background `#F8F9FF`, font **Plus Jakarta Sans**, micro-interaction responsif.
- **Alur pengguna kunci:** Onboarding → Tambah Tugas (+Breakdown) → Alarm → Focus Mode; Smart Scheduling (§4.1–4.4).
- **Edge cases (§6.1):** izin ditolak (fallback notifikasi standar), mode senyap/DND, force-close saat fokus (catat `incomplete`), konflik sinkronisasi (butuh *source of truth*).

### Daftar Fitur Teknis
- **F-00 Fondasi:** tema + bottom nav 5 tab (`Home, Calendar, Tasks, Focus, Profile`) + skema DB (`users, courses, tasks, subtasks, focus_sessions`) + state management.
- Setiap fitur F-01…F-17 punya sub-tugas berlabel **[UI/Frontend]**, **[Backend/Logic]**, **[Integrasi API]** dan **Kriteria Selesai** — dipakai sebagai *Definition of Done* di setiap file fase.

---

## D. Referensi Desain Figma (Inventaris & Temuan)

- **±65 frame** dalam 1 halaman ("Page 1"), viewport **440×956 px**, gaya iOS (mock status bar & home indicator).
- **Light + Dark** untuk hampir semua layar.

### D.1 Inventaris Layar (versi Light)

| Layar (Figma) | Node ID | Mapping rute |
|---|---|---|
| Onboarding — Value Proposition | `170:81` | `/onboarding` (slide 1) |
| Onboarding — Feature Highlights | `170:99` | `/onboarding` (slide 2) |
| Login & Register | `1:4` | `/login` |
| Register | `4:20` | `/register` |
| Dashboard/Home — All task | `1:626` | `/` |
| Dashboard/Home — High priority | `165:572` | `/` (varian chip aktif) |
| Dashboard/Home — Today | `165:359` | `/` (varian chip aktif) |
| Calendar & Schedule | `1:86` | `/calendar` |
| Task List & Priority — All | `1:439` | `/tasks` |
| Task List & Priority — Completed | `137:37` | `/tasks?tab=completed` |
| Task List & Priority — High | `136:36` | `/tasks?tab=high` |
| Add New Task — High/Medium/Low | `1:1065` / `165:791` / `165:1129` | `/tasks/new`, `/tasks/:id` |
| Academic Alarm Pop-up | `1:821` | `/alarm` (fullscreen) |
| Focus Mode Screen (2 varian) | `1:933`, `196:104` | `/focus/session` (fullscreen, dark) |
| Gamification & Progress | `1:1230` | `/focus` (destinasi tab **Focus**) |
| Google Classroom sync (2 layar) | `47:74`, `4:14` | `/integrations/google-classroom` |
| Exit Focus Mode (dialog) | `4:17` | overlay di `/focus/session` |
| Profile & Settings | `1:1513` | `/profile` |
| Account & Security | `165:1307` | `/profile/account` |
| Notifications & Alarms | `165:1404` | `/profile/notifications` |
| App Integrations | `166:74` | `/profile/integrations` |
| Study & Focus Preferences | `166:122` | `/profile/study-focus` |
| Help & Support | `166:170` | `/profile/help` |
| Push notification (2 varian) | `4:23`, `25:722` | overlay/toast notifikasi H-3/H-1/H-0 |
| My Tasks — empty state | `4:26` | state kosong `/tasks` |
| Task completed reward | `4:29` | toast/overlay reward + XP |
| Workload warning | `4:32` | banner di `/calendar` |

**Dark mode (contoh Node ID):** Login `8:19`, Dashboard `8:102`/`178:312`/`178:102`, Calendar `8:298`, Task List `8:652`/`141:578`/`141:383`, Add Task `8:1027`/`165:1536`/`165:1704`, Alarm `8:1193`, Focus `25:773`/`8:2041`→`25:773`, Profile `8:1306`, Gamification `8:1505`, GC Sync `8:1789`/`47:239`, Settings dark `172:97`/`172:180`/`172:279`, Register `8:2041`, Empty state `8:2087`, Reward `8:2148`, Workload `8:1950`.

### D.2 Temuan Desain yang Memengaruhi Implementasi

1. **Bottom Nav 5 tab**: Home, Calendar, Tasks, **Focus**, Profile; active state = pill biru lembut.
2. **Tab "Focus" = hub Gamifikasi & Progress** (bukan langsung timer). Focus Mode (layar gelap) adalah sesi terpisah → rute `/focus` vs `/focus/session`.
3. **Kartu agenda** punya *left border indicator* warna: Primary Blue (kelas), Soft Indigo, Emerald (seminar), Error Red (deadline).
4. **Kalender**: grid bulanan, dual-dot tags (biru = kelas, oranye = deadline), legend, hari terpilah rounded.
5. **Prioritas**: High = merah ("Critical Impact"), Medium = oranye, Low = abu-abu/biru.
6. **Copy desain berbahsa Inggris** → kamus terjemahan disiapkan di Fase 1 (`src/constants/copy.ts`).
7. **Pola komponen berulang**: chip filter, segmented control, toggle switch biru, FAB 56px, sticky bottom CTA, empty state, reward toast, dialog konfirmasi.
8. **Warna di-hardcode di Figma** (tidak pakai Variables) → token diambil dari palet PRD + nama semantik lapisan Figma; verifikasi via Figma Inspect saat implementasi.
9. **Ilustrasi & gradien ambient** (onboarding, alarm waves) → gunakan SVG/CSS ringan, jangan aset berat.

---

## E. Arsitektur Komponen & Halaman

### E.1 Struktur Folder

```
studyplan/
├── docs/                        # 2 .md yang ada (pindahkan ke sini) + design-tokens.md (hasil ekstraksi Figma)
├── public/                      # manifest.webmanifest, sw.js, fonts/ (Plus Jakarta Sans subset), icons/
├── src/
│   ├── app/                     # main.tsx, router.tsx, providers.tsx, AppShell.tsx
│   ├── components/
│   │   ├── ui/                  # Button, Card, Chip, Badge, Input, Select, Checkbox, Toggle, Modal,
│   │   │                        #   ProgressBar, EmptyState, Skeleton, SegmentedControl, Dialog, Toast
│   │   └── layout/              # MobileShell, BottomNav, TopAppBar, SafeArea, FAB, ScreenHeader
│   ├── features/
│   │   ├── onboarding/          # OnboardingCarousel, ValuePropSlide, FeatureHighlightSlide
│   │   ├── auth/                # LoginScreen, RegisterScreen, useAuthStore
│   │   ├── home/                # HomeScreen, GreetingHeader, GamificationWidget, TodayScheduleHeroCard,
│   │   │                        #   UpcomingTasksSection, TaskMiniCard, HomeFilterChips
│   │   ├── calendar/            # CalendarScreen, MonthCalendarCard, CalendarDayCell, LegendRow,
│   │   │                        #   AgendaList, ScheduleCard, AddEditClassModal, SyncPill
│   │   ├── tasks/               # TaskListScreen, TaskSearchBar, TaskFilterTabs, TaskCard,
│   │   │                        #   TaskFormScreen, TaskFormSections (Title/Course/Deadline/Priority/Estimate),
│   │   │                        #   BreakdownStepsEditor, ReminderAlarmCard, SubtaskRow
│   │   ├── focus/               # FocusHubScreen (Gamification), FocusSessionScreen, PomodoroRing,
│   │   │                        #   DeepWorkHeader, SoundAmbienceToggle, AppBlockerCard, BlockedAppToggle,
│   │   │                        #   ExitFocusDialog, WeeklyStudyChart, BentoStats, BadgeGrid, StreakHeroCard
│   │   ├── alarm/               # AlarmScreen, AlarmTimeBadge, AlarmWaves, SessionSpecCard, AlarmActionPanel
│   │   ├── profile/             # ProfileScreen, StudentInfoCard, SettingsGroup, SettingsRow, LogoutButton
│   │   └── settings/            # AccountSecurityScreen, NotificationsAlarmsScreen, AppIntegrationsScreen,
│   │                            #   StudyFocusPreferencesScreen, HelpSupportScreen
│   ├── data/                    # dexie.ts (schema), repositories/ (taskRepo, courseRepo, focusRepo, userRepo)
│   ├── state/                   # authStore, taskStore, courseStore, focusSessionStore, settingsStore, uiStore
│   ├── lib/                     # scheduling/gapFinder.ts, xp.ts, streak.ts, notifications.ts,
│   │                            #   date.ts, syncQueue.ts (persiapan F-08), id.ts
│   ├── styles/                  # tokens.css (desain token), globals.css
│   ├── constants/               # copy.ts (kamus teks ID), routes.ts, queryKeys.ts
│   └── types/                   # User, Course, Task, Subtask, FocusSession, Settings…
├── tests/                       # unit (gapFinder, xp, streak), e2e (Playwright mobile)
└── .env.example                 # Google Client ID, dll.
```

### E.2 Peta Rute ↔ Layar

| Route | Layar Figma | Catatan |
|---|---|---|
| `/onboarding` | `170:81`, `170:99` | 2 slide; skip jika `hasCompletedOnboarding` |
| `/login`, `/register` | `1:4`, `4:20` | Google Sign-In (GIS) |
| `/` | `1:626`/`165:572`/`165:359` | Home |
| `/calendar` | `1:86` | + modal Add/Edit Class, SyncPill (state saja) |
| `/tasks` | `1:439`, `137:37`, `136:36` | tab: all/today/high/completed |
| `/tasks/new`, `/tasks/:id` | `1:1065`/`165:791`/`165:1129` | form tugas |
| `/focus` | `1:1230` | hub gamifikasi/statistik (tab Focus) |
| `/focus/session` | `1:933`, `196:104` | sesi fullscreen, dark |
| `/alarm` | `1:821` | alarm fullscreen |
| `/profile` | `1:1513` | + 5 sub-layar settings |
| overlay | `4:23`/`25:722`, `4:29`, `4:32`, `4:17` | notifikasi, reward, workload warning, exit dialog |

### E.3 Model Data (Dexie/IndexedDB)

| Tabel | Field |
|---|---|
| `users` | id, name, email, nim, semester, program, avatar, xp, level, streak, lastStreakAt |
| `courses` | id, code, name, lecturer, room, colorToken, dayOfWeek, startTime, endTime, startDate?, endDate?, createdAt |
| `tasks` | id, title, courseId, deadline, priority (high/medium/low), estimateMin, status (pending/in_progress/completed), scheduledStart?, reminderEnabled, syncId?, conflictFlag? |
| `subtasks` | id, taskId, title, done, position |
| `focus_sessions` | id, taskId?, startedAt, endedAt?, durationSec, status (running/completed/aborted/incomplete), mode (pomodoro/deep) |
| `settings` | theme (light/dark/system), focusMin, breakMin, longBreakMin, cycles, blockedApps[], allowedApps[], hasCompletedOnboarding |
| `sync_queue` (persiapan F-08) | id, entity, entityId, op, payload, createdAt, status |

### E.4 Design Tokens (Tailwind + CSS Variables)

```
brand:        primary #2563EB | primaryContainer (indigo lembut) | text #1A1B26 | surface #FFFFFF | background #F8F9FF
semantic:     success/emerald (streak, checkbox, PROTECTED) | warning/orange (deadline dot) | danger/red (High priority)
dark:         bg/surface #1A1B26 + kontras teks WCAG AA
font:         Plus Jakarta Sans (self-host, subset latin) — hierarchy: display/heading/label/metadata
radius:       card 16–24px, chip full, button 12–14px | shadow lembut | safe-area env(safe-area-inset-*)
motion:       transisi 150–250ms; target 60fps
a11y:         touch target ≥44px, kontras ≥4.5:1
```

---

## F. Adaptasi Native → Web (Catatan Teknis Utama)

| Fitur native (PRD §5) | Solusi web (PWA) | Batasan & mitigasi |
|---|---|---|
| Academic Alarm fullscreen + suara + getaran (`SCHEDULE_EXACT_ALARM`, `USE_FULL_SCREEN_INTENT`) | Web Notifications API + Wake Lock API + layar `/alarm` in-app; suara `<audio>`; getar `navigator.vibrate` (Android Chrome) | Tidak muncul di atas *lock screen*; butuh PWA ter-install + izin notifikasi; paling reliable saat app terbuka |
| Penjadwalan background (`AlarmManager`/`WorkManager`) | Service worker + logika foreground; **push FCM Web** untuk andal saat app tutup | Exact alarm tidak ada di web → tahapkan push ke Fase 9 (F-12) |
| **App Blocker** (`UsageStatsManager`/`AccessibilityService`) | **Tidak tersedia di web.** Focus Mode web = overlay in-app + deteksi `visibilitychange` + daftar aplikasi bersifat informasional/self-report | Kalau blocking wajib kelak: bungkus **Capacitor/TWA** (arsitektur PWA sudah menyiapkan migrasi) |
| Homescreen Widget (F-12) | PWA install + app shortcuts + badge | Widget penuh mustahil; alternatif install prompt + shortcut |
| Offline DB (SQLite/Hive) | IndexedDB via Dexie.js + sync queue | Setara offline-first |
| Ukuran app <50 MB | Lite: target bundle awal <500 KB gzip (font subset, lazy route) | Web jauh di bawah batas |

---

## G. Roadmap Ringkas

| Fase | Isi | Fitur | Estimasi | Dependensi |
|---|---|---|---|---|
| 0 | Fondasi, design system, layout shell, DB, PWA baseline | F-00 | 1–2 hari | — |
| 1 | Onboarding & Autentikasi | F-01, F-02 | 2 hari | 0 |
| 2 | Dashboard/Home | F-03/F-04/F-10 (UI) | 2–3 hari | 0,1 |
| 3 | Calendar & Schedule | F-03 | 3 hari | 0 |
| 4 | Manajemen Tugas & Breakdown | F-04 | 3–4 hari | 0 |
| 5 | Academic Alarm & Focus Mode (adaptasi web) | F-05, F-06 | 4–5 hari | 2,3,4 |
| 6 | Smart Scheduling + Overload Warning (UI) | F-07, F-09 UI | 3 hari | 3,4 |
| 7 | Gamifikasi & Progress | F-10 | 2–3 hari | 5 |
| 8 | Profile & Settings (termasuk tema & Pomodoro) | F-11, F-13 | 2–3 hari | 1 |
| 9 | Notifikasi bertingkat, edge cases, polish, audit | F-12 (adaptasi) | 3–4 hari | 5 |
| 10 | Iterasi P1/P2 (opsional) | F-08, F-09 engine, F-14…F-17 | — | 0–9 |

**Total MVP (Fase 0–9): ± 4–5 minggu** untuk 1 developer; ±3 minggu jika 2 developer.

---

## H. Metrik & Definition of Done Global

- **Fungsional:** sesuai *Kriteria Selesai* di `daftar_fitur_teknis_studyplan.md` per fase.
- **Performa web:** LCP < 2,5s, INP < 200ms, animasi 60fps, Lighthouse mobile ≥ 90, bundle awal < 500 KB gzip.
- **Offline:** seluruh alur inti (lihat tugas, tambah tugas, centang sub-task, start fokus) berjalan tanpa koneksi.
- **Aksesibilitas:** kontras WCAG AA, touch target ≥44px, navigasi keyboard dasar.
- **KPI produk (target PRD):** SUS ≥ 75, Task Completion ≥ 95%, Focus Mode ≥ 3×/minggu untuk 60% pengguna aktif, D30 retention ≥ 35%.

---

## I. Cara Pakai Dokumen Fase

Setiap `fase N.md` berisi: tujuan, tugas bertanda centang (bertag [UI]/[Logic]/[Infra]), referensiNode Figma, kamus copy Indonesianya, kriteria selesai, dan catatan penyesuaian web. Kerjakan berurutan dari Fase 0; jangan mulai fase yang dependensinya belum selesai.