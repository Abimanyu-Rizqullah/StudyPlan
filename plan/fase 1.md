# Fase 1 — Onboarding & Autentikasi (F-01, F-02)

**Estimasi:** 2 hari · **Dependensi:** Fase 0 · **Fitur terkait:** F-01 Autentikasi & Profil Dasar, F-02 Onboarding & Interactive Tooltip

## Tujuan
Menyediakan alur masuk pertama pengguna: 2 slide onboarding (persis desain), halaman Login & Register, sesi login persisten, dan mekanisme agar walkthrough hanya muncul sekali.

## Tugas

### Onboarding (F-02)
- [ ] **[UI]** `/onboarding`: 2 slide sesuai Figma `170:81` (Value Proposition) & `170:99` (Feature Highlights) — ilustrasi SVG ringan, headline, deskripsi, dots indicator, CTA bawah.
- [ ] **[UI]** Copy Indonesia: (1) "Rencanakan Semestermu dengan Mudah" / "Kelola kehidupan kampusmu dengan mudah. Jangan pernah lagi melewatkan tenggat atau kelas." (2) "Tetap Fokus & Capai Lebih Banyak" / "Pantau IPK, kelola tugas, dan gunakan Focus Mode untuk memblokir distraksi saat belajar."
- [ ] **[UI]** Aksi: tombol "Mulai" (slide 1 → slide 2), "Lanjut ke Masuk" (slide 2 → `/login`), tautan "Sudah punya akun? Masuk", catatan "Dengan melanjutkan, Anda menyetujui Ketentuan & Kebijakan Privasi kami".
- [ ] **[Logic]** Simpan flag `hasCompletedOnboarding` di tabel `settings`; skip otomatis ke `/login` bila sudah selesai; sediakan pemicu ulang dari Help & Support (Fase 8).
- [ ] **[UI]** *(Opsional, P1-style)* Tooltip walkthrough ringan menyorot Upcoming Tasks, tab Calendar, tombol "+", Focus saat login pertama — sesuai F-02, boleh dikerjakan setelah Fase 2 siap.

### Autentikasi (F-01)
- [ ] **[UI]** `/login` (Figma `1:4`): brand anchor "StudyPlan" + tagline "Kelola kehidupan kampusmu dengan mudah", heading "Selamat Datang Kembali" + subteks, field **Email Kampus** + **Kata Sandi** (dengan tombol show/hide), tombol aksi utama, tombol **Continue with Google**, tautan "Lupa Kata Sandi?" dan "Daftar".
- [ ] **[UI]** `/register` (Figma `4:20`): form Full Name, University Email, Password (validasi real-time: format email, panjang sandi, konfirmasi).
- [ ] **[UI]** "Forgot Password": halaman/form kirim tautan reset (UI lengkap; backend email opsional — tampilkan pesan sukses simulasi).
- [ ] **[Integrasi]** Google Sign-In via **Google Identity Services** (client ID di `.env`); token/hasil profil disimpan lokal.
- [ ] **[Logic]** `authStore`: simpan sesi (token/status) di IndexedDB (`users`) supaya tidak login ulang saat app dibuka; `logout()` bersihkan sesi tapi **pertahankan data tugas/jadwal lokal** (keputusan produk: data tetap offline).
- [ ] **[Logic]** Buat/isi profil dasar: Nama, Email, NIM, Semester, Prodi (NIM & semester diisi di onboarding ringkas atau halaman profil; simpan di `users`).
- [ ] **[UI]** Validasi & error state jelas: kredensial salah, email tidak valid, akun sudah terdaftar.

## Kriteria Selesai
- Pengguna baru melihat onboarding saat pertama kali masuk; setelah selesai/di-skip, tidak muncul lagi.
- Daftar/masuk via email-password maupun Google berhasil; logout berhasil; pesan error jelas saat kredensial salah.
- Data profil dasar tersimpan lokal & tetap tampil saat app dibuka kembali tanpa internet.
- Semua layar memakai copy Bahasa Indonesia dan mengikuti layout Figma 1:1.

## Referensi Desain
- Onboarding: `170:81`, `170:99` · Login: `1:4` · Register: `4:20` · Dark: `8:19`, `8:2041`.

## Catatan Web
- Tanpa backend auth, gunakan simulasi lokal + penyimpanan terenkripsi sederhana (jangan simpan password plaintext — simpan hanya flag sesi/hash sederhana); integrasi Firebase/backend bisa menyusul (tidak memblokir MVP).
- Google Sign-In butuh origin terdaftar; sediakan fallback "mode lokal" bila gagal/blocked popup.