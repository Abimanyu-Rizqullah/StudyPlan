# Product Requirements Document (PRD): StudyPlan

**Versi Dokumen:** 1.0  
**Tanggal:** 1 Desember 2026  
**Disusun Oleh:** Senior Product Manager  
**Referensi Sumber:** Laporan Riset & Prototipe UI/UX StudyPlan (Abimanyu Rizqullah, UNY)  
**Tautan Prototipe Figma:** [Prototyping StudyPlan](https://tinyurl.com/Prototyping-StudyPlan)  

---

## 1. Overview & Tujuan Proyek

### 1.1 Latar Belakang & Pernyataan Masalah (Problem Statement)
Dengan populasi mahasiswa di Indonesia yang melampaui 8,4 juta orang (BPS, 2025), pengelolaan aktivitas akademik secara mandiri menjadi tantangan krusial. Berdasarkan riset terhadap 62 responden mahasiswa aktif (71% mengambil 8 hingga >10 mata kuliah per semester), ditemukan permasalahan utama:
1. **Pencatatan Tercecer & Lupa Deadline:** Mahasiswa masih mengandalkan catatan terpisah seperti Catatan HP (51,6%), grup WhatsApp (37,1%), dan catatan manual (30,6%), sehingga notifikasi bawaan mudah diabaikan.
2. **Prokrastinasi & Kebingungan Memulai:** Sebanyak 46,8% menunda karena merasa deadline masih lama, 45,2% kewalahan dengan beban tugas, dan 35,5% tidak tahu harus memulai dari mana. Aplikasi *planner* yang ada saat ini hanya mengingatkan *kapan tugas dikumpulkan*, bukan *kapan harus mulai dikerjakan*.
3. **Distraksi Smartphone yang Tinggi:** 35,5% responden merasa sangat terganggu oleh smartphone saat belajar, dengan sumber distraksi utama berasal dari Instagram (54,8%), TikTok (48,4%), WhatsApp (45,2%), YouTube (37,1%), dan Game (33,9%).

### 1.2 Visi & Solusi Produk
**StudyPlan** adalah aplikasi perencana akademik terpadu (*all-in-one academic planner*) khusus mahasiswa yang mendukung pencapaian **SDG 4 (Quality Education)**. Tidak sekadar *to-do list* atau kalender, StudyPlan membantu mahasiswa menentukan prioritas, memecah tugas besar menjadi langkah kecil (*task breakdown*), menjadwalkan waktu mulai pengerjaan secara realistis, serta menjaga fokus melalui fitur unggulan **Academic Alarm** dan **Selective Focus Mode**.

### 1.3 Tujuan Proyek (Objectives)
* Menyatukan jadwal perkuliahan dan daftar tugas akademik dalam satu antarmuka yang ringan, rapi, dan mudah diakses.
* Mengurangi kebiasaan prokrastinasi dan sistem kebut semalam (SKS) melalui sistem pengingat proaktif (*Academic Alarm*) dan estimasi waktu pengerjaan.
* Meminimalkan distraksi media sosial saat belajar tanpa memutus akses ke alat penunjang akademik.
* Memperbaiki aspek *usability* dan performa UI dari iterasi purwarupa sebelumnya.

### 1.4 Metrik Keberhasilan (Success Metrics / KPI)
* **Usability Score (SUS):** Meningkatkan skor rata-rata *System Usability Scale* (SUS) dari **45 (Buruk)** pada pengujian purwarupa awal menjadi **$\ge$ 75 (Baik)** pada rilis MVP.
* **Task Completion Rate:** Meningkatkan tingkat keberhasilan skenario *Tambah Tugas & Breakdown* dari **70%** menjadi **$\ge$ 95%**.
* **Engagement Focus Mode:** Minimal 60% pengguna aktif menggunakan *Focus Mode* setidaknya 3 kali dalam seminggu dengan tingkat *early exit* (keluar sebelum selesai) di bawah 20%.
* **Retensi Pengguna:** Tingkat retensi hari ke-30 (*D30 Retention*) sebesar $\ge$ 35% selama masa semester aktif.

---

## 2. Target Pengguna (User Persona)

Target pengguna utama StudyPlan adalah **mahasiswa aktif (S1/D3/D4)** di Indonesia, khususnya semester 3–6 yang memiliki beban SKS padat (8–10+ mata kuliah per semester).

### Persona 1: "Si Sibuk Multitasking" (Arjuna & Candra)
* **Profil:** Mahasiswa semester 4–6, aktif berorganisasi (ketua proker) atau kuliah sambil bekerja paruh waktu.
* **Kebiasaan:** Menggunakan Google Calendar dan Notes HP, tetapi jadwal sering bentrok antara kuliah, rapat, dan tugas.
* **Kebutuhan (Needs):** Penjadwalan cepat, antarmuka yang intuitif dan *smooth*, serta integrasi jadwal otomatis agar tidak repot input manual.
* **Hambatan (Pain Points):** Mudah terdistraksi saat lelah, sering meremehkan durasi pengerjaan tugas, dan merasa aplikasi *planner* yang ada terlalu kaku atau berat.
* **Tujuan (Goals):** Memiliki jadwal terstruktur agar tetap disiplin di tengah kesibukan dalam dan luar kampus.

### Persona 2: "Si Deadliner & Overwhelmed" (Ali & Silvi)
* **Profil:** Mahasiswa semester 3–4 dengan beban >10 mata kuliah.
* **Kebiasaan:** Mencatat tugas di WhatsApp pribadi atau mengandalkan ingatan; sering mengerjakan tugas mepet deadline.
* **Kebutuhan (Needs):** Pengingat deadline yang tegas (*Academic Alarm*), pemecah tugas (*sub-tasks*) agar tahu harus mulai dari mana, dan sinkronisasi langsung dengan Google Classroom/LMS kampus.
* **Hambatan (Pain Points):** Merasa kewalahan (*overwhelmed*) melihat tumpukan tugas sulit, sering menunda karena tergoda TikTok/Instagram, dan membutuhkan aplikasi yang gratis serta ringan di HP spesifikasi rendah.
* **Tujuan (Goals):** Tidak ada lagi tugas yang terlewat dan mampu menyelesaikan tugas lebih awal dengan hasil maksimal.

---

## 3. Daftar Fitur & Prioritas

Prioritas fitur disusun berdasarkan **Validasi Ahli** (memprioritaskan *Scheduling* & *Alarm* untuk versi awal), **Impact-Effort Matrix**, serta **Temuan Usability Testing**.

### 3.1 P0 — MVP (Wajib Ada di Rilis Pertama)
| ID | Nama Fitur | Deskripsi & Fungsionalitas Utama |
| :--- | :--- | :--- |
| **F-01** | **Autentikasi & Profil Dasar** | Login & Registrasi menggunakan Email Kampus atau *Continue with Google*. Menampilkan info dasar mahasiswa (Nama, NIM, Semester, Prodi). |
| **F-02** | **Onboarding & Interactive Tooltip** | Panduan singkat (*walkthrough*) saat pertama kali masuk untuk mengenalkan letak menu utama (menjawab temuan testing di mana pengguna baru bingung dengan navigasi). |
| **F-03** | **Manajemen Jadwal Perkuliahan** | Input dan tampilan kalender (harian/mingguan/bulanan) untuk jadwal kuliah, ruang, dan dosen dengan penanda warna berbeda antara kelas dan deadline. |
| **F-04** | **Manajemen Tugas, Prioritas & Task Breakdown** | Fitur tambah/edit/hapus tugas (perbaikan kritis dari *testing* S2) dilengkapi tenggat waktu, estimasi durasi, label prioritas (*High/Medium/Low*), dan fitur pemecah tugas (*Sub-tasks*). |
| **F-05** | **Academic Alarm (Proaktif)** | Alarm layar penuh (*fullscreen*) dengan suara dan getaran saat waktu *mulai mengerjakan* tiba. Dilengkapi tombol aksi yang jelas: **Start Focus Mode**, **Snooze 15 Menit**, **Ubah Jadwal**, dan **Mark as Done**. |
| **F-06** | **Selective Focus Mode** | Memblokir akses ke aplikasi distraksi (TikTok, Instagram, Game, dll.) selama sesi pengerjaan, namun tetap mengizinkan aplikasi pendukung belajar (*whitelist*: Chrome, Google, AI, WhatsApp). Dilengkapi *pop-up* konfirmasi jika pengguna ingin keluar lebih awal. |
| **F-07** | **Penjadwalan Waktu Pengerjaan (Dasar)** | Sistem membantu menyarankan slot waktu mulai pengerjaan berdasarkan jadwal kuliah kosong, estimasi durasi, dan kedekatan deadline. |

### 3.2 P1 — Penting (Rilis Iterasi Berikutnya)
| ID | Nama Fitur | Deskripsi & Fungsionalitas Utama |
| :--- | :--- | :--- |
| **F-08** | **Sinkronisasi Google Classroom & Calendar** | Integrasi dua arah dengan Google Calendar dan impor otomatis daftar tugas/deadline dari Google Classroom. |
| **F-09** | **Smart Load Balancing & Peringatan Overload** | Menghitung beban tugas harian/mingguan dan memberikan peringatan visual serta rekomendasi penjadwalan ulang jika beban terlalu padat. |
| **F-10** | **Gamifikasi & Statistik Produktivitas** | Sistem XP, Level (*Scholar*), *Study Streak*, serta grafik ringkasan total jam fokus dan tugas selesai untuk menjaga motivasi. |
| **F-11** | **Timer Pomodoro & Kustomisasi Focus** | Pengaturan durasi fokus/istirahat (misal: 25/5 menit) dan kustomisasi daftar aplikasi yang diblokir/diizinkan. |
| **F-12** | **Widget Homescreen & Pengingat Bertingkat** | Widget *countdown* deadline di layar utama HP serta notifikasi otomatis bertingkat (H-3, H-1, H-0). |
| **F-13** | **Tema Tampilan (Light & Dark Mode)** | Dukungan tema *Serene Light* dan *Dark Mode* untuk kenyamanan mata saat belajar malam hari. |

### 3.3 P2 — Opsional (Pengembangan Jangka Panjang / Roadmap)
| ID | Nama Fitur | Deskripsi & Fungsionalitas Utama |
| :--- | :--- | :--- |
| **F-14** | **Integrasi SIAKAD & LMS Kampus (BeSmart)** | Sinkronisasi jadwal KRS, SKS, dan tugas langsung dari portal akademik kampus (dimulai dari UNY/BeSmart). |
| **F-15** | **Asisten AI (Auto Task Breakdown)** | Integrasi AI untuk membantu mahasiswa memecah tugas kompleks menjadi langkah-langkah *sub-task* dan estimasi waktu secara otomatis. |
| **F-16** | **Analisis RPS & Prediksi Nilai/IPK** | Mengunggah/membaca RPS untuk memetakan bobot penilaian mata kuliah dan mensimulasikan target IPK. |
| **F-17** | **Kolaborasi Tugas Kelompok** | Fitur berbagi *sub-task* dan pelacakan progres bersama anggota kelompok untuk mengurangi penundaan akibat menunggu rekan tim. |

---

## 4. Alur Pengguna (User Flow)

### 4.1 Alur Onboarding & Tambah Tugas (Perbaikan Kritis)
1. Pengguna membuka aplikasi $\rightarrow$ Login / Registrasi (Email atau Google).
2. *Jika pengguna baru:* Muncul *Onboarding Tooltip* singkat menyoroti Beranda, Kalender, Tombol "+", dan Focus Mode.
3. Di Beranda atau Tab **Tasks**, pengguna mengetuk tombol **"+"**.
4. Pengguna mengisi Judul Tugas, Mata Kuliah, Deadline, Tingkat Prioritas (*High/Med/Low*), dan Estimasi Durasi.
5. Pengguna mengetuk **Breakdown Steps** untuk menambahkan daftar *sub-tasks* $\rightarrow$ Ketuk **Save Task**.
6. Sistem menyimpan tugas, memperbarui daftar *Upcoming Tasks* di Beranda, dan menjadwalkan *Academic Alarm*.

### 4.2 Alur Academic Alarm
1. Sistem memantau jadwal waktu mulai pengerjaan tugas di latar belakang (*background*).
2. Saat waktu mulai tiba $\rightarrow$ Layar **Academic Alarm** muncul (*fullscreen* + suara + getaran) menampilkan detail tugas, estimasi durasi, dan status *streak*.
3. Pengguna memilih salah satu tindakan:
   * **Start Focus Mode:** Alarm berhenti $\rightarrow$ Langsung masuk ke *Focus Mode*.
   * **Snooze 15 Menit / Ubah Jadwal:** Sistem mengatur ulang alarm sesuai waktu tunda $\rightarrow$ Kembali ke Beranda.
   * **Mark as Done:** Status tugas diperbarui menjadi selesai $\rightarrow$ Menambah XP $\rightarrow$ Kembali ke Beranda.

### 4.3 Alur Selective Focus Mode
1. Pengguna memulai *Focus Mode* (dari *Academic Alarm* atau tombol "Mulai Mengerjakan" di detail tugas).
2. Sistem mengaktifkan *App Blocker* pada aplikasi distraksi (TikTok, Instagram, Game, dll.) dan menampilkan daftar pintasan aplikasi yang diizinkan (Chrome/Google, AI, WhatsApp).
3. Timer fokus berjalan.
4. *Jika pengguna mencoba membuka aplikasi terblokir:* Muncul layar *overlay* pengingat untuk kembali fokus.
5. *Jika pengguna menekan "Exit Focus Mode" sebelum waktu habis:* Muncul *pop-up* konfirmasi ("Keluar dari Focus Mode?").
   * Pilih **Tidak** $\rightarrow$ Lanjut *Focus Mode*.
   * Pilih **Ya** $\rightarrow$ *Focus Mode* berakhir, HP kembali ke mode normal.
6. *Jika waktu selesai / tugas ditandai selesai:* Sesi berakhir, menampilkan ringkasan fokus & perolehan XP.

### 4.4 Alur Penjadwalan Waktu Pengerjaan (Smart Scheduling)
1. Pengguna masuk ke menu **Calendar / Perencanaan Akademik**.
2. Sistem membaca data deadline, estimasi durasi, tingkat kesulitan, dan jadwal kuliah yang ada.
3. Sistem menghitung beban tugas harian/mingguan:
   * *Jika beban terlalu padat:* Sistem menampilkan peringatan *overload* beserta rekomendasi penyesuaian jadwal.
   * *Jika beban normal:* Sistem langsung menampilkan rekomendasi waktu mulai dan urutan pengerjaan tugas.
4. Pengguna meninjau rekomendasi:
   * **Setuju** $\rightarrow$ Simpan rencana ke kalender & aktifkan *Academic Alarm*.
   * **Tidak Setuju** $\rightarrow$ Pengguna mengatur ulang slot waktu secara manual $\rightarrow$ Simpan rencana.

---

## 5. Kebutuhan Teknis & Integrasi

### 5.1 Arsitektur & Performa (Non-Functional Requirements)
* **Platform Target:** Mobile (Android sebagai prioritas utama karena fleksibilitas izin *App Blocker*, diikuti iOS). Rekomendasi *framework*: **Flutter** atau **React Native** untuk efisiensi pengembangan lintas platform dengan performa animasi 60fps.
* **Ringan & Hemat Baterai:** Ukuran aplikasi maksimal $<50\text{ MB}$, berjalan lancar di perangkat *low-end* (RAM 3–4 GB), dan menggunakan penjadwalan *background* yang hemat daya (misal: Android `WorkManager` / `AlarmManager`).
* **Offline-First:** Data jadwal, tugas, dan *Academic Alarm* harus tersimpan secara lokal (SQLite/Hive) agar tetap berfungsi tanpa koneksi internet, lalu disinkronkan ke *cloud* saat *online*.
* **Model Akses:** Gratis dan bebas iklan (*ad-free*) sesuai ekspektasi utama responden mahasiswa.

### 5.2 Izin Sistem Operasi (OS Permissions)
* **Academic Alarm:** Memerlukan izin `SCHEDULE_EXACT_ALARM`, `USE_FULL_SCREEN_INTENT`, dan pengabaian optimasi baterai agar alarm tidak dimatikan oleh sistem OS.
* **Selective Focus Mode:**
  * *Android:* Memerlukan `UsageStatsManager` dan `AccessibilityService` / `SYSTEM_ALERT_WINDOW` untuk mendeteksi dan memblokir aplikasi distraksi secara *real-time*.
  * *iOS:* Memerlukan integrasi **Apple Screen Time API** (`FamilyControls`, `ManagedSettings`, `DeviceActivity`).

### 5.3 Integrasi API & Eksternal
* **Autentikasi:** Firebase Authentication / OAuth 2.0 (Google Sign-In).
* **Google Ecosystem (P1):** Google Calendar API (sinkronisasi jadwal) dan Google Classroom API (impor kelas & tugas).
* **Akademik Kampus (P2):** Integrasi API resmi atau konektor SIAKAD / Moodle-based LMS (seperti BeSmart UNY).
* **AI Engine (P2):** Integrasi REST API LLM (seperti Gemini API / OpenAI API) untuk fitur *Auto Task Breakdown* dan analisis RPS.

### 5.4 Panduan Desain UI/UX (Design System)
Berdasarkan panduan desain pada purwarupa serta evaluasi *testing* (memperbaiki kesan tampilan "kasar" dan "tersendat"):
* **Palet Warna:**
  * Primary Action: `#2563EB` (Biru)
  * Dark / Text Utama: `#1A1B26`
  * Surface / Card: `#FFFFFF`
  * Background Utama: `#F8F9FF`
* **Tipografi:** `Plus Jakarta Sans` (hierarki jelas antara judul, label prioritas, dan metadata waktu).
* **Interaktivitas:** Pastikan *micro-interactions*, transisi halaman, dan *feedback* tombol (terutama pada form tambah tugas dan alarm) responsif tanpa *lag*.

---

## 6. Edge Cases & Pertanyaan Terbuka (Open Questions)

### 6.1 Edge Cases (Kasus Batas)
1. **Izin OS Ditolak Pengguna:** Jika pengguna menolak izin *Accessibility/Overlay* atau *Exact Alarm*, aplikasi tidak boleh *crash*. Sistem harus menampilkan pesan edukatif tentang fungsi izin tersebut dan tetap mengizinkan penggunaan fitur dasar (kalender & daftar tugas) dengan notifikasi standar.
2. **HP dalam Mode Silent / Do Not Disturb (DND):** Bagaimana perilaku *Academic Alarm* saat mahasiswa sedang berada di dalam kelas dengan HP mode senyap? Perlu opsi pengaturan *"Bypass DND"* atau otomatis beralih ke getar saja jika bertepatan dengan jadwal kuliah yang tercatat di kalender.
3. **Force Close saat Focus Mode:** Jika pengguna mematikan paksa aplikasi (*force stop*) atau me-*restart* HP saat *Focus Mode* aktif, sistem harus mendeteksi sesi yang terputus dan mencatatnya sebagai *incomplete session* (tidak mendapatkan XP/Streak).
4. **Konflik Data Sinkronisasi:** Jika jadwal atau deadline di Google Classroom/SIAKAD berubah sementara pengguna sudah mengubahnya secara manual di StudyPlan, sistem perlu menentukan aturan prioritas (*source of truth*) atau menampilkan notifikasi konflik kepada pengguna.

### 6.2 Pertanyaan Terbuka (Open Questions) untuk Tim Produk & Teknis
1. **Audit Skor SUS yang Rendah (45/100):** Pada pengujian kuantitatif, 4 dari 5 skenario mencapai *Completion Rate* 100%, namun rata-rata skor SUS hanya **45** (kategori *Buruk / Perlu Perbaikan Besar*). Perlu investigasi lebih lanjut: apakah skor rendah ini murni akibat *bug* pada Skenario 2 (tambah tugas) dan performa purwarupa Figma yang tersendat, atau ada masalah fundamental pada struktur informasi?
2. **Paradoks WhatsApp di Focus Mode:** Survei menunjukkan WhatsApp adalah sumber distraksi terbesar ke-3 (**45,2%**), namun hasil wawancara menginginkan WhatsApp tetap diizinkan (*whitelisted*) saat *Focus Mode* untuk koordinasi tugas. Apakah kita perlu membiarkan pengguna memilih sendiri (default: *blocked* atau *allowed*), atau menyediakan fitur *timed access* (misal: akses WA 5 menit tiap 30 menit)?
3. **Keberlanjutan Model Gratis & Open Source:** Responden mengharapkan aplikasi sepenuhnya gratis, bebas iklan, dan bahkan *open source*. Bagaimana strategi pendanaan untuk biaya *server*, *database*, dan terutama biaya API AI (fitur P2) jika aplikasi mulai digunakan oleh ribuan mahasiswa?
4. **Standarisasi Integrasi SIAKAD & BeSmart:** Setiap universitas di Indonesia memiliki sistem SIAKAD dan LMS yang berbeda-beda dan umumnya tidak membuka API publik. Apakah integrasi kampus (P2) akan dimulai khusus untuk UNY (BeSmart) sebagai *pilot project*, atau menggunakan metode impor file (`.ics` / PDF KRS)?
5. **Validasi Logika Prediksi IPK & Beban Tugas:** Pada fitur P1/P2, formula apa yang akan digunakan untuk menentukan ambang batas *"Beban Terlalu Padat"* (misal: maksimal berapa jam kerja per hari di luar jam kuliah) agar rekomendasi jadwal benar-benar realistis bagi tiap mahasiswa?