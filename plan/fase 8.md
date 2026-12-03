# Fase 8 — Profil & Pengaturan (F-01 profil, F-11, F-13)

**Estimasi:** 2–3 hari · **Dependensi:** Fase 1 · **Fitur terkait:** F-01 (Profil & Settings), F-11 Timer Pomodoro & Kustomisasi Focus, F-13 Tema Light/Dark

## Tujuan
Membangun halaman Profil beserta 5 sub-layar pengaturan sesuai Figma `1:1513` dan turunannya, termasuk tema light/dark/system dan kustomisasi Pomodoro + daftar aplikasi blocked/allowed.

## Tugas

### Profile & Settings (`/profile`)
- [ ] **[UI]** `StudentInfoCard`: avatar dengan badge verifikasi, Nama, "NIM: 2405xxxxxxx • Semester 3", Prodi, tombol edit profil (modal: nama, NIM, semester, prodi, foto dari perangkat).
- [ ] **[UI]** `SettingsGroup` 6 item sesuai Figma: (1) **Akun & Keamanan** — "Email, kata sandi, dan NIM"; (2) **Notifikasi & Alarm**; (3) **Integrasi Aplikasi** — "Akun kampus terhubung" + badge aktif "Google Classroom - Terhubung"; (4) **Preferensi Tampilan** (tema); (5) **Preferensi Belajar & Fokus**; (6) **Bantuan & Dukungan** — "FAQ, Komunitas Mahasiswa, Kontak".
- [ ] **[UI]** Bagian bawah: tombol **Keluar** (destructive, konfirmasi) + "Versi & Atribusi Mahasiswa".

### Sub-layar
- [ ] **[UI]** `/profile/account` (`165:1307`): ubah email, kata sandi (form lama/baru), tampilkan NIM terkait akun, hapus akun (konfirmasi dua langkah).
- [ ] **[UI]** `/profile/notifications` (`165:1404`): toggle **Pengingat Tenggat** (H-3/H-1/H-0), Alarm Sesi Belajar, ringkasan harian, suara & getaran; simpan di `settings`.
- [ ] **[UI]** `/profile/integrations` (`166:74`): kartu **Google Classroom** (status Terhubung + "Terhubung ke email kampus" + opsi putuskan), kartu Notion ("Sinkronkan catatan belajar") & Apple Calendar ("Sinkronkan jadwal") dengan tombol "Hubungkan" (state UI; API di Fase 10); tautan ke alur sync `47:74`/`4:14`.
- [ ] **[UI]** `/profile/study-focus` (`166:122`): **Pomodoro** (durasi fokus default 25 mnt, istirahat pendek 5 mnt, istirahat panjang, siklus per sesi), daftar toggle **Aplikasi Diblokir saat Focus Mode** (Instagram/TikTok/Game/YouTube) dan aplikasi diizinkan (Chrome, Google, WhatsApp, AI); tersimpan & langsung berlaku di sesi berikutnya.
- [ ] **[UI]** `/profile/help` (`166:170`): FAQ (akordeon), "Hubungkan dengan sesama mahasiswa" (komunitas), tombol **Hubungi Dukungan**, dan **pemicu ulang Onboarding** (menjawab F-02).

### Tema (F-13)
- [ ] **[UI]** Opsi **Terang / Gelap / Ikuti Sistem**; terapkan instan tanpa reload; simpan di `settings.theme`; hormati `prefers-color-scheme` bila "Ikuti Sistem".
- [ ] **[UI]** Verifikasi kontras seluruh layar pada dark mode (WCAG AA) — termasuk badge, input, dan grafik.

## Kriteria Selesai
- Profil dasar tersimpan lokal & tampil konsisten; edit profil bekerja; logout berfungsi.
- Semua sub-layar sesuai desain (light & dark) dengan copy Bahasa Indonesia.
- Preferensi tema & Pomodoro (durasi, daftar aplikasi) tersimpan dan langsung berlaku pada sesi Focus Mode berikutnya.
- Onboarding bisa dipicu ulang dari Bantuan & Dukungan.

## Referensi Desain
- Profile `1:1513` (Student Card `1:1534`, Settings Group `1:1569`, Items `1:1573`–`1:1656`, Logout `1:1670`) · Sub: `165:1307`, `165:1404`, `166:74`, `166:122`, `166:170` · GC sync `47:74`, `4:14` · Dark `8:1306`, `172:97`, `172:180`, `172:279`.

## Catatan Web
- "Daftar aplikasi terinstal" versi native (PackageManager) tidak tersedia di web → sediakan daftar preset terkurasi + input manual nama aplikasi.
- Simpan preferensi dengan debounce hindari tulis IndexedDB berlebihan saat geser slider.