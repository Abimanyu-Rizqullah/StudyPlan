# Fase 4 — Manajemen Tugas, Prioritas & Task Breakdown (F-04)

**Estimasi:** 3–4 hari · **Dependensi:** Fase 0 (Fase 2/3 memperkaya tampilan) · **Fitur terkait:** F-04

## Tujuan
Membangun daftar tugas (dengan pencarian & filter) dan form Buat/Edit Tugas lengkap dengan pemecahan sub-tugas (perbaikan kritis dari temuan usability testing).

## Tugas

### Task List (`/tasks`)
- [ ] **[UI]** Header "Tugas Saya" + tombol filter; **Search Bar** "Cari tugas, topik, mata kuliah..." (+ tombol voice search opsional, fasekan belakangan).
- [ ] **[UI]** `TaskFilterTabs` segmented pill: **Semua / Hari Ini / Prioritas Tinggi / Ujian / Selesai** (sesuai Figma `1:439`, `136:36`, `137:37`).
- [ ] **[UI]** `TaskCard`: checkbox bulat "tandai selesai", label matkul + judul, badge prioritas (High=Tinggi/Merah, Medium=Sedang/Oranye, Low=Rendah), baris tenggat ("Tenggat besok, 23.59" / "Tenggat 3 hari lagi"), **progress row** sub-tasks (x/y selesai + progress bar), kartu selesai = dicoret + checkbox emerald terisi.
- [ ] **[UI]** **FAB "+"** (56px) → `/tasks/new`; **empty state** Figma `4:26` bila daftar kosong.
- [ ] **[Logic]** Filter per tab + pencarian (judul/matkul), sort by deadline & prioritas; centang kartu → update status tugas + progres; konfirmasi sebelum hapus (swipe/long-press → aksi hapus/edit).
- [ ] **[Logic]** Hitung progress tugas otomatis dari sub-tasks yang dicentang; simpan persisten.

### Form Buat/Edit Tugas (`/tasks/new`, `/tasks/:id`)
- [ ] **[UI]** Header: tombol back, "Buat Tugas Baru" + subjudul "Alur Tugas".
- [ ] **[UI]** **Section Task Title**: input judul + badge "Wajib"; validasi (tidak boleh kosong).
- [ ] **[UI]** **Section Mata Kuliah**: pemilih course (dropdown; tampilkan "Prof. Henderson • Hall B"); opsi tambah course baru inline bila perlu.
- [ ] **[UI]** **Section Tenggat Waktu**: date-time picker + tampilan "24 Okt 2024 • 23.59" + hint "sisa 4 hari" (warna merah bila ≤24 jam).
- [ ] **[UI]** **Section Tingkat Prioritas**: segmented **Rendah / Sedang / Tinggi**; Tinggi = merah ("Dampak Kritis").
- [ ] **[UI]** **Section Estimasi Waktu**: chip **30 mnt / 1 jam / 2 jam / Kustom** (+ input menit/jam) dan tautan "Blok fokus" (lihat rekomendasi slot — Fase 6).
- [ ] **[UI]** **Section Breakdown Steps & Sub-tugas**: subjudul "Bagi beban kerja menjadi poin yang bisa dikerjakan", daftar sub-task bernomor (tambah/hapus/centang), penghitung jumlah (mis. badge "2"), tombol tambah langkah.
- [ ] **[UI]** **Reminder Alarm Toggle Card**: toggle "Atur Alarm Pengingat" (menjadwalkan Academic Alarm — Fase 5).
- [ ] **[UI]** Sticky bottom CTA **"Simpan Tugas"** (ikon centang), nonaktif/validasi bila judul kosong.

### Logika
- [ ] **[Logic]** CRUD tugas + sub-tasks (relasi one-to-many di Dexie); simpan `priority`, `estimateMin`, `deadline`, `scheduledStart?`, `reminderEnabled`.
- [ ] **[Logic]** Validasi: minimal judul + tenggat; hindari duplikat judul (peringatan halus, bukan blok).
- [ ] **[Logic]** Saat simpan: jika `reminderEnabled` → daftarkan alarm (Fase 5) & perbarui Upcoming Tasks di Home.

## Kriteria Selesai
- Pengguna dapat membuat tugas baru lengkap dengan prioritas, estimasi waktu, dan minimal 1 sub-task tanpa hambatan (memperbaiki kegagalan Skenario 2 pada testing sebelumnya).
- Perubahan status sub-task langsung memperbarui progres tugas dan tersimpan persisten.
- Filter tab, pencarian, dan FAB berfungsi; empty state tampil saat kosong.
- Form & daftar identik dengan desain (light & dark), copy Bahasa Indonesia.

## Referensi Desain
- Task List All/Completed/High: `1:439`, `137:37`, `136:36` · Add Task High/Medium/Low: `1:1065`, `165:791`, `165:1129` (Task Title `1:1069`, Course `1:1078`, Deadline `1:1092`, Priority `1:1108`, Estimate `1:1125`, Breakdown `1:1148`, Reminder `1:1184`) · Dark `8:652`, `141:578`, `141:383`, `8:1027`, `165:1536`, `165:1704`.

## Kamus Copy (ID)
Task Title → Judul Tugas · Required → Wajib · Course Module → Mata Kuliah · Target Deadline → Tenggat Waktu · Priority Level → Tingkat Prioritas · Critical Impact → Dampak Kritis · Estimated Time → Estimasi Waktu · Focus block → Blok fokus · Breakdown Steps & Sub-tasks → Pecah Langkah & Sub-tugas · Reminder Alarm → Alarm Pengingat · Save Task → Simpan Tugas · Due tomorrow, 11:59 PM → Tenggat besok, 23.59 · Due in 3 days → Tenggat 3 hari lagi.

## Catatan Web
- Date/time picker: pakai input native (`input type="datetime-local"`) dikustomisasi — hindari library besar.
- Form auto-save draft lokal agar tidak hilang saat app ditutup.
- Keyboard mobile: `enterkeyhint`, auto-focus maksimal, dan hindari zoom tak sengaja (font-size ≥16px pada input).