# Fase 7 — Gamifikasi & Statistik Produktivitas (F-10)

**Estimasi:** 2–3 hari · **Dependensi:** Fase 5 · **Fitur terkait:** F-10 Gamifikasi & Statistik Produktivitas

## Tujuan
Membangun hub "Focus" (Figma `1:1230`) — tempat statistik, streak, XP/level, grafik jam belajar mingguan, dan lencana hadiah.

## Tugas

### Layout Hub
- [ ] **[UI]** Header hub + ringkasan streak; seksi-seksi sesuai Figma: **Streak Hero Card** (dengan kilau dekoratif), **Weekly Study Hours** (bar chart), **2×2 Bento Stats**, **Rewards & Badges**.
- [ ] **[UI]** Titik masuk menuju sesi fokus: tombol "Mulai Sesi Fokus" (+ pilih tugas) → `/focus/session`.

### Kartu & Statistik
- [ ] **[UI]** `StreakHeroCard`: angka streak besar + status berlangsung; metadata target ("Target: 4 Blok Fokus").
- [ ] **[UI]** `WeeklyStudyChart`: bar chart **jam belajar per hari (Sen–Min)**, garis benchmark 4 jam ("Target 4 Jam"), tooltip nilai per bar; render dengan SVG/div ringan (tanpa library chart berat).
- [ ] **[UI]** `BentoStats` 2×2: **Tugas Selesai**, **Streak Saat Ini**, **Efisiensi Fokus** (rasio durasi fokus selesai vs total), **Poin Studi / Peringkat Scholar** (mis. "1.250 XP" + "Peringkat Scholar").
- [ ] **[UI]** `BadgeGrid` 4 lencana: "Master Pomodoro" (terbuka), "Pembasmi Tugas" (terbuka), "Pemikir Mendalam" (berjalan, Level 2/3), "Early Bird" (terbuka); state terkunci = abu-abar + progress bar kecil.
- [ ] **[Logic]** Hitung semua angka dari `focus_sessions` + `tasks` + `users` (jam fokus per hari, tugas selesai per periode, efisiensi, XP).

### Aturan XP, Level & Streak
- [ ] **[Logic]** Aturan XP: +50 selesaikan sesi Focus Mode, +20 selesaikan sub-task, +10 selesaikan tugas, (bonus early bird opsional); simpan total di `users.xp`.
- [ ] **[Logic]** Level: kurva sederhana (mis. Level butuh `level * 500` XP); tampilkan "Level 3 Scholar" + "350 XP menuju Level 4" (progress bar).
- [ ] **[Logic]** Streak: bertambah bila ada ≥1 sesi fokus selesai dalam 24 jam; reset jika gagal (24 jam kosong) — tanggal terakhir di `users.lastStreakAt`.
- [ ] **[Logic]** Badge unlock otomatis berdasar aturan (mis. Master Pomodoro: 10 sesi; Early Bird: sesi selesai sebelum 08.00).

## Kriteria Selesai
- Menyelesaikan sesi Focus Mode atau sub-task langsung menambah XP dan memperbarui progress bar level secara real-time.
- Grafik statistik menampilkan total jam fokus mingguan yang akurat sesuai riwayat `focus_sessions`.
- Lencana & peringkat tampil sesuai state (terbuka/berjalan/terkunci); seluruh angka konsisten dengan data lokal.

## Referensi Desain
- Gamification & Progress `1:1230` (Streak Hero `1:1269`, Weekly Chart `1:1295` + benchmark `1:1307`, Bento `1:1357`, Badges `1:1412`, perk banner `1:1468`) · Dark `8:1505`.
- Copy ID: Tasks Completed → Tugas Selesai · Current Streak → Streak Saat Ini · Focus Efficiency → Efisiensi Fokus · Scholar Rank → Peringkat Scholar · Weekly Study Hours → Jam Belajar Mingguan · Badges & Rewards → Lencana & Hadiah.

## Catatan Web
- Grafik dibuat manual (SVG) agar bundle kecil & animasi halus; skeleton saat data kosong.
- Semua perhitungan deterministik & timezone Asia/Jakarta (batas hari 00:00 lokal untuk streak).