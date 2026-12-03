/** Helper format lokal (Bahasa Indonesia) untuk seksi rekomendasi jadwal. */

function dayKeyOf(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/** Kunci tanggal lokal `yyyy-MM-dd` dari ISO string. */
export function toDayKey(iso: string): string {
  return dayKeyOf(new Date(iso))
}

/** "Hari ini" / "Besok" / "Sen, 4 Mei". */
export function formatDayLabel(dateKey: string, today = new Date()): string {
  const [year, month, day] = dateKey.split('-').map(Number)
  if (!year || !month || !day) return dateKey
  const date = new Date(year, month - 1, day)

  const diff = Math.round(
    (new Date(year, month - 1, day).getTime() -
      new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) /
      86_400_000,
  )
  if (diff === 0) return 'Hari ini'
  if (diff === 1) return 'Besok'

  return date.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' })
}

/** "07.00–08.00" dari dua ISO string pada hari yang sama. */
export function formatTimeRange(startISO: string, endISO: string): string {
  const start = new Date(startISO)
  const end = new Date(endISO)
  const fmt = (date: Date) =>
    `${String(date.getHours()).padStart(2, '0')}.${String(date.getMinutes()).padStart(2, '0')}`
  return `${fmt(start)}–${fmt(end)}`
}

/** "1 jam 30 menit" / "45 menit". */
export function formatDuration(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes))
  const hours = Math.floor(safe / 60)
  const mins = safe % 60
  if (hours === 0) return `${mins} menit`
  if (mins === 0) return `${hours} jam`
  return `${hours} jam ${mins} menit`
}

/** ISO string → nilai input `datetime` lokal (`yyyy-MM-ddTHH:mm`). */
export function toDateTimeInput(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** Tanggal + jam terpisah untuk editor slot. */
export function splitDateTimeInput(value: string): { date: string; time: string } {
  const [date = '', time = ''] = value.split('T')
  return { date, time: time.slice(0, 5) }
}

export function joinDateTimeInput(date: string, time: string): string {
  if (!date || !time) return ''
  return `${date}T${time}`
}