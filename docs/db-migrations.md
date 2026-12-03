# Panduan Migrasi Schema Dexie (`studyplan`)

Dokumen ini mencatat aturan perubahan schema IndexedDB melalui Dexie di `src/data/dexie.ts`.

## Aturan Wajib

1. **Setiap perubahan schema = `version(n + 1)` + `.upgrade()`**
   Jangan pernah mengedit definisi `version(n)` yang sudah pernah dirilis/terpasang di browser pengguna. Selalu tambahkan blok `this.version(n + 1).stores({...}).upgrade(async (tx) => { ... })` baru.
2. **JANGAN mengubah `keyPath` atau `autoIncrement` (`++id` ↔ `id`) antar versi**
   Dexie **tidak mendukung** perubahan primary key pada object store yang sudah ada. Mengubah `++id` menjadi `id` (atau sebaliknya) — bahkan dengan menaikkan `version()` + `.upgrade()` — akan melempar
   `UpgradeError: Not yet support for changing primary key` saat database lama dibuka.
   Versi baru **hanya boleh menambah/mengubah index**, bukan keyPath. Bila benar-benar butuh
   primary key berbeda, buat tabel baru (mis. `tasksV2`), salin data, lalu hapus tabel lama.
3. **Catat setiap versi lokal** di tabel riwayat di bawah agar transisi antar-fase tetap terlacak.

## Riwayat Versi

| Versi | Deskripsi Perubahan |
|---|---|
| `v1` | Schema awal dan **satu-satunya versi yang dipakai**. Primary key `++id` untuk `users`, `courses`, `tasks`, `subtasks`, `focusSessions`, `syncQueue`, serta `settings: 'id'`. |

**Keputusan akhir:** skema **tetap mempertahankan `++id`**. Repository selalu mengirim `id`
UUID eksplisit (`crypto.randomUUID()`), sehingga auto-increment tidak pernah benar-benar
dipakai dan perilakunya praktis sama dengan primary key `id`. Percobaan menaikkan ke
`version(2)` dengan primary key `id` dibatalkan karena melanggar batasan Dexie di atas dan
membuat database pengguna lama gagal dibuka.

## Uji Bersih (Reset Database Lokal)

Pengujian migrasi **wajib dimulai dari database yang sudah ada** (jangan dihapus) untuk
memastikan tidak muncul `UpgradeError` dan data lama (setelan, tugas, mata kuliah) tetap
terbaca.

Reset dari kondisi kosong hanya untuk pengembangan awal, jalankan di Console DevTools:

```js
indexedDB.deleteDatabase('studyplan')
```

Kemudian muat ulang halaman agar Dexie membuat ulang database dari awal pada `v1`.
