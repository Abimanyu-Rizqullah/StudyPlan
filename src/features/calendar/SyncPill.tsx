import { CalendarSync, CheckCircle2, Link2, RefreshCw } from 'lucide-react'
import { cn } from '../../lib/utils'

interface SyncPillProps {
  /** Status koneksi Google Classroom. */
  connected?: boolean
  /** Sedang menjalankan sinkronisasi (tombol dibuat non-aktif + spinner). */
  syncing?: boolean
  /** ISO waktu sinkronisasi terakhir yang berhasil. */
  lastSyncedAt?: string
  /** Jalankan sinkronisasi (F-08: pratinjau + dialog konflik). */
  onSync?: () => void
}

function lastSyncLabel(iso?: string): string {
  if (!iso) return 'Belum pernah disinkronkan'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'Belum pernah disinkronkan'
  return `Terakhir: ${date.toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })}`
}

/**
 * Pill sinkronisasi Google Classroom (F-08).
 *
 * Sekarang memicu sinkronisasi nyata: menarik coursework → `tasks` dan
 * jadwal → `courses` dengan dedupe `syncId`, lalu menampilkan dialog pratinjau
 * beserta resolusi konflik. Status integrasi lain tetap di halaman Integrasi.
 */
export function SyncPill({ connected = true, syncing = false, lastSyncedAt, onSync }: SyncPillProps) {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onSync}
        disabled={syncing}
        className={cn(
          // `min-w-0` wajib: sebagai flex item, tombol ini menolak menyusut di bawah
          // lebar minimum kontennya (ikon + badge "Terhubung"), sehingga kartu jadi
          // lebih lebar dari shell dan halaman bisa digeser ke samping.
          'min-w-0 flex-1 overflow-hidden bg-surface rounded-card-lg shadow-card p-4',
          'flex items-center gap-3 text-left transition-all duration-100 active:scale-[0.98]',
          'focus:outline-none focus:ring-2 focus:ring-primary/30',
          syncing && 'opacity-70',
        )}
      >
        <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
          {syncing ? (
            <RefreshCw className="w-5 h-5 text-primary-strong animate-spin" aria-hidden="true" />
          ) : (
            <CalendarSync className="w-5 h-5 text-primary-strong" aria-hidden="true" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-label font-semibold text-text truncate">
            {syncing ? 'Menyinkronkan…' : 'Sinkronkan Google Classroom'}
          </p>
          <p className="text-metadata text-gray-500 dark:text-gray-400 truncate">
            {connected ? lastSyncLabel(lastSyncedAt) : 'Hubungkan akun kampus untuk menarik tugas'}
          </p>
        </div>

        {connected ? (
          <span className="flex items-center gap-1 px-2 py-1 rounded-chip bg-success/10 text-success-strong text-xs font-medium flex-shrink-0">
            <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
            Terhubung
          </span>
        ) : (
          <span className="flex items-center gap-1 px-2 py-1 rounded-chip bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 text-xs font-medium flex-shrink-0">
            <Link2 className="w-3 h-3" aria-hidden="true" />
            Belum terhubung
          </span>
        )}
      </button>
    </div>
  )
}

export default SyncPill