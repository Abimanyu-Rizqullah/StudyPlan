import { db } from './dexie'

/**
 * Pemulihan database lokal.
 *
 * Dexie menolak membuka database bila primary key sebuah object store berubah
 * antar versi (`UpgradeError: Not yet support for changing primary key`).
 * Tanpa penanganan, semua query repository reject dan layar berhenti di
 * skeleton selamanya. Modul ini:
 *
 * 1. Mencoba membuka database seperti biasa.
 * 2. Bila gagal karena skema tidak cocok, membaca seluruh data mentah,
 *    menghapus database lama, membuat ulang dengan skema terbaru, lalu
 *    mengembalikan datanya (auto-migrasi).
 * 3. Bila migrasi gagal, database dibuat ulang dari nol (data awal) agar
 *    aplikasi tetap bisa dipakai.
 */

const BACKUP_KEY = 'studyplan:db-recovery-backup'

/** Kunci localStorage/sessionStorage yang ikut dibersihkan saat reset total. */
const LOCAL_STORAGE_KEYS = [
  'auth-storage',
  'settings-storage',
  'studyplan:seen-notifications',
  'studyplan:dismissed-alarms',
  'studyplan:task-draft:v1',
  BACKUP_KEY,
]

export type DatabaseReadyStatus = 'ok' | 'recovered' | 'reset' | 'failed'

export interface DatabaseReadyResult {
  status: DatabaseReadyStatus
  error?: unknown
}

interface RawSnapshot {
  capturedAt: string
  version: number
  stores: Record<string, unknown[]>
}

function errorName(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'name' in error) {
    return String((error as { name?: unknown }).name ?? '')
  }
  return ''
}

export function describeDatabaseError(error: unknown): string {
  if (error instanceof Error && error.message) return error.message
  if (typeof error === 'object' && error !== null && 'message' in error) {
    const message = String((error as { message?: unknown }).message ?? '')
    if (message) return message
  }
  return 'Kesalahan database lokal tidak diketahui.'
}

/** True untuk error Dexie yang menandakan skema lama tidak kompatibel. */
export function isSchemaMismatch(error: unknown): boolean {
  const name = errorName(error)
  return name === 'UpgradeError' || name === 'VersionError' || name === 'SchemaError'
}

function openRawDatabase(name: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(name)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
    request.onblocked = () => reject(new Error('Database masih dipakai tab lain.'))
  })
}

async function readRawSnapshot(name: string): Promise<RawSnapshot | null> {
  if (typeof indexedDB === 'undefined') return null
  const database = await openRawDatabase(name)
  try {
    const stores: Record<string, unknown[]> = {}
    for (const storeName of Array.from(database.objectStoreNames)) {
      stores[storeName] = await new Promise<unknown[]>((resolve, reject) => {
        const transaction = database.transaction(storeName, 'readonly')
        const request = transaction.objectStore(storeName).getAll()
        request.onsuccess = () => resolve(request.result as unknown[])
        request.onerror = () => reject(request.error)
      })
    }
    return { capturedAt: new Date().toISOString(), version: database.version, stores }
  } finally {
    database.close()
  }
}

function deleteRawDatabase(name: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.deleteDatabase(name)
    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error)
    request.onblocked = () =>
      reject(new Error('Database masih dipakai tab lain. Tutup tab StudyPlan lain lalu muat ulang.'))
  })
}

/**
 * Simpan salinan mentah ke localStorage sebagai jaring pengaman. Bisa gagal
 * karena kuota; itu tidak menghalangi migrasi karena snapshot tetap di memori.
 */
function persistBackup(snapshot: RawSnapshot): void {
  try {
    localStorage.setItem(BACKUP_KEY, JSON.stringify(snapshot))
  } catch (error) {
    console.warn('[StudyPlan] Tidak dapat menyimpan cadangan kecil ke localStorage.', error)
  }
}

async function restoreSnapshot(snapshot: RawSnapshot): Promise<boolean> {
  let restored = false
  for (const table of db.tables) {
    const rows = snapshot.stores[table.name]
    if (!rows || rows.length === 0) continue
    try {
      await table.bulkPut(rows)
      restored = true
    } catch (error) {
      // Satu tabel gagal tidak boleh membatalkan pemulihan tabel lain.
      console.warn(`[StudyPlan] Gagal memulihkan tabel "${table.name}".`, error)
    }
  }
  return restored
}

/** Dipanggil sekali sebelum React dirender. */
export async function ensureDatabaseReady(): Promise<DatabaseReadyResult> {
  try {
    await db.open()
    return { status: 'ok' }
  } catch (error) {
    if (!isSchemaMismatch(error)) {
      console.error('[StudyPlan] Gagal membuka database lokal.', error)
      return { status: 'failed', error }
    }
    console.warn('[StudyPlan] Skema database lama tidak kompatibel. Memulihkan data…', error)
  }

  try {
    // Lepaskan koneksi Dexie yang gagal agar database bisa dibaca/dihapus.
    db.close()
    const snapshot = await readRawSnapshot(db.name)
    if (snapshot) persistBackup(snapshot)

    await deleteRawDatabase(db.name)
    await db.open()

    const restored = snapshot ? await restoreSnapshot(snapshot) : false
    console.info(
      restored
        ? `[StudyPlan] Database dipulihkan. Cadangan mentah tersimpan di "${BACKUP_KEY}".`
        : '[StudyPlan] Database dibuat ulang dengan skema baru.',
    )
    return { status: restored ? 'recovered' : 'reset' }
  } catch (error) {
    console.error('[StudyPlan] Pemulihan database gagal.', error)
    return { status: 'failed', error }
  }
}

/**
 * Reset total: hapus database + seluruh state persisten (sesi login, setelan,
 * pengingat). Digunakan dari Bantuan → Reset Data Lokal. Halaman perlu dimuat
 * ulang setelah ini agar state di memori ikut bersih.
 */
export async function resetLocalDatabase(): Promise<void> {
  db.close()
  await deleteRawDatabase(db.name)

  for (const key of LOCAL_STORAGE_KEYS) {
    try {
      localStorage.removeItem(key)
    } catch {
      // Mode privat bisa melarang akses; abaikan.
    }
    try {
      sessionStorage.removeItem(key)
    } catch {
      // idem
    }
  }

  // Buat ulang database kosong agar pengguna bisa langsung lanjut.
  await db.open()
}
