# Rencana Pengujian StudyPlan

Direktori ini disiapkan untuk pengujian unit dan *end-to-end* (E2E) pada fase pengembangan berikutnya.

## Rencana Unit Test (Vitest)

1. **`gapFinder` (`src/lib/scheduling/gapFinder.ts`)**
   - Mencari celah waktu kosong di antara jadwal kuliah berulang dan blok fokus yang sudah terjadwal.
   - Menghormati jam tidur / preferensi jam belajar pengguna.
2. **Perhitungan XP & Level**
   - Validasi penambahan XP saat menyelesaikan sesi fokus dan tugas.
   - Transisi naik level setiap kelipatan 500 XP.
3. **Logika Streak**
   - Pembaruan streak harian saat sesi fokus selesai.
   - Reset streak ketika melewati hari tanpa aktivitas fokus.

## Rencana E2E Test (Playwright)

- Alur onboarding → tambah mata kuliah → tambah tugas → alarm → Focus Mode → verifikasi statistik di `/focus`.
- Verifikasi dukungan offline (PWA Service Worker) & responsivitas viewport `360px` dan `430px`.
