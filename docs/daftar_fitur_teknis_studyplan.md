# Daftar Fitur Teknis (Technical Feature Breakdown): StudyPlan

Dokumen ini merupakan pemecahan teknis dari `PRD.md` yang dirancang khusus agar siap dieksekusi oleh AI *coding agent* (seperti OpenCode) secara bertahap.

**Konteks Teknis Utama:**
* **Platform:** Mobile (Flutter / React Native, prioritas Android untuk izin *App Blocker* & *Exact Alarm*).
* **Arsitektur:** *Offline-First* (Local DB: SQLite/Hive/Drift + sinkronisasi *cloud* saat *online*).
* **Design System:** Primary `#2563EB`, Text/Dark `#1A1B26`, Surface `#FFFFFF`, Background `#F8F9FF`, Font `Plus Jakarta Sans`.

---

## Fase 1: MVP (Prioritas P0 — Wajib Rilis Pertama)

### F-00: Setup Proyek, Design System & Local Database
**Deskripsi Singkat:** Inisialisasi struktur proyek, konfigurasi *theme/design tokens*, navigasi utama (*Bottom Navigation Bar*), dan skema *database* lokal *offline-first*.

**Sub-tugas Teknis:**
- [ ] **[UI/Frontend]** Inisialisasi konfigurasi tema warna (`#2563EB`, `#1A1B26`, `#FFFFFF`, `#F8F9FF`) dan *font* `Plus Jakarta Sans`.
- [ ] **[UI/Frontend]** Buat komponen *Bottom Navigation Bar* dengan 5 tab: `Home`, `Calendar`, `Tasks`, `Focus`, dan `Profile`.
- [ ] **[Backend/Logic]** Inisialisasi *local database* (SQLite/Hive) dan buat skema tabel dasar: `users`, `courses`, `tasks`, `subtasks`, `focus_sessions`.
- [ ] **[Backend/Logic]** Siapkan *state management* (Provider/Riverpod/Bloc/Redux) untuk sinkronisasi reaktif antara UI dan *local database*.

**Kriteria Selesai (Acceptance Criteria):**
* Aplikasi dapat di-*build* dan dijalankan tanpa *error* di emulator/perangkat Android.
* Navigasi antar 5 tab berjalan mulus (60fps) menggunakan tipografi dan palet warna sesuai *Design System*.
* Operasi CRUD dasar pada *local database* berjalan dalam kondisi *offline*.

---

### F-01: Autentikasi & Profil Dasar
**Deskripsi Singkat:** Sistem masuk dan pendaftaran akun mahasiswa menggunakan Email Kampus atau Google Sign-In, serta halaman profil dasar.

**Sub-tugas Teknis:**
- [ ] **[UI/Frontend]** Buat halaman `Login` (input Email, Password, tombol *Login*, tombol *Continue with Google*, tautan *Forgot Password* & *Register*).
- [ ] **[UI/Frontend]** Buat halaman `Register` (input Full Name, University Email, Password, validasi *form* real-time).
- [ ] **[UI/Frontend]** Buat halaman `Profile & Settings` menampilkan foto, Nama, NIM, Semester, Prodi, serta tombol `Log Out`.
- [ ] **[Backend/Logic]** Implementasikan manajemen sesi autentikasi lokal (simpan token/status login agar tidak perlu login ulang).
- [ ] **[Integrasi API]** Integrasikan Firebase Authentication (Email/Password & OAuth 2.0 Google Sign-In).

**Kriteria Selesai (Acceptance Criteria):**
* Pengguna dapat mendaftar, masuk dengan email/password maupun Google, dan keluar (*logout*) dengan pesan *error* yang jelas jika kredensial salah.
* Data profil dasar tersimpan di *local database* dan tetap tampil saat aplikasi dibuka kembali tanpa internet.

---

### F-02: Onboarding & Interactive Tooltip
**Deskripsi Singkat:** Panduan interaktif singkat bagi pengguna baru untuk mengenalkan letak menu utama dan tombol tambah tugas (menjawab temuan *usability testing*).

**Sub-tugas Teknis:**
- [ ] **[UI/Frontend]** Buat *overlay* *Interactive Tooltip / Walkthrough* yang menyoroti 4 elemen utama: *Upcoming Tasks* di Beranda, tab *Calendar*, tombol **"+"** (Tambah Tugas), dan *Focus Mode*.
- [ ] **[UI/Frontend]** Tambahkan tombol `Next`, `Skip`, dan `Selesai` pada setiap langkah *tooltip*.
- [ ] **[Backend/Logic]** Simpan *flag* `has_completed_onboarding` (boolean) di penyimpanan lokal agar *tooltip* hanya muncul satu kali saat pertama kali login.

**Kriteria Selesai (Acceptance Criteria):**
* Pengguna baru otomatis melihat *walkthrough* saat pertama kali masuk ke Beranda.
* Setelah selesai atau di-*skip*, *walkthrough* tidak muncul lagi di sesi berikutnya, namun dapat dipicu ulang dari menu *Help & Support* di Profil.

---

### F-03: Manajemen Jadwal Perkuliahan
**Deskripsi Singkat:** Fitur untuk menambah, melihat, dan mengelola jadwal mata kuliah dalam tampilan kalender harian/mingguan/bulanan.

**Sub-tugas Teknis:**
- [ ] **[UI/Frontend]** Buat halaman `Schedule & Calendar` dengan komponen kalender bulanan interaktif dan indikator titik warna berbeda (Biru: Kelas, Merah/Oranye: Deadline Tugas).
- [ ] **[UI/Frontend]** Buat daftar kartu kegiatan di bawah kalender yang menampilkan jam, nama mata kuliah, ruang, dan nama dosen sesuai tanggal terpilih.
- [ ] **[UI/Frontend]** Buat *modal/halaman* `Add/Edit Class` (Nama Matkul, Hari/Tanggal, Jam Mulai–Selesai, Ruang, Dosen, Pengulangan Mingguan).
- [ ] **[UI/Frontend]** Tampilkan kartu `Today's Schedule` (kelas terdekat + hitung mundur menit) di halaman Beranda (`Home`).
- [ ] **[Backend/Logic]** Implementasikan logika *query* jadwal berdasarkan tanggal terpilih dan logika perulangan mingguan (*recurring schedule*).

**Kriteria Selesai (Acceptance Criteria):**
* Pengguna dapat menambah, mengedit, dan menghapus jadwal kuliah.
* Mengetuk tanggal di kalender langsung memperbarui daftar kelas dan deadline pada tanggal tersebut secara akurat.
* Kelas terdekat hari ini muncul otomatis di Beranda.

---

### F-04: Manajemen Tugas, Prioritas & Task Breakdown
**Deskripsi Singkat:** Fitur CRUD tugas akademik dilengkapi tingkat prioritas, estimasi durasi, dan pemecah tugas (*sub-tasks*).

**Sub-tugas Teknis:**
- [ ] **[UI/Frontend]** Buat halaman `Tasks` dengan *filter chips* (`All Tasks`, `Today`, `High Priority`, `Exams`) dan tombol aksi mengambang (**"+"**).
- [ ] **[UI/Frontend]** Buat *form* `Add/Edit Task`: Judul Tugas, Pilih Mata Kuliah, Tanggal & Jam Deadline, Estimasi Durasi (menit/jam), dan Prioritas (`High`, `Medium`, `Low`).
- [ ] **[UI/Frontend]** Buat komponen dinamis `Breakdown Steps` di dalam *form* tugas agar pengguna bisa menambah, mencentang, dan menghapus daftar *sub-tasks*.
- [ ] **[UI/Frontend]** Tampilkan ringkasan `Upcoming Tasks` di Beranda lengkap dengan *badge* prioritas dan progres *sub-tasks*.
- [ ] **[Backend/Logic]** Implementasikan relasi *one-to-many* antara `tasks` dan `subtasks` di *local database*.
- [ ] **[Backend/Logic]** Hitung persentase progres tugas secara otomatis berdasarkan jumlah *sub-tasks* yang dicentang.

**Kriteria Selesai (Acceptance Criteria):**
* Pengguna dapat membuat tugas baru lengkap dengan prioritas, estimasi waktu, dan minimal 1 *sub-task* tanpa hambatan (*fix* dari kegagalan S2 di *testing*).
* Perubahan status *sub-task* langsung memperbarui progres tugas dan tersimpan secara persisten.

---

### F-05: Academic Alarm (Proaktif)
**Deskripsi Singkat:** Alarm layar penuh (*fullscreen*) yang berbunyi saat waktu *mulai mengerjakan* tugas tiba, dengan opsi tindakan fleksibel.

**Sub-tugas Teknis:**
- [ ] **[UI/Frontend]** Buat layar *fullscreen* `Academic Alarm` menampilkan jam, nama tugas, estimasi durasi, *badge* prioritas, dan 4 tombol aksi jelas: **Start Focus Mode**, **Snooze 15 Menit**, **Ubah Jadwal**, dan **Mark as Done**.
- [ ] **[Backend/Logic]** Implementasikan logika penjadwalan alarm saat tugas dibuat/diubah, logika *snooze* (+15 menit), dan pembaruan status tugas menjadi `completed` saat `Mark as Done` ditekan.
- [ ] **[Backend/Logic]** Tambahkan penanganan *edge case* mode senyap/DND dan pengecekan bentrok dengan jadwal kuliah aktif (opsi getar saja jika sedang ada kelas).
- [ ] **[Integrasi OS]** Konfigurasikan izin Android `SCHEDULE_EXACT_ALARM`, `USE_FULL_SCREEN_INTENT`, dan penjadwalan *background* (`AlarmManager` / `WorkManager`) beserta pemutar audio & getaran.

**Kriteria Selesai (Acceptance Criteria):**
* Alarm berbunyi dan memunculkan layar *fullscreen* tepat pada waktu mulai yang dijadwalkan meskipun aplikasi sedang ditutup (*background*).
* Menekan `Start Focus Mode` menghentikan alarm dan langsung membuka layar *Focus Mode*; `Snooze 15 Menit` menjadwalkan ulang alarm 15 menit kemudian; `Mark as Done` menandai tugas selesai.
* Jika izin OS ditolak, aplikasi tidak *crash* dan menampilkan panduan aktivasi izin dengan *fallback* notifikasi standar.

---

### F-06: Selective Focus Mode
**Deskripsi Singkat:** Mode fokus yang memblokir aplikasi distraksi sementara waktu namun tetap mengizinkan akses ke aplikasi penunjang belajar (*whitelist*).

**Sub-tugas Teknis:**
- [ ] **[UI/Frontend]** Buat halaman aktif `Focus Mode` menampilkan *countdown timer*, nama tugas & *sub-tasks* aktif, pintasan aplikasi *whitelist* (Chrome, Google, AI, WhatsApp), dan tombol `Exit Focus Mode`.
- [ ] **[UI/Frontend]** Buat *overlay* blokir yang muncul ketika pengguna mencoba membuka aplikasi terblokir (TikTok, Instagram, Game, dll.).
- [ ] **[UI/Frontend]** Buat *pop-up* konfirmasi keluar ("Keluar dari Focus Mode?") dengan tombol `Lanjut Fokus` dan `Ya, Keluar`.
- [ ] **[Backend/Logic]** Implementasikan *state* sesi fokus (`running`, `completed`, `aborted`) dan catat durasi fokus ke tabel `focus_sessions` (jika *force close*, tandai sebagai `incomplete`).
- [ ] **[Integrasi OS]** Implementasikan layanan pemantauan aplikasi aktif (*Android `UsageStatsManager` & `AccessibilityService` / `SYSTEM_ALERT_WINDOW`*) untuk memblokir *package name* aplikasi distraksi secara *real-time*.

**Kriteria Selesai (Acceptance Criteria):**
* Saat *Focus Mode* aktif, membuka aplikasi distraksi (misal: Instagram/TikTok) langsung tertahan oleh layar *overlay* StudyPlan.
* Aplikasi *whitelist* (Chrome, WhatsApp, dll.) tetap dapat dibuka dengan lancar.
* Menekan `Exit Focus Mode` selalu memunculkan dialog konfirmasi sebelum mengembalikan perangkat ke mode normal.

---

### F-07: Penjadwalan Waktu Pengerjaan (Dasar)
**Deskripsi Singkat:** Algoritma dasar untuk menyarankan waktu mulai pengerjaan tugas berdasarkan jadwal kuliah kosong, durasi tugas, dan deadline.

**Sub-tugas Teknis:**
- [ ] **[UI/Frontend]** Buat tampilan rekomendasi jadwal pengerjaan di menu `Calendar / Planner` dengan tombol `Setujui Rencana` dan `Atur Ulang Manual`.
- [ ] **[Backend/Logic]** Buat algoritma pencari slot waktu kosong (*gap finder*) dengan membaca data `courses` (jadwal kuliah) dan `tasks` (deadline & estimasi durasi).
- [ ] **[Backend/Logic]** Urutkan rekomendasi pengerjaan berdasarkan prioritas (`High` > `Medium` > `Low`) dan kedekatan deadline.
- [ ] **[Backend/Logic]** Saat pengguna menyetujui rekomendasi, otomatis simpan `scheduled_start_time` ke tugas dan daftarkan ke sistem *Academic Alarm* (F-05).

**Kriteria Selesai (Acceptance Criteria):**
* Sistem mampu menghasilkan saran slot waktu mulai yang tidak bentrok dengan jadwal kuliah yang sudah terdaftar.
* Pengguna dapat menyetujui rekomendasi (otomatis mengaktifkan alarm) atau menggeser jadwal secara manual.

---

## Fase 2: Penting (Prioritas P1 — Iterasi Berikutnya)

### F-08: Sinkronisasi Google Classroom & Calendar
**Deskripsi Singkat:** Integrasi dua arah dengan Google Calendar dan impor otomatis daftar kelas serta tugas dari Google Classroom.

**Sub-tugas Teknis:**
- [ ] **[UI/Frontend]** Buat *modal* konfirmasi `Connect to Google Classroom` dan status koneksi (`Connected` / `Last synced`) di halaman `Profile -> App Integrations` serta tombol `Sync` di `Calendar`.
- [ ] **[Integrasi API]** Implementasikan OAuth 2.0 *scopes* untuk Google Calendar API dan Google Classroom API (`courses.readonly`, `coursework.me.readonly`).
- [ ] **[Backend/Logic]** Buat *sync engine* untuk memetakan data tugas Classroom menjadi entitas `tasks` lokal serta mekanisme deteksi konflik (*conflict resolution*) jika pengguna mengubah deadline secara manual.

**Kriteria Selesai (Acceptance Criteria):**
* Pengguna dapat menghubungkan akun Google dan melihat daftar tugas dari Google Classroom masuk otomatis ke tab `Tasks` dan `Calendar`.
* Tidak terjadi duplikasi data saat tombol `Sync` ditekan berulang kali.

---

### F-09: Smart Load Balancing & Peringatan Overload
**Deskripsi Singkat:** Deteksi otomatis jika beban pengerjaan tugas harian/mingguan melebihi kapasitas wajar, disertai rekomendasi penyesuaian jadwal.

**Sub-tugas Teknis:**
- [ ] **[UI/Frontend]** Buat komponen *banner* peringatan `Beban Terlalu Padat` pada halaman `Calendar / Planner` lengkap dengan tombol `Lihat Rekomendasi Penyesuaian`.
- [ ] **[Backend/Logic]** Buat kalkulator beban harian (`total_jam_kuliah + total_estimasi_tugas_hari_itu`) dengan ambang batas (*threshold*) yang dapat dikonfigurasi.
- [ ] **[Backend/Logic]** Implementasikan logika distribusi ulang (*load balancing*) untuk memindahkan tugas dengan deadline lebih longgar ke hari lain yang lebih luang.

**Kriteria Selesai (Acceptance Criteria):**
* Jika total estimasi tugas + kuliah melebihi batas harian, peringatan *overload* muncul otomatis.
* Pengguna dapat menerapkan rekomendasi pemindahan jadwal dengan satu ketukan.

---

### F-10: Gamifikasi & Statistik Produktivitas
**Deskripsi Singkat:** Sistem XP, Level (*Scholar*), *Study Streak*, dan grafik statistik produktivitas untuk menjaga motivasi belajar.

**Sub-tugas Teknis:**
- [ ] **[UI/Frontend]** Buat kartu progres XP, Level, dan *Streak* di bagian atas Beranda (`Home`).
- [ ] **[UI/Frontend]** Buat halaman/bagian `Statistik Produktivitas` berisi grafik batang/garis total jam fokus mingguan dan jumlah tugas selesai.
- [ ] **[Backend/Logic]** Implementasikan aturan pemberian XP (misal: +50 XP selesaikan *Focus Mode*, +20 XP selesaikan *sub-task*) dan kalkulasi *Daily Streak* (reset jika tidak ada sesi fokus selesai dalam 24 jam).

**Kriteria Selesai (Acceptance Criteria):**
* Menyelesaikan sesi *Focus Mode* atau tugas langsung menambah XP dan memperbarui *progress bar* level secara *real-time*.
* Grafik statistik menampilkan total jam fokus yang akurat sesuai riwayat `focus_sessions`.

---

### F-11: Timer Pomodoro & Kustomisasi Focus
**Deskripsi Singkat:** Dukungan siklus Pomodoro (fokus/istirahat) dan pengaturan bebas daftar aplikasi yang diblokir maupun diizinkan.

**Sub-tugas Teknis:**
- [ ] **[UI/Frontend]** Buat halaman `Study & Focus Preferences` di Profil untuk mengatur durasi Fokus/Istirahat (default 25/5 menit) dan daftar *toggle* aplikasi terinstal (*Blocked* vs *Allowed*).
- [ ] **[Backend/Logic]** Modifikasi *timer* pada F-06 untuk mendukung siklus *Work Interval* $\rightarrow$ *Short Break* $\rightarrow$ *Long Break* secara otomatis.
- [ ] **[Integrasi OS]** Ambil daftar aplikasi terinstal di perangkat pengguna (`PackageManager` di Android) agar pengguna bisa memilih aplikasi distraksi secara mandiri.

**Kriteria Selesai (Acceptance Criteria):**
* Pengguna dapat mengubah durasi Pomodoro dan daftar aplikasi *whitelist/blacklist*, lalu pengaturan tersebut langsung berlaku pada sesi *Focus Mode* berikutnya.

---

### F-12: Widget Homescreen & Pengingat Bertingkat
**Deskripsi Singkat:** Widget *countdown* deadline di layar utama HP serta notifikasi otomatis bertingkat (H-3, H-1, H-0).

**Sub-tugas Teknis:**
- [ ] **[UI/Frontend]** Buat *Native Homescreen Widget* (Android `AppWidgetProvider` / iOS `WidgetKit`) menampilkan 3 tugas terdekat beserta hitung mundur (*countdown*).
- [ ] **[Backend/Logic]** Jadwalkan notifikasi lokal bertingkat secara otomatis pada H-3, H-1, dan 3 jam sebelum deadline untuk setiap tugas berstatus *belum selesai*.

**Kriteria Selesai (Acceptance Criteria):**
* Widget dapat dipasang di *homescreen* HP, menampilkan data tugas terbaru, dan membuka detail tugas saat diketuk.
* Notifikasi H-3 dan H-1 terkirim tepat waktu tanpa duplikasi.

---

### F-13: Tema Tampilan (Light & Dark Mode)
**Deskripsi Singkat:** Dukungan pergantian tema *Serene Light* dan *Dark Mode* untuk kenyamanan penggunaan di malam hari.

**Sub-tugas Teknis:**
- [ ] **[UI/Frontend]** Definisikan palet warna *Dark Mode* pada *Design System* (menggunakan `#1A1B26` sebagai *surface/background* gelap dengan kontras teks sesuai standar WCAG AA).
- [ ] **[UI/Frontend]** Tambahkan opsi `Light`, `Dark`, dan `Follow System` di menu `Profile -> Appearance & Theme`.
- [ ] **[Backend/Logic]** Simpan preferensi tema di penyimpanan lokal dan terapkan secara instan tanpa perlu *restart* aplikasi.

**Kriteria Selesai (Acceptance Criteria):**
* Seluruh halaman dan komponen UI beradaptasi dengan rapi pada *Light Mode* maupun *Dark Mode* tanpa ada teks yang tidak terbaca.

---

## Fase 3: Opsional (Prioritas P2 — Pengembangan Jangka Panjang)

### F-14: Integrasi SIAKAD & LMS Kampus (BeSmart)
**Deskripsi Singkat:** Impor jadwal KRS, SKS, dan tugas dari portal akademik kampus (dimulai dari *pilot project* BeSmart UNY atau impor file `.ics`/PDF KRS).

**Sub-tugas Teknis:**
- [ ] **[UI/Frontend]** Tambahkan tombol `Sync SIAKAD / BeSmart` dan opsi `Import Jadwal (.ics / PDF)` di halaman `Calendar` dan `App Integrations`.
- [ ] **[Backend/Logic]** Buat *parser* file `.ics` (iCalendar) dan *parser* struktur teks PDF KRS menjadi entitas `courses`.
- [ ] **[Integrasi API]** Hubungkan dengan Moodle Web Services API (untuk BeSmart/LMS berbasis Moodle) menggunakan token autentikasi mahasiswa.

**Kriteria Selesai (Acceptance Criteria):**
* Pengguna dapat mengimpor jadwal kuliah dan daftar tugas dari LMS/file eksternal ke kalender lokal dengan akurasi $\ge$ 95%.

---

### F-15: Asisten AI (Auto Task Breakdown)
**Deskripsi Singkat:** Integrasi LLM untuk memecah deskripsi tugas kompleks menjadi daftar *sub-tasks* dan estimasi durasi secara otomatis.

**Sub-tugas Teknis:**
- [ ] **[UI/Frontend]** Tambahkan tombol **"✨ Pecah dengan AI"** pada *form* `Add/Edit Task` (F-04) lengkap dengan *loading state*.
- [ ] **[Integrasi AI]** Buat layanan klien REST API ke LLM (Gemini API / OpenAI API) dengan *structured output* (JSON) berisi array `{ step_title, estimated_minutes }`.
- [ ] **[Backend/Logic]** Implementasikan *rate limiting* per pengguna dan penanganan *error* jika perangkat sedang *offline* atau kuota API habis.

**Kriteria Selesai (Acceptance Criteria):**
* Menekan tombol AI pada tugas berjudul/berdeskripsi kompleks menghasilkan minimal 3–5 *sub-tasks* yang relevan dan langsung mengisi daftar `Breakdown Steps` dalam waktu $<5$ detik.

---

### F-16: Analisis RPS & Prediksi Nilai/IPK
**Deskripsi Singkat:** Pembacaan dokumen RPS untuk memetakan bobot penilaian mata kuliah serta kalkulator simulasi target IPK.

**Sub-tugas Teknis:**
- [ ] **[UI/Frontend]** Buat halaman `Academic Analytics & GPA Simulator` untuk mengunggah PDF RPS, melihat bobot nilai (Tugas, UTS, UAS), dan menggeser *slider* target nilai.
- [ ] **[Integrasi AI]** Gunakan LLM *multimodal* untuk mengekstrak persentase bobot penilaian dari dokumen PDF RPS yang diunggah.
- [ ] **[Backend/Logic]** Implementasikan rumus kalkulasi IP/IPK berdasarkan SKS dan bobot nilai tiap mata kuliah.

**Kriteria Selesai (Acceptance Criteria):**
* Sistem berhasil mengekstrak komponen penilaian dari dokumen RPS dan menampilkan simulasi perubahan IPK secara akurat saat pengguna mengubah target nilai.

---

### F-17: Kolaborasi Tugas Kelompok
**Deskripsi Singkat:** Fitur berbagi tugas dan *sub-tasks* bersama anggota kelompok untuk memantau progres masing-masing rekan tim.

**Sub-tugas Teknis:**
- [ ] **[UI/Frontend]** Tambahkan *toggle* `Group Task` pada *form* tugas, fitur undang anggota (via email/tautan), dan *badge* penanggung jawab (*assignee*) pada setiap *sub-task*.
- [ ] **[Backend/Logic]** Migrasikan entitas `group_tasks` ke *cloud database* *real-time* (Firebase Firestore / Supabase) dengan aturan keamanan (*Row Level Security*) berbasis keanggotaan grup.
- [ ] **[Integrasi API]** Kirim *push notification* (FCM) ke anggota kelompok ketika ada *sub-task* yang ditugaskan atau diselesaikan.

**Kriteria Selesai (Acceptance Criteria):**
* Anggota kelompok yang diundang dapat melihat tugas yang sama, menandai *sub-task* bagiannya sebagai selesai, dan perubahan tersebut tersinkronisasi secara *real-time* di perangkat anggota lain.