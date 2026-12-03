# Fase 9 — Notifikasi Bertingkat, Edge Cases & Polish (F-12 adaptasi)

**Estimasi:** 3–4 hari · **Dependensi:** Fase 5 (dan fase lain untuk konteks) · **Fitur terkait:** F-12 (Widget & Pengingat Bertingkat — adaptasi web), kualitas global

## Tujuan
Menutup MVP dengan pengingat bertingkat (H-3, H-1, H-0 + Academic Alarm), penanganan edge case PRD §6.1, reward toast, serta audit performa/aksesibilitas.

## Tugas

### Notifikasi Bertingkat (F-12 adaptasi web)
- [ ] **[Logic]** Scheduler lokal: untuk tiap tugas belum selesai, jadwalkan notifikasi **H-3, H-1, dan 3 jam sebelum deadline** (dikonfigurasi di Fase 8).
- [ ] **[UI]** Notifikasi sistem (Notification API) dengan judul/isi: "Tenggat 1 hari: [Judul Tugas]"; klik → buka detail tugas. Gunakan **Service Worker + `showNotification`** agar bisa tampil saat app di background (batas: butuh PWA ter-install).
- [ ] **[UI]** Template notifikasi mengikuti Figma `4:23`/`25:722` (judul + "Pesan pengingat"), hindari duplikat (flag `notified` per level per tugas).
- [ ] **[UI]** Fallback: bila izin notifikasi ditolak → notifikasi **in-app** (bell + badge di header Home) tetap jalan; banner edukasi meminta izin (bukan memaksa).
- [ ] **[UI]** "Widget" versi web: **app shortcuts** (Tekan lama ikon PWA → Tugas/Tambah) + badge count; dokumen di Bantuan & Dukungan.

### Edge Cases (PRD §6.1)
- [ ] **[Logic]** **Izin ditolak**: aplikasi tidak crash; tampilkan panduan aktivasi (notifikasi) + tetap bisa pakai kalender & daftar tugas dengan notifikasi in-app.
- [ ] **[Logic]** **Silent/DND**: web tidak bisa bypass DND → tetap tampilkan layar alarm in-app + getar; jika bertepatan dengan jadwal kuliah → opsi "getar saja" (setelan di Alarm).
- [ ] **[Logic]** **Force close/restart saat Focus Mode**: saat startup, sesi `running` > ambang (mis. 15 menit tanpa update) ditandai `incomplete` (tanpa XP/streak) + catat riwayat.
- [ ] **[Logic]** **Konflik data (persiapan F-08)**: setiap entitas beri `source` (manual/google) & `conflictFlag`; tampilkan notifikasi konflik bila sumber eksternal berubah setelah diedit manual (aturan *source of truth*: manual menang sampai sync berikutnya).

### Reward & Feedback
- [ ] **[UI]** **Task completed reward** (Figma `4:29`): overlay/toast +XP (+ "Poin Hadiah"), progres "Scholar" (level & streak); animasi ringan (confetti opsional).
- [ ] **[UI]** Toast global untuk aksi (simpan/hapus/sinkron) dengan undo untuk hapus.

### Polish, Performa & Aksesibilitas
- [ ] **[UI]** Skeleton loading & error state untuk semua daftar; empty state konsisten (ilustrasi + CTA).
- [ ] **[UI]** Micro-interactions: feedback tombol (scale/opacity), transisi halaman (fade/slide ≤250ms), momentum scroll rapi.
- [ ] **[Perf]** Audit: LCP < 2,5s, INP < 200ms, animasi 60fps; lazy-load rute; font subset; hapus dependensi berat.
- [ ] **[Perf]** Lighthouse mobile ≥ 90; bundle awal < 500 KB gzip; PWA installable + offline shell.
- [ ] **[A11y]** Kontras WCAG AA di light & dark, touch target ≥44px, label form & focus ring, `aria-label` ikon-only.
- [ ] **[QA]** Skenario uji end-to-end (sesuai KPI PRD): onboarding → tambah tugas + breakdown → alarm → start fokus → selesai; verifikasi SUS instrumen siap dipakai.

## Kriteria Selesai
- Notifikasi H-3 & H-1 terkirim tepat waktu tanpa duplikasi (saat app terbuka/PWA aktif); fallback in-app saat izin ditolak.
- Edge cases PRD §6.1 tertangani tanpa crash; sesi terputus tercatat `incomplete`.
- Reward +XP tampil setelah tugas/selesai fokus; undo hapus berfungsi.
- Target performa web (LCP/INP/60fps) & Lighthouse ≥90 tercapai di emulasi mobile.

## Referensi Desain
- Push notification `4:23`, `25:722` · Reward `4:29` · (dark `8:2087`, `8:2148`).

## Catatan Web
- Push 100% andal saat app tertutup memerlukan server (FCM Web) → dicatat sebagai perluasan Fase 10, bukan penghambat MVP.
- Cron-like scheduling di service worker terbatas; andalkan pengecekan saat app dibuka + notifikasi terjadwal saat foreground/visible.