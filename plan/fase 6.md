# Fase 6 — Penjadwalan Waktu Pengerjaan & Peringatan Overload (F-07 + F-09 UI)

**Estimasi:** 3 hari · **Dependensi:** Fase 3, 4 · **Fitur terkait:** F-07 Penjadwalan Waktu Pengerjaan (Dasar), F-09 UI (banner beban terlalu padat)

## Tujuan
Membuat mesin rekomendasi waktu mulai pengerjaan (gap finder) yang membaca jadwal kuliah + deadline tugas, menampilkan rekomendasi di Kalender, dan banner peringatan beban terlalu padat.

## Tugas

### Mesin Rekomendasi (gapFinder)
- [ ] **[Logic]** `lib/scheduling/gapFinder.ts`: input = `courses` (slot kuliah harian), `tasks` (deadline + `estimateMin` + prioritas), horizon (default 7 hari).
- [ ] **[Logic]** Buat slot kosong: kurangi jam kuliah dari jam aktif (default 07.00–22.00, bisa dikonfigurasi); pecah sesuai `estimateMin` (potong maksimal per blok, mis. 2 jam, dengan istirahat opsional).
- [ ] **[Logic]** Skoring & urutan: prioritas (High > Medium > Low), kedekatan deadline; hindari slot yang sudah terisi tugas lain; sisakan buffer sebelum deadline (mis. selesaikan ≥2 jam sebelum deadline bila memungkinkan).
- [ ] **[Logic]** Output = daftar blok `{taskId, start, end, alasan}` + peringatan bila total beban harian > ambang (`threshold` default: ≤4 jam kerja di luar kuliah; konfigurasi di settings).

### UI Rekomendasi di Kalender
- [ ] **[UI]** Seksi "Rencana Pengerjaan" di `/calendar` (bisa di bawah agenda): kartu rekomendasi berurutan (waktu, judul tugas, durasi, alasan "Kelas terdekat 13.00" / "Deadline 2 hari lagi").
- [ ] **[UI]** Tombol **"Setujui Rencana"** (simpan semua `scheduledStart` + aktifkan Academic Alarm bila `reminderEnabled`) dan **"Atur Ulang Manual"** (buka editor slot: geser/ubah durasi per tugas).
- [ ] **[Logic]** Manual override: pengguna geser slot → simpan `scheduledStart` baru; hitung ulang konflik (bentrok kuliah/tugas lain) dan tampilkan peringatan halus.

### Peringatan Overload (F-09 UI)
- [ ] **[UI]** Banner "Beban Terlalu Padat" (Figma `4:32`): ikon peringatan, ringkasan ("Hari ini 6 jam tugas + 4 jam kuliah"), tombol **"Lihat Rekomendasi Penyesuaian"**.
- [ ] **[Logic]** Hitung beban harian: `total_jam_kuliah + total_estimasi_tugas_hari_ini`; bandingkan ambang → tampilkan banner otomatis.
- [ ] **[Logic]** (Dasar) Rekomendasi penyesuaian: pindahkan tugas dengan deadline lebih longgar ke hari lebih luang; tampilkan daftar saran + tombol "Terapkan" (satu ketukan) → update `scheduledStart` semua.
- [ ] **[Logic]** Rekomendasi penuh F-09 (load balancing adaptif, threshold belajar) menyusul di Fase 10.

## Kriteria Selesai
- Sistem menghasilkan saran slot waktu mulai yang tidak bentrok dengan jadwal kuliah terdaftar.
- Pengguna dapat menyetujui rekomendasi (otomatis mengaktifkan alarm & menyimpan jadwal) atau menggeser slot secara manual.
- Bila beban melebihi ambang harian, banner overload muncul otomatis beserta rekomendasi penyesuaian yang bisa diterapkan satu ketukan.

## Referensi Desain
- Workload warning `4:32` (+ dark `8:1950`) · Calendar `1:86` (untuk penempatan seksi rekomendasi).

## Catatan Web
- Perhitungan berat → jalankan di Web Worker bila dataset besar; cache hasil per tanggal.
- Ambang beban bersifat default yang dapat dikonfigurasi; dokumentasikan formula (menjawab Open Question PRD §6.2#5).