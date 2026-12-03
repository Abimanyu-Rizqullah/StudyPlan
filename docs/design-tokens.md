# Design Token StudyPlan

Sumber tunggal token adalah `src/styles/tokens.css` (variabel `--app-*`), dipetakan ke utilitas Tailwind lewat `tailwind.config.js` (alias `--color-*`). Mode gelap memakai kelas `html.dark` yang diterapkan `themeStore`, dengan nilai awal mengikuti `prefers-color-scheme`.

## Warna dasar

| Token | Light | Dark | Pemakaian |
|---|---|---|---|
| `--app-primary` | `#2563EB` | `#3B82F6` | Aksi utama, tautan, indikator aktif |
| `--app-text` | `#1A1B26` | `#F3F4F6` | Teks utama |
| `--app-surface` | `#FFFFFF` | `#1A1B26` | Kartu, sheet, input |
| `--app-bg` | `#F8F9FF` | `#0F1017` | Latar halaman |
| `--app-success` | `#10B981` | `#34D399` | Status selesai/positif |
| `--app-warning` | `#F59E0B` | `#FBBF24` | Tenggat dekat, peringatan |
| `--app-danger` | `#EF4444` | `#F87171` | Prioritas tinggi, hapus |
| `--app-danger-solid` | `#DC2626` | `#B91C1C` | Latar tombol destruktif (teks putih) |
| `--app-primary-container` | `#E0E7FF` | `#1E3A5F` | Latar tombol sekunder |

## Warna teks di atas tint (AA)

Chip/badge memakai latar `warna/10`. Warna teks khusus dipakai agar kontras ≥ 4.5:1, tersedia sebagai utilitas `text-primary-strong`, `text-success-strong`, `text-warning-strong`, `text-danger-strong`.

| Pasangan | Light | Rasio | Dark | Rasio |
|---|---|---|---|---|
| primary | `#1D4ED8` di `#E9EFFD` | 5.82:1 | `#93C5FD` di `#1D253B` | 8.44:1 |
| success | `#047857` di `#E7F8F2` | 4.99:1 | `#34D399` di `#1D2D32` | 7.41:1 |
| warning | `#B45309` di `#FEF5E7` | 4.65:1 | `#FBBF24` di `#312B26` | 8.36:1 |
| danger | `#B91C1C` di `#FDECEC` | 5.66:1 | `#F87171` di `#30242E` | 5.36:1 |

Referensi lain: `#2563EB` di putih = 5.17:1; `#6B7280` di `#F8F9FF` = 4.60:1; `#9CA3AF` di `#1A1B26` = 6.73:1; putih di `--app-danger-solid` = 4.83:1 (dark 6.47:1).

> Jangan memakai `text-success`, `text-warning`, atau `text-danger` mentah untuk teks di atas latar tint/putih — gunakan varian `-strong`.

## Tipografi

Font: **Plus Jakarta Sans** (self-host via `@fontsource`, subset latin), fallback `system-ui, sans-serif`.

| Peran | Ukuran / line-height | Weight |
|---|---|---|
| display | 32px / 1.2 | Bold (700) |
| heading | 24px / 1.3 | Bold (700) |
| label | 14px / 1.4 | SemiBold (600) |
| metadata | 12px / 1.4 | Medium (500) |

## Radius & bayangan

| Token | Nilai |
|---|---|
| `rounded-btn` | 12px |
| `rounded-card` | 16px |
| `rounded-card-lg` | 24px |
| `rounded-chip` | 9999px (full) |
| `shadow-soft` | `0 4px 16px rgba(26, 27, 38, 0.08)` |

## Layout shell

- `MobileShell`: maksimum 480px, terpusat di desktop.
- `BottomNav`: 5 tab (Beranda, Kalender, Tugas, Fokus, Profil), tinggi 75px, pill aktif `bg-primary/10`, safe-area bawah.
- `FAB`: 56px pada daftar tugas.
- Safe area: `env(safe-area-inset-*)` melalui utilitas `.safe-*`.

## Skala jarak (spacing)

Satu sumber jarak supaya ritme antar-layar konsisten. Kontainer scroll layar
memakai kelas bersama `.screen-scroll` (`flex-1 overflow-y-auto px-4 pb-24
space-y-5`).

| Peran | Nilai | Kelas |
|---|---|---|
| Section → section (antar kartu blok) | 20px | `space-y-5` |
| Padding kartu | 16px (hero 20px / compact 12px) | `p-4` / `p-5` / `p-3` |
| Judul kartu → konten | 12px | `mb-3` |
| Item daftar (tugas/jadwal) | 12px | `space-y-3` |
| Field form | 16px | `space-y-4` |
| Baris daftar setelan (target sentuh) | 16px vertikal | `py-4` |
| Bawah layar | 24px | `pb-24` |

> Jangan menumpuk padding bawah: cukup `.screen-scroll`/`pb-24` sekali per layar.
