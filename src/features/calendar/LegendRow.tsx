/** Legenda indikator tanggal: dot biru = kelas, dot oranye = tenggat tugas. */
export function LegendRow() {
  return (
    <div className="flex items-center justify-center gap-6">
      <div className="flex items-center gap-1.5 text-sm text-gray-600 dark:text-gray-400">
        <span className="w-3 h-3 rounded-full bg-primary" aria-hidden="true" />
        <span>Kelas</span>
      </div>
      <div className="flex items-center gap-1.5 text-sm text-gray-600 dark:text-gray-400">
        <span className="w-3 h-3 rounded-full bg-warning" aria-hidden="true" />
        <span>Tenggat Tugas</span>
      </div>
    </div>
  )
}