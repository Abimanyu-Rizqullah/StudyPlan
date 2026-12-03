# Fase 5 — Academic Alarm & Focus Mode (F-05, F-06 — Adaptasi Web/PWA)

**Estimasi:** 4–5 hari · **Dependensi:** Fase 2, 3, 4 · **Fitur terkait:** F-05 Academic Alarm (Proaktif), F-06 Selective Focus Mode

## Tujuan
Membangun dua layar paling khas StudyPlan — **Academic Alarm** dan **Focus Mode** — beserta mekanisme penjadwalan & pencatatan sesi, diadaptasi ke kemampuan web (PWA).

## Tugas

### Academic Alarm (F-05)
- [ ] **[UI]** `/alarm` layar penuh (Figma `1:821`): pill "SESI BELAJAR TERJADWAL" + ikon jam, **jam besar "14:00"** + "PM", ilustrasi gelombang konsentris dengan lonceng "SIAP" (SVG/CSS ringan).
- [ ] **[UI]** `SessionSpecCard`: label "CS-302 • Est. 90 mnt" + badge prioritas ("Prioritas Tinggi"), judul "Waktunya Memulai: Laporan Proyek Akhir", deskripsi "Singkirkan distraksi dan masuk ke zona fokus. Streak belajar 5-harimu dipertaruhkan!", footer "Streak 5 Hari Aktif" + "Target: 4 Blok Fokus".
- [ ] **[UI]** `AlarmActionPanel` 4 tindakan jelas: **"Mulai Focus Mode"** (utama), **"Tunda 15 Menit"**, **"Tandai Selesai"**, tautan "Abaikan".
- [ ] **[Logic]** Daftarkan alarm saat tugas dibuat/diubah (`scheduledStart` + `reminderEnabled`); hitung peringatan H-x (Fase 9 untuk push; di fase ini in-app).
- [ ] **[Logic]** Aksi: Start → hentikan alarm & buka `/focus/session`; Snooze → reschedule +15 menit; Mark as Done → status tugas selesai + XP (Fase 7); Dismiss → tutup.
- [ ] **[Logic]** Suara (elemen `<audio>` diputar setelah interaksi pengguna sesuai kebijakan browser autoplay) + getar `navigator.vibrate([400,200,400])` bila tersedia.

### Focus Mode (F-06) — versi web
- [ ] **[UI]** `/focus/session` tema **gelap** (Figma `1:933`): header "Deep Work: [Judul Tugas]" dengan titik hijau + toggle suasana suara ("RAINFALL").
- [ ] **[UI]** `PomodoroRing`: lingkaran progres SVG, sisa waktu "25:00", label "SISA", chip "⚡ 100% FOKUS"; teks "Sesi Pomodoro 1 dari 4".
- [ ] **[UI]** Kontrol: reset (↺), **Pause/Resume** (tombol utama), skip (⏭).
- [ ] **[UI]** `AppBlockerCard`: judul "Pemblokir Aplikasi Aktif" + badge "TERLINDUNGI"; grid 2×2 toggle aplikasi (Instagram, TikTok, Game, YouTube) — **bersifat informasional/self-block** di web; catatan "Aplikasi diizinkan: Chrome, Google, WhatsApp".
- [ ] **[UI]** Tombol outline "Keluar dari Focus Mode" + `ExitFocusDialog` (Figma `4:17`): ikon peringatan, judul & deskripsi konfirmasi, aksi "Lanjut Fokus" / "Ya, Keluar" — keluar lebih awal menandai sesi tidak sempurna.
- [ ] **[UI]** Ringkasan sesi selesai (durasi fokus + XP diperoleh) — bisa berupa layar ringkas/toast reward (Figma `4:29`).

### Logika Sesi & Alarm
- [ ] **[Logic]** `focusSessionStore`: status `running/paused/completed/aborted`, timer presisi (timestamp-based, bukan akumulasi interval), tahan berjalan saat tab hidden (kompensasi selisih waktu saat kembali).
- [ ] **[Logic]** Tulis baris `focus_sessions` (start/end/durasi/status); Apple **Wake Lock API** saat sesi berjalan (minta izin; fallback diam bila tak didukung).
- [ ] **[Logic]** Deteksi force-close/restart: saat app dibuka, tutup sesi `running` yang basi → tandai `incomplete` (tanpa XP/streak) sesuai edge case PRD.
- [ ] **[Logic]** Notifikasi in-app saat waktu mulai tiba (bukan hanya alarm manual): service worker menampilkan notifikasi "Waktunya mulai: [Judul]" + prayer vibration; klik notifikasi → buka `/alarm`.
- [ ] **[Logic]** Edge cases: **izin notifikasi ditolak** → fallback layar alarm in-app + banner edukasi; mode senyap/DND → tetap tampil layar in-app + getar (web tidak bisa bypass DND); bentrok dengan jadwal kuliah → tawarkan opsi "getar saja".

### Kustomisasi (UI, nilai ke settings)
- [ ] **[UI]**(Siap untuk Fase 8) Simpan preferensi durasi fokus/istirahat & daftar aplikasi blocked/allowed di `settings`; tampilkan di `AppBlockerCard`.

## Kriteria Selesai
- Alarm memunculkan layar `/alarm` penuh tepat pada waktu mulai (saat app terbuka) dengan suara/getar bila diizinkan.
- "Start Focus Mode" → buka sesi & hentikan alarm; "Snooze 15 Menit" menjadwalkan ulang; "Mark as Done" menandai tugas selesai & menambah XP.
- Sesi fokus berjalan (Pause/Resume/Selesai), tercatat di `focus_sessions`; exit selalu lewat dialog konfirmasi.
- Aplikasi tidak crash bila izin OS/web ditolak; muncul panduan aktivasi + fallback notifikasi standar.
- Tampilan gelap sesuai Figma `1:933`/`196:104`; copy Bahasa Indonesia.

## Referensi Desain
- Alarm `1:821` (Time Badge `1:862`, Waves `1:867`, SessionSpec `1:882`, Action Panel `1:909`) · Dark alarm `8:1193`.
- Focus Mode `1:933`, `196:104` (Ring `1:962`, Deep Work `1:951`, App Blocker `1:1001`, Bento Toggles `1:1011`, Exit `1:1054`) · Exit dialog `4:17` · Dark `25:773`, `25:770`.

## Kamus Copy (ID)
Scheduled Study Session → Sesi Belajar Terjadwal · Ready → Siap · Remaining → Sisa · 100% Focus → 100% Fokus · Pomodoro Session 1 of 4 → Sesi Pomodoro 1 dari 4 · Pause → Jeda · App Blocker Active / Protected → Pemblokir Aplikasi Aktif / Terlindungi · Allowed apps → Aplikasi yang diizinkan · Exit Focus Mode → Keluar dari Focus Mode · "Are you sure? Exiting early will reset your current session streak." → "Yakin? Keluar lebih awal akan mengulang streak sesi ini." · Deep Work → Kerja Mendalam.

## Adaptasi Web (penting)
| Native (PRD §5.2) | Web (fase ini) |
|---|---|
| `SCHEDULE_EXACT_ALARM` + fullscreen intent | Notifikasi + layar `/alarm` saat app terbuka; presisi penuh saat foreground |
| `AlarmManager`/`WorkManager` background | Service worker + cek saat app dibuka; push andal menyusul Fase 9 (FCM Web) |
| App Blocker real-time (`UsageStatsManager`/`AccessibilityService`) | **Tidak tersedia** → self-blocker in-app + deteksi pindah tab (`visibilitychange`) + daftar aplikasi informasional |
| Getaran | `navigator.vibrate` (Android Chrome); DND tidak bisa di-bypass dari web |