# Fase 0 — Sisa Pekerjaan (diperbarui 2 Desember 2026)

**Dokumen ini hanya berisi item yang MASIH bermasalah/sisa.** Semua yang sudah selesai dan
terverifikasi diringkas singkat di bagian "Yang Sudah Final" supaya tidak dikerjakan ulang.
Acuan tetap `plan/fase 0.md` dan `docs/design-tokens.md`.

---

## Status Saat Ini (hasil verifikasi read-only + uji browser)

| Aspek | Status |
|---|---|
| `npm run typecheck` | ✅ 0 error |
| `npm run lint` (oxlint) | ✅ 0 error — 15 warning (non-fatal, lihat §P2.2) |
| `npm run build` | ✅ Sukses |
| Smoke test end-to-end (register → buat tugas → alarm → fokus → selesaikan sesi) | ✅ Jalan, **0 console error** — **perlu diulang dari DB lama** setelah patch P0.1 (lihat §Sisa) |
| Blocker fungsional | ✅ **0 blocker** — patch P0.1 (Dexie) + P1.1 (padding) + P2.4 (`confirmExit` await) sudah diterapkan |
| Sisa pemeriksaan | 🟡 Uji DB lama (tanpa `deleteDatabase`), screenshot 360/430 8 layar, Lighthouse 10 rute (§P2.1), cek offline (SW) + font — lihat §Sisa di bawah |

> **Catatan penting:** patch P0.1 + P1.1 sudah diterapkan di kode dan **typecheck/lint/build
> kembali bersih (0 error)**. Yang tersisa adalah **verifikasi runtime di browser** agar
> hasil patchnya benar-benar terkonfirmasi sebelum masuk Fase 1.

---

## Sisa yang Masih Perlu Dikerjakan (wajib sebelum Fase 1)

Semua **perbaikan kode sudah selesai** (P0.1, P1.1, P2.4). Yang belum adalah **verifikasi
nyata di browser** — tidak ada satupun yang bermasalah/salah lagi di kode:

| # | Item | Status | Cara verifikasi |
|---|---|---|---|
| 1 | Uji dari **DB lama** (jangan `indexedDB.deleteDatabase`) | ⏳ Belum | Buka app → 0 `UpgradeError` di console, setelan & tugas terbaca; buat/hapus 1 tugas + 1 mata kuliah, reload, data tetap ada; `indexedDB.open('studyplan').version` sesuai skema final |
| 2 | Visual 360px & 430px, 8 rute + sticky search `/tasks` + `/focus/session` & `/alarm` di 360×640 | ⏳ Belum | Screenshot before/after; jarak header → kartu pertama konsisten 20px; tidak ada konten terpotong/overflow horizontal |
| 3 | Lighthouse 1.0 (A11y/Best Practices/SEO) untuk 10 rute §P2.1 | ⏳ Belum | Jalankan `browser.lighthouse` — kini di **mode Code**, laporan bisa ditulis |
| 4 | Offline (DevTools): data + aset + `alarm.ogg` tetap tersaji dari Service Worker | ⏳ Belum | Reload dengan offline aktif |
| 5 | `document.fonts.check('16px "Plus Jakarta Sans"')` → `true` | ⏳ Belum | Console browser |
| 6 | Centang checklist final + mulai Fase 1 | ⏳ Menunggu 1–5 | Setelah semua ✅ |

Opsional (tidak memblokir): rapikan 15 warning oxlint yang tersisa (`HomeScreen.tsx:32/35`,
`TaskFormScreen.tsx:57-58`), pasang Vitest/Playwright (P2.3), fitur break Pomodoro (milik
fase berikutnya).

---

## Yang Sudah Final — JANGAN Dikerjakan Ulang

Semua item di bawah sudah dilakukan dan sudah diverifikasi di browser (kecuali patch terakhir
P0.1/P1.1/P2.4 yang baru terverifikasi di level typecheck-lint-build — uji browsernya
tercantum di §Sisa):

- **Rantai Alarm → Focus Mode pakai data asli** (`FocusSessionScreen.tsx`): `TASK_OPTIONS` mock dihapus, taskId dibaca dari `useParams()` **dan** `location.state`, `EmptyState` saat belum ada tugas, `completeSession` sudah *function declaration*.
  Terverifikasi: buat tugas → `/alarm/<uuid>` → "Mulai Focus Mode" → judul & estimasi tugas asli tampil; baris `focusSessions` tersimpan dengan `taskId` = UUID asli (bukan `'1'`).
- **Audio alarm lokal offline-ready**: `public/sounds/alarm.ogg` (4,4 KB) dipakai di `AlarmScreen.tsx:21` dan `FocusSessionScreen.tsx:63` — tidak ada lagi URL `actions.google.com`. Terverifikasi 200 OK, `audio/ogg`.
- **AlarmScreen scroll aman** (`AlarmScreen.tsx:85-86`): `.screen-scroll` + wrapper `flex min-h-full flex-col items-center justify-center`.
- **`COPY` dipakai** di `FocusSessionScreen.tsx` (169/181/182/184/248/258) dan `AlarmScreen.tsx:194-196` → bukan *dead code*.
- **Sisa `mb-4` header sudah dibersihkan** (sekarang `mb-3`); `manifest.screenshots` sudah dihapus; folder kosong (`public/fonts/`, `src/assets/`, `src/hooks/`, `public/favicon.svg`) sudah dibersihkan.
- **`src/lib/scheduling/gapFinder.ts`**, **`tests/README.md`**, **`docs/db-migrations.md`** sudah dibuat; 6 komentar `// TODO Fase 10 (F-08)` sudah ada di `taskRepo`/`courseRepo`.
- `.screen-scroll` dipakai konsisten di 14 layar; `MobileShell.tsx:23` tanpa `pb-[90px]` ganda; heading `mb-3`; `EmptyState` `py-10`; kartu statistik Profil `divide-x` + `px-2`; skrip pre-paint tema `index.html:15-27`; alias `@/`; single router; guard onboarding; font self-host; ikon PWA + maskable; `package.json` = `studyplan@0.1.0`.

---

# 🟢 P0 — Blocker (sudah ditutup di kode, sisa verifikasi saja)

## P0.1 — ✅ SELESAI (kode + docs) — menunggu verifikasi DB lama

> **Status 2 Desember 2026:** seluruh blok `this.version(2).stores({...}).upgrade(...)` sudah
> **dihapus**; `version(1)` kembali menjadi satu-satunya skema dengan primary key ASLI
> `++id` untuk `users`, `courses`, `tasks`, `subtasks`, `focusSessions`, `syncQueue` dan `id`
> untuk `settings`. `docs/db-migrations.md` sudah ditulis ulang sesuai keputusan akhir.
> Tinggal **verifikasi runtime dari DB lama** (buka app tanpa `deleteDatabase`, pastikan 0
> `UpgradeError`, CRUD jalan setelah reload) — butuh jendela browser, dijalankan sebelum Fase 1.

**Arsip masalah awal — File:** `src/data/dexie.ts:25-42`

**Masalah:** skema diubah dari `'++id, ...'` menjadi `'id, ...'` **dan** versi dinaikkan ke
`version(2)` + `.upgrade()`. Ternyata Dexie **tidak mendukung** perubahan `keyPath` /
`autoIncrement` antar versi. Bukti di source:

```
node_modules/dexie/dist/dexie.js:3833
throw new exceptions.Upgrade('Not yet support for changing primary key');
```

**Akar masalah & bukti (trace `node_modules/dexie/dist/dexie.js` v4.4.7):**

| Lokasi di Dexie | Yang terjadi |
|---|---|
| `getSchemaDiff` (baris 3904-3932) | `oldDef.primKey.auto !== newDef.primKey.auto` → `change.recreate = true`, tabel masuk `diff.change` |
| `updateTablesAndIndexes` (baris 3831-3834) | karena `change.recreate` → **`throw new exceptions.Upgrade('Not yet support for changing primary key')`** |
| `verifyInstalledSchema` (baris 4014-4018) | `false` saat schema terpasang ≠ schema yang dideklarasikan |

**Hasil uji empiris (di browser, bukan teori):**

| Skenario | Hasil |
|---|---|
| DB **baru** (belum ada) | ✅ Berhasil, `verno = 2` |
| DB **lama** v1 dengan `++id` | 🔴 **`UpgradeError: Not yet support for changing primary key`** |
| **Aplikasi nyata** dengan DB lama | 🔴 `DexieError` dilempar **2× dari `src/state/settingsStore.ts:27`** → `loadSettings()` gagal → setelan & tugas tidak bisa dibaca → pengguna terlempar ke `/onboarding` |

**Akibat:** app hanya jalan untuk pengguna **baru**. Siapa pun yang sudah pernah memakai app
sebelumnya — termasuk saat pengujian — **datanya tidak bisa diakses sampai DB dihapus manual**.
Ini regresi paling serius dari seluruh sesi perbaikan.

**Koreksi penting:** saran pada catatan sebelumnya (`version(2) + .upgrade()`) ternyata
**kurang tepat** — `.upgrade()` bukanlah jalur yang mengganti object store. Perbaikannya ada
di **desain skema**, bukan di isi `.upgrade()`.

### Pilihan perbaikan

**Opsi A — direkomendasikan, paling aman (1 file):**
Kembalikan `src/data/dexie.ts` ke bentuk asli: hapus seluruh blok
`this.version(2)...upgrade(...)`, dan pastikan `version(1)` memakai `'++id, ...'` untuk 6
tabel (`users`, `courses`, `tasks`, `subtasks`, `focusSessions`, `syncQueue`) serta
`settings: 'id'`.
Alasan aman: semua repo selalu mengirim `id` UUID eksplisit (`crypto.randomUUID()`), jadi
auto-increment tidak pernah dipakai — `++id` berperilaku praktis sama dengan `id`.

**Opsi B:** tetap 2 versi, tapi v2 memakai **primary key yang sama** (`'++id, ...'`) dan
hanya menambah/mengubah index — ini yang didukung Dexie.

**Opsi C:** bila benar-benar ingin `id`, gunakan **nama tabel baru** di v2 (mis. `tasksV2`),
salin data, hapus tabel lama — satu-satunya cara resmi, tapi refactor besar.

Setelah perbaikan, **koreksi `docs/db-migrations.md`**: ganti isi "Riwayat Versi"/"Uji
Bersih" agar mencatat keputusan akhir (skema mempertahankan `++id`; versi baru hanya boleh
mengubah/menambah index, bukan keyPath).

**✅ Sudah dilakukan:** Opsi A dijalankan (`version(2)` + `.upgrade()` dihapus seluruhnya) dan
`docs/db-migrations.md` sudah diperbarui — tabel "Riwayat Versi" kini hanya memuat `v1`
(`++id`), plus catatan bahwa Dexie tidak mendukung perubahan keyPath antar versi dan versi
baru hanya boleh mengubah/menambah index.

**Verifikasi:** uji **dari DB yang sudah ada** (jangan dihapus) → app terbuka normal, tugas
& setelan terbaca, **tidak ada** `UpgradeError` di console; CRUD tugas/mata kuliah tetap
jalan setelah reload; `indexedDB.open('studyplan').version` sesuai skema final.

---

# 🟠 P1 — Sebelum Fase 1/2

## P1.1 — ✅ SELESAI (kode) — menunggu verifikasi visual 360/430

> **Status 2 Desember 2026:** `.screen-scroll` kini memakai
> `@apply flex-1 overflow-y-auto px-4 pt-5 pb-24 space-y-5` (padding atas 20px global).
> Kelas `pt-6` yang menumpuk sudah dihapus dari `FocusSessionScreen.tsx`,
> `BadgeDetailScreen.tsx`, dan `LegalScreen.tsx`; `EmptyState.tsx` diubah `px-4` → `px-2`.
> Seabelas layar lain tidak disentuh karena otomatis ikut beres. Tersisa **verifikasi
> screenshot** di 360px & 430px untuk 8 rute (lihat di bawah).

**Arsip masalah awal — File:** `src/styles/globals.css:65-67`

**Masalah:** `.screen-scroll` hanya punya padding kiri-kanan, **tanpa padding atas**:

```css
.screen-scroll {
  @apply flex-1 overflow-y-auto px-4 pb-24 space-y-5;   /* ← tidak ada pt */
}
```

Jarak atas hanya ditambal **manual per-file** di 3 layar (`pt-6`), sementara 12 layar lain
tidak mendapat apa pun → kartu pertama menempel langsung ke garis bawah `ScreenHeader`,
persis seperti pada halaman **Bantuan & Dukungan (Aksi Cepat)**.

| Sudah dapat jarak atas (ad-hoc) | Belum dapat (0 px) |
|---|---|
| `src/features/focus/FocusSessionScreen.tsx:177` | `src/features/settings/HelpSupportScreen.tsx:49` ← yg terlihat di screenshot |
| `src/features/focus/BadgeDetailScreen.tsx:42` | `src/features/settings/AccountSecurityScreen.tsx:70`, `NotificationsAlarmsScreen.tsx:20`, `AppIntegrationsScreen.tsx:61`, `StudyFocusPreferencesScreen.tsx:94` |
| `src/features/misc/LegalScreen.tsx:65` | `src/features/home/HomeScreen.tsx:95`, `src/features/calendar/CalendarScreen.tsx:162`, `src/features/tasks/TasksScreen.tsx:130`, `src/features/focus/FocusHubScreen.tsx:92`, `src/features/profile/ProfileScreen.tsx:38`, `src/features/tasks/TaskFormScreen.tsx:159`, `src/features/alarm/AlarmScreen.tsx:85` |

Header sendiri sudah benar (`py-3 safe-top`), jadi ini murni soal jarak konten di bawah header.

**Keputusan nilai (sudah disetujui): `pt-5` = 20px** — sesuai skala "Section → section = 20px"
yang sudah tertulis di `docs/design-tokens.md`.

**Perbaikan (4 file):**
1. `src/styles/globals.css:66` →
   `@apply flex-1 overflow-y-auto px-4 pt-5 pb-24 space-y-5;`
2. Hapus `pt-6` yang kini menumpuk (jadikan `className="screen-scroll"`):
   - `src/features/focus/FocusSessionScreen.tsx:177`
   - `src/features/focus/BadgeDetailScreen.tsx:42`
   - `src/features/misc/LegalScreen.tsx:65`
3. 12 layar lain **tidak disentuh** — otomatis beres karena memakai kelas yang sama.
4. Opsional sekalian: `src/components/ui/EmptyState.tsx:17` `px-4` → `px-2` (teks kosong tidak mepet tepi).

**✅ Sudah dilakukan:** poin 1, 2, dan 4 sudah dieksekusi (typecheck, lint, dan build bersih —
0 error). Poin 3 benar: 12 layar lain tidak disentuh karena memakai kelas `.screen-scroll`
yang sama.

**Yang harus diperiksa saat eksekusi:**
- `src/features/tasks/TasksScreen.tsx:136` — kotak pencarian `sticky top-16 z-10`; pastikan posisi sticky-nya tetap di bawah header dan tidak menutupi header setelah padding bertambah.
- `AlarmScreen.tsx:85` — konten di-*center*; pastikan tombol tetap muhat di 360×640.

**Verifikasi:** screenshot before/after 360px & 430px untuk `/profile/help`,
`/profile/account`, `/profile/notifications`, `/profile/integrations`,
`/profile/study-focus`, `/`, `/calendar`, `/tasks` → jarak header→kartu konsisten 20px.

---

# 🟡 P2 — Keterurutan & checklist Fase 0

### P2.1 — Lighthouse untuk 10 rute belum dijalankan

Sudah diaudit (1.0 A11y/Best Practices/SEO): `/`, `/calendar`, `/tasks`, `/focus`,
`/profile`, `/tasks/new`, `/profile/account`, `/profile/study-focus`, `/alarm`.

**Belum diaudit:** `/onboarding`, `/login`, `/register`, `/forgot-password`, `/privacy`,
`/terms`, `/profile/notifications`, `/profile/integrations`, `/profile/help`,
rute 404 (`/ngawur`). Catatan: `browser.lighthouse` menolak jalan di mode Plan (butuh izin
tulis untuk laporan) — **kini di mode Code sehingga sudah bisa dijalankan**. Console sudah
bersih untuk semua rute tersebut saat diperiksa manual.

### P2.2 — 15 warning oxlint (bukan error, jangan dianggap gagal)

Mayoritas `react(only-export-components)` (fast-refresh) dan `react(purity)`
`new Date()` di render (`AlarmScreen:81,92,93`, `TasksScreen:70`) — bisa dibiarkan.
Yang sudah beres warning `react(immutability)` di `FocusSessionScreen.tsx`.
Sisa yang bisa dirapikan bila sempat: `HomeScreen.tsx:32/35`, `TaskFormScreen.tsx:57-58`
(`react(immutability)` + `react-hooks/exhaustive-deps`).

### P2.3 — Belum ada test runner

`tests/README.md` berisi rencana unit & e2e, tetapi Vitest/Playwright **belum dipasang** di
`package.json` — targets pengujian baru nyata di fase berikutnya.

### P2.4 — Kecil/kosmetik

- ✅ **Sudah dibereskan:** `FocusSessionScreen.confirmExit()` memanggil `focusRepo.create()`
  **dengan `await`** (fungsi diubah menjadi `async`) — tidak ada lagi potensi unhandled rejection.
- Fitur break/istirahat Pomodoro belum ada (`sessionCount` tidak pernah bertambah) — memang
  milik fase berikutnya.

---

# Prompt Eksekusi untuk Sisa Item

```
# Tugas: tutup 2 blocker Fase 0 StudyPlan (P0.1 migrasi Dexie + P1.1 padding atas)
Repo: D:\OpenCode\Aplikasi StudyPlan
Build/typecheck/lint saat ini sudah bersih. JANGAN merefactor yang sudah benar
(.screen-scroll, skrip pre-paint tema index.html, divide-x Profil, guard router,
audio lokal /sounds/alarm.ogg, rantai Alarm→Fokus yang sudah pakai data asli).

## STEP 1 — Blocker: Dexie version(2) primary key (P0.1)
File: src/data/dexie.ts, docs/db-migrations.md
1. Hapus seluruh blok `this.version(2).stores({...}).upgrade(...)` (baris 25-42).
2. Pastikan `version(1)` memakai primary key ASLI: '++id, email, nim' (users),
   '++id, code, dayOfWeek, startTime' (courses),
   '++id, courseId, deadline, priority, status, scheduledStart, syncId' (tasks),
   '++id, taskId, position' (subtasks), '++id, taskId, startedAt, status' (focusSessions),
   'id' (settings), '++id, entity, entityId, status' (syncQueue).
   CATATAN: Dexie 4.4.7 melempar UpgradeError "Not yet support for changing primary key"
   bila keyPath/autoIncrement berubah antar versi — JANGAN memakai version(2) untuk ini.
3. docs/db-migrations.md: tulis ulang "Riwayat Versi" + "Uji Bersih" agar mencatat keputusan
   akhir: skema mempertahankan ++id (repository selalu mengirim id UUID eksplisit);
   versi baru hanya boleh mengubah/menambah INDEX, bukan keyPath.
4. WAJIB uji dari DB yang SUDAH ADA (jangan jalankan indexedDB.deleteDatabase):
   - buka app, konfirmasi tidak ada error di console, setelan & tugas terbaca;
   - buat/hapus 1 tugas + 1 mata kuliah, reload, data tetap ada.
5. Bila ingin sekalian menormalkan primary key, pakai Opsi B (v2 dengan ++id yang sama,
   hanya ubah index) — jangan ubah keyPath.

## STEP 2 — Padding atas layar (P1.1)
File: src/styles/globals.css, src/features/focus/FocusSessionScreen.tsx,
      src/features/focus/BadgeDetailScreen.tsx, src/features/misc/LegalScreen.tsx
1. globals.css:66 → `@apply flex-1 overflow-y-auto px-4 pt-5 pb-24 space-y-5;`
2. Hapus `pt-6` pada 3 file di atas → `className="screen-scroll"` (menghindari dobel).
3. 12 layar lain tidak disentuh (otomatis ikut beres).
4. Opsional: src/components/ui/EmptyState.tsx:17 `px-4` → `px-2`.
5. Verifikasi 360px & 430px untuk: /profile/help, /profile/account, /profile/notifications,
   /profile/integrations, /profile/study-focus, /, /calendar, /tasks
   → jarak header→kartu konsisten 20px, tidak ada konten terpotong, tidak ada overflow horizontal.
6. Khusus /tasks: pastikan kotak pencarian `sticky top-16 z-10` (TasksScreen.tsx:136)
   tetap tampil di bawah header saat digulir dan tidak menutupi header.
7. Khusus /focus/session dan /alarm/<taskId>: konten utuh di 360×640.

## STEP 3 — Poles kecil (opsional)
- FocusSessionScreen.confirmExit(): `await focusRepo.create(...)` (atau `void ...`).

## Verifikasi akhir (WAJIB dilaporkan)
1. `npm run typecheck && npm run build && npm run lint` → 0 error (warning diperbolehkan).
2. Uji dari DB lama: 0 UpgradeError di console; CRUD jalan setelah reload.
3. Screenshot before/after 8 layar di atas pada 360px & 430px.
4. `document.fonts.check('16px "Plus Jakarta Sans"')` → true.
5. Offline (DevTools): data + aset + suara alarm tetap tersaji dari SW.
6. Lighthouse 10 rute di §P2.1 → target 1.0.
7. Perbarui checklist di docs/fase-0-sisa-tugas.md setelah semua ✅.

Laporan: tabel hasil per step, daftar file berubah, dan item yang sengaja ditunda + alasan.
```

---

## Checklist Kriteria Selesai Fase 0 (sisa yang belum ✅)

Kode:
- [x] **P0.1 (kode + docs)** `version(2)` + `.upgrade()` dihapus, skema kembali `++id`;
      `docs/db-migrations.md` mencatat keputusan akhir.
- [x] **P1.1 (kode)** `.screen-scroll` → `pt-5`, `pt-6` dihapus di 3 layar,
      `EmptyState` → `px-2`.
- [x] `confirmExit()` mem-`await` operasi DB (P2.4)
- [x] Build + typecheck + lint tetap 0 error setelah semua patch

Verifikasi (lihat §Sisa di atas):
- [ ] Uji dari **DB lama**: 0 `UpgradeError` di console; CRUD jalan setelah reload
- [ ] Screenshot 360px & 430px, 8 rute → jarak header → kartu pertama 20px konsisten;
      sticky search `/tasks` aman; `/focus/session` & `/alarm` utuh di 360×640
- [ ] Lighthouse 1.0 untuk 10 rute di §P2.1
- [ ] Offline (DevTools): data + aset + `alarm.ogg` tetap tersaji dari SW
- [ ] `document.fonts.check('16px "Plus Jakarta Sans"')` → `true`

**Urutan pengerjaan (diperbarui 2 Des 2026):** P0.1 (Dexie) ✅ → P1.1 (padding) ✅ → poles
`confirmExit` await ✅ → build/typecheck/lint bersih ✅. **Tersisa (hanya verifikasi browser):**
uji dari DB lama → verifikasi visual 360/430 → Lighthouse 10 rute → cek offline & font →
centang checklist final → Fase 1.

**Setelah semua checkbox di atas ✅**, lanjut ke `plan/fase 1.md`. Prasyarat Fase 1 sudah
siap: schema `users`, `authStore` + sesi persisten, `ProtectedRoute`/`GuestRoute`/`OnboardingRoute`,
`settingsStore` (persist + pre-paint tema).

**Jangan hapus** folder `plan/` dan `docs/` — dokumen spesifikasi & acuan desain.
Referensi node Figma: Home `1:626`, Calendar `1:86`, Tasks `1:439`, Add Task `1:1065`,
Alarm `1:821`, Focus `1:933`, Gamification `1:1230`, Profile `1:1513`,
Onboarding `170:81`/`170:99`.