# Fase 10 — Iterasi P1/P2 (Opsional, Pasca-MVP)

**Estimasi:** fleksibel · **Dependensi:** Fase 0–9 selesai · **Fitur terkait:** F-08, F-09 (engine), F-12 penuh, F-14…F-17

## Tujuan
Memprioritaskan pengembangan lanjutan setelah MVP web terbit, berdasarkan validasi pengguna & metrik.

## Tugas

### P1 (Nilai tinggi, kerjakan lebih dulu)
- [ ] **[F-08]** **Sinkronisasi Google Classroom & Calendar (nyata)**: OAuth 2.0 scopes (`courses.readonly`, `coursework.me.readonly`, Calendar API); *sync engine* memetakan coursework → `tasks`; dedupe (kunci `syncId`); tampilkan "Terakhir disinkronkan"; dialog konflik (aturan *source of truth*). Figma `47:74`, `4:14`.
- [ ] **[F-09]** **Smart Load Balancing (engine)**: kalkulator beban konfigurasi + algoritma distribusi ulang otomatis (deadline longgar → hari luang); threshold pengguna; pratinjau sebelum terapkan.
- [ ] **[F-12 penuh]** **Push server (FCM Web)** untuk alarm & notifikasi saat app tertutup; PWA shortcuts/badge lebih kaya.
- [ ] **[F-11]** Kustomisasi lanjutan: timer kustom, daftar aplikasi yang bisa ditambah pengguna.

### P2 (Jangka panjang)
- [ ] **[F-14]** Integrasi SIAKAD/LMS kampus (Mulai pilot BeSmart UNY via Moodle Web Services, atau impor `.ics`/PDF KRS dengan parser).
- [ ] **[F-15]** Asisten AI Auto Task Breakdown: tombol "✨ Pecah dengan AI" di form tugas; REST LLM (Gemini/OpenAI) via **backend proxy** (jangan expose API key di klien); structured output `{step_title, estimated_minutes}`; rate limit + penanganan offline/kuota habis.
- [ ] **[F-16]** Analisis RPS & Prediksi IPK: unggah PDF RPS → ekstraksi bobot penilaian (LLM multimodal) + simulator IPK berbasis SKS.
- [ ] **[F-17]** Kolaborasi tugas kelompok: toggle tugas kelompok, undang anggota (email/link), assignee per sub-task, real-time via Firestore/Supabase + push FCM.

### Opsi Platform (bila fitur native menjadi kebutuhan)
- [ ] **Bungkus Capacitor/TWA**: local notification, app blocker setempat (UsageStats/Accessibility pada Android), widget native — arsitektur PWA & struktur kode siap dimigrasikan tanpa penulisan ulang.

## Kriteria Selesai
- Setiap item selesai memenuhi acceptance criteria pada `daftar_fitur_teknis_studyplan.md` (F-08…F-17).
- Sinkronisasi tanpa duplikasi & dengan penanganan konflik; AI breakdown <5 detik, relevan, dengan fallback offline.
- Keputusan platform tambahan (native wrapper) didokumentasikan dengan analisis biaya/manfaat.

## Catatan
- Jangan mulai fase ini sebelum metrik MVP diukur (SUS, completion rate, retensi) agar prioritas berbentuk data.
- Semua integrasi eksternal (AI, sync, LMS) **wajib** melalui backend/proxy untuk keamanan kunci API.