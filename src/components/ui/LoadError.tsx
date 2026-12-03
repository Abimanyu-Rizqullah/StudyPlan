import { AlertTriangle } from 'lucide-react'
import { Button } from './Button'

interface LoadErrorProps {
  title?: string
  description?: string
  onRetry?: () => void
  retryLabel?: string
}

/**
 * Keadaan gagal-memuat data lokal. Dipakai sebagai ganti skeleton agar layar
 * tidak berhenti "memuat" selamanya ketika IndexedDB bermasalah.
 */
export function LoadError({
  title = 'Gagal memuat data',
  description = 'Data lokal tidak dapat dibaca. Coba lagi; bila tetap gagal, buka Bantuan → Reset Data Lokal.',
  onRetry,
  retryLabel = 'Coba lagi',
}: LoadErrorProps) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-3 rounded-card bg-surface p-6 text-center shadow-soft"
      role="alert"
    >
      <AlertTriangle className="h-10 w-10 text-warning-strong" aria-hidden="true" />
      <div>
        <p className="text-label font-semibold text-text">{title}</p>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{description}</p>
      </div>
      {onRetry && (
        <Button size="sm" onClick={onRetry}>
          {retryLabel}
        </Button>
      )}
    </div>
  )
}
