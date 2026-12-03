# Fase 2 — Dashboard / Home

**Estimasi:** 2–3 hari · **Dependensi:** Fase 0, 1 · **Fitur terkait:** F-03 (Today's Schedule), F-04 (Upcoming Tasks UI), F-10 (widget gamifikasi UI)

## Tujuan
Membangun Beranda sesuai Figma `1:626`: sapaan + aksi header, widget gamifikasi, kartu jadwal kelas terdekat dengan hitung mundur, serta daftar Upcoming Tasks dengan filter chips dan empty state.

## Tugas

### Header & Aksi
- [ ] **[UI]** `GreetingHeader`: "Selamat pagi, Abimanyu" + "Siap menaklukkan hari ini?" (waktu memengaruhi sapaan: pagi/siang/malam), tombol Notifikasi (lonceng), **Theme Toggle** (light/dark, sinkron `settingsStore`), avatar profil dengan badge online.
- [ ] **[Logic]** Tombol notifikasi → daftar/stack notifikasi lokal (placeholder menuju Phase 9; tampilkan empty state).

### Widget Gamifikasi (F-10 UI)
- [ ] **[UI]** `GamificationWidget`: badge poin "POIN KAMU / 1.250 XP", badge "Streak 5 Hari!", progress bar level "Level 3 Scholar" + "350 XP menuju Level 4".
- [ ] **[Logic]** Hitung XP/level/streak dari `focus_sessions` (rumus final di Fase 7); untuk fase ini tampilkan nilai dari `users` (seed dummy bila kosong).

### Today's Schedule (F-03)
- [ ] **[UI]** `TodayScheduleHeroCard`: chip hitung mundur ("MULAI DALAM 25 MENIT"), judul kelas + jam ("UI/UX Class – 10:00 AM – 11:45 AM"), baris ikon jam, baris ruang ("Ruang: Design Lab 304") dan dosen ("Prof. Henderson"), tombol opsi (⋯), tautan "Lihat semua" → `/calendar`.
- [ ] **[Logic]** Query kelas hari ini + kelas terdekat berikutnya (recurring dari Fase 3; sebelum Fase 3, baca dari data yang ada).
- [ ] **[Logic]** Hitung countdown real-time (update tiap 30–60 detik; jedi saat tab hidden).

### Upcoming Tasks (F-04 UI)
- [ ] **[UI]** Judul seksi "Tugas Mendatang (3)" + tombol filter/sort; `FilterChipsStrip`: **Semua Tugas / Hari Ini / Prioritas Tinggi / Ujian**.
- [ ] **[UI]** `TaskMiniCard`: label matkul (mis. "UI/UX DESIGN"), judul tugas, badge prioritas (High = merah "Tinggi", Medium = oranye "Sedang"), baris tenggat: "Tenggat besok, 23.59" (merah bila <24 jam) atau "Tenggat 3 hari lagi".
- [ ] **[Logic]** Filter chip (semua/hari ini/high/ujian), sort by deadline, tap kartu → `/tasks/:id`.
- [ ] **[Logic]** Progress sub-tasks ditampilkan (jumlah selesai/total) bila ada.
- [ ] **[UI]** **Empty state** sesuai Figma `4:26` (bila tidak ada tugas: ilustrasi + ajakan tambah tugas → CTA ke `/tasks/new`).

## Kriteria Selesai
- Beranda menampilkan sapaan, XP/streak/level, kelas terdekat hari ini beserta hitung mundur, dan daftar tugas mendatang sesuai chip filter yang aktif.
- Countdown akurat dan berhenti saat tab tidak aktif (tidak boros baterai).
- Empty state tampil rapi saat data kosong; dark mode konsisten.
- Seluruh copy Bahasa Indonesia, layout mengikuti Figma `1:626`/`165:572`/`165:359`.

## Referensi Desain
- Home All/High/Today: `1:626`, `165:572`, `165:359` · Empty state: `4:26` · Dark: `8:102`, `178:312`, `178:102`, `8:2087`.

## Catatan Web
- Hitungan mundur pakai `setInterval` + `document.visibilityState` untuk menghemat resource.
- "Ujian" = kategori khusus (tag/`isExam`) yang disediakan sejak Fase 4 pada form tugas.