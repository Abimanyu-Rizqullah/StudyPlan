# Fase 3 — Kalender & Jadwal Perkuliahan (F-03)

**Estimasi:** 3 hari · **Dependensi:** Fase 0 · **Fitur terkait:** F-03 Manajemen Jadwal Perkuliahan

## Tujuan
Membangun halaman Kalender sesuai Figma `1:86`: kartu kalender bulanan dengan indikator titik kelas/deadline, daftar agenda per tanggal terpilih, modal tambah/edit kelas, dan pill sinkronisasi (state UI saja).

## Tugas

### Kalender Bulanan
- [ ] **[UI]** `MonthCalendarCard`: header pemilih bulan (judul bulan + tahun, tombol "Hari ini", tombol ‹ bulan sebelumnya › bulan berikutnya).
- [ ] **[UI]** Baris nama hari (Sen–Min); **grid tanggal** 7×5–6: tanggal bulan lain (redup), tanggal normal, tanggal terpilih (rounded + overlay), indikator **dot biru = ada kelas**, **dot oranye = ada tenggat tugas**, keduanya bisa muncul bersamaan (dual dot).
- [ ] **[UI]** `LegendRow`: "Kelas" (dot biru) / "Tenggat Tugas" (dot oranye) sesuai `1:294`.
- [ ] **[Logic]** Bangun matriks bulan (offset awal pekan, trailing/leading days), tandai hari per tanggal lokal (timezone Asia/Jakarta).
- [ ] **[Logic]** Tap tanggal → set `selectedDate`, perbarui agenda; animasi transisi bulan yang halus (60fps).

### Agenda (Time-Slotted Schedule Cards)
- [ ] **[UI]** Header agenda: ikon + "Agenda · [Tanggal]" + badge jumlah kegiatan.
- [ ] **[UI]** `ScheduleCard` sesuai Figma `1:311`–`1:378`: row jam + badge tipe, judul (mis. "Matematika Diskrit"), baris metadata (jam, ruang, dosen), **left border indicator warna**: Biru = kelas, Indigo = praktikum/lab, Emerald = seminar, **Merah = tenggat tugas**.
- [ ] **[UI]** Kartu tugas/deadline (contoh "Assignment 2 Submission: UX Persona") dengan badge tenggat & warna merah.
- [ ] **[Logic]** Query agenda per `selectedDate`: kelas (recurring weekly) + tugas dengan deadline di tanggal tsb; urutkan by waktu.

### Add / Edit Class (modal)
- [ ] **[UI]** Modal `AddEditClassModal`: Nama Mata Kuliah, Pilih Hari/Tanggal, Jam Mulai–Selesai, Ruang, Dosen, opsi **pengulangan mingguan** (toggle + sampai tanggal opsional), warna/kategori token (Biru/Indigo/Emerald).
- [ ] **[Logic]** Simpan ke `courses` + hitung kemunculan (recurrence) tanpa menulis baris berulang (generate on-the-fly saat query).
- [ ] **[Logic]** Edit & hapus kelas; konfirmasi hapus; update tampilan kalender & agenda real-time.

### Header & Sinkronisasi
- [ ] **[UI]** Header "Jadwal & Kalender" + subjudul "Kelola kuliah, praktikum & tenggat".
- [ ] **[UI]** `SyncPill` "Sinkronkan Google Classroom" dengan state: **Connected** (badge hijau) / **Belum terhubung** (buka `/integrations/google-classroom`); **tanpa panggilan API di fase ini** (integrasi nyata = Fase 10 / F-08).

## Kriteria Selesai
- Pengguna dapat menambah, mengedit, dan menghapus jadwal kuliah (termasuk pengulangan mingguan).
- Mengetuk tanggal di kalender langsung memperbarui daftar kelas & tenggat dengan akurat.
- Kelas terdekat hari ini siap dikonsumsi oleh Beranda (Fase 2).
- Dot indikator, legend, dan warna border kartu sesuai desain; dark mode rapi.

## Referensi Desain
- Calendar & Schedule `1:86` (Monthly Calendar Card `1:101`, Agenda `1:303`, kartu `1:311`–`1:378`, legend `1:294`) · GC sync `47:74`, `4:14` · Dark `8:298`.

## Catatan Web
- Interaksi kalender harus touch-friendly (sel ±40px) dan tanpa hover-only.
- Recurrence dihitung on-the-fly; simpan definisi, bukan instans.
- Zona waktu: simpan ISO lokal + tampilkan format Indonesia ("24 Okt 2024 • 23.59").