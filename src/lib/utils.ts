import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Selisih hari penuh antara dua tanggal (dibulatkan, berdasarkan tanggal lokal). */
function dayDiff(from: Date, to: Date): number {
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate()).getTime()
  const end = new Date(to.getFullYear(), to.getMonth(), to.getDate()).getTime()
  return Math.round((end - start) / 86_400_000)
}

/**
 * Label tenggat Bahasa Indonesia untuk kartu tugas:
 * "Tenggat hari ini, 23.59" / "Tenggat besok, 23.59" / "Tenggat 3 hari lagi".
 */
export function formatDeadlineLabel(date: Date): string {
  const now = new Date()
  const deadline = new Date(date)
  const time = deadline.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })

  if (deadline.getTime() < now.getTime()) {
    return `Tenggat terlewat, ${time}`
  }

  const diff = dayDiff(now, deadline)
  if (diff <= 0) {
    return `Tenggat hari ini, ${time}`
  }
  if (diff === 1) {
    return `Tenggat besok, ${time}`
  }
  if (diff < 7) {
    return `Tenggat ${diff} hari lagi`
  }

  const dateLabel = deadline.toLocaleDateString('id-ID', { day: 'numeric', month: 'long' })
  return `Tenggat ${dateLabel}, ${time}`
}

/** Tenggat dalam ≤24 jam ke depan (termasuk yang sudah terlewat) — indikator merah. */
export function isDueWithin24Hours(date: Date): boolean {
  return new Date(date).getTime() - Date.now() <= 24 * 60 * 60 * 1000
}

/** Hint sisa waktu untuk form: "sisa 4 hari", "sisa 5 jam", "waktunya telah lewat". */
export function formatRemainingTime(date: Date): string {
  const diffMs = new Date(date).getTime() - Date.now()
  if (diffMs <= 0) {
    return 'waktunya telah lewat'
  }

  const days = Math.floor(diffMs / 86_400_000)
  const hours = Math.floor((diffMs % 86_400_000) / 3_600_000)
  const minutes = Math.floor((diffMs % 3_600_000) / 60_000)

  if (days > 0) {
    return `sisa ${days} hari${hours > 0 ? ` ${hours} jam` : ''}`
  }
  if (hours > 0) {
    return `sisa ${hours} jam`
  }
  return `sisa ${minutes} menit`
}

/** Format panjang untuk pratinjau tenggat: "24 Okt 2024 • 23.59". */
export function formatDeadlineFull(date: Date): string {
  const deadline = new Date(date)
  const datePart = deadline.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
  const timePart = deadline.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
  return `${datePart} • ${timePart}`
}

export function getPriorityLabel(priority: 'low' | 'medium' | 'high'): string {
  switch (priority) {
    case 'high': return 'Tinggi'
    case 'medium': return 'Sedang'
    case 'low': return 'Rendah'
  }
}