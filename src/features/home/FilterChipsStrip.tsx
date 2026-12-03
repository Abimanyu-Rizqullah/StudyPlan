import { cn } from '../../lib/utils'

export type TaskFilter = 'all' | 'today' | 'high' | 'exams'

const FILTERS: { value: TaskFilter; label: string }[] = [
  { value: 'all', label: 'Semua Tugas' },
  { value: 'today', label: 'Hari Ini' },
  { value: 'high', label: 'Prioritas Tinggi' },
  { value: 'exams', label: 'Ujian' },
]

interface FilterChipsStripProps {
  value: TaskFilter
  onChange: (value: TaskFilter) => void
}

/** Strip chip filter untuk daftar Upcoming Tasks (F-04 UI). */
export function FilterChipsStrip({ value, onChange }: FilterChipsStripProps) {
  return (
    <div
      className="flex gap-2 overflow-x-auto scrollbar-hide -mx-4 px-4 pb-1"
      role="tablist"
      aria-label="Filter tugas"
    >
      {FILTERS.map((f) => {
        const active = f.value === value
        return (
          <button
            key={f.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(f.value)}
            className={cn(
              'px-4 py-2 rounded-chip text-sm font-semibold whitespace-nowrap transition-colors flex-shrink-0',
              active
                ? 'bg-primary text-white dark:text-slate-950 shadow-soft'
                : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700',
            )}
          >
            {f.label}
          </button>
        )
      })}
    </div>
  )
}
