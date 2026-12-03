import { useMemo, useState } from 'react'
import { Button, Card, Modal, useToast } from '../../components/ui'
import { CalendarClock, TriangleAlert } from 'lucide-react'
import type { Course, Task } from '../../types'
import { taskRepo } from '../../data/repositories'
import type { DayLoad, GapFinderOptions } from '../../lib/scheduling/gapFinder'
import { previewLoadBalancing } from '../../lib/scheduling/gapFinder'
import { formatDayLabel, toDateTimeInput, splitDateTimeInput, toDayKey } from './scheduleFormat'

interface OverloadBannerProps {
  /** Hari yang bebannya melebihi ambang (dari gapFinder). */
  overloadedDays: DayLoad[]
  courses: Course[]
  tasks: Task[]
  options: GapFinderOptions
  onApplied: () => void | Promise<void>
}

/**
 * Banner "Beban Terlalu Padat" (F-09 UI dasar): menghitung jam kuliah +
 * estimasi tugas harian, membandingkan ambang, lalu menawarkan rekomendasi
 * pemindahan tugas ber-deadline longgar ke hari lebih luang (satu ketukan).
 */
export function OverloadBanner({ overloadedDays, courses, tasks, options, onApplied }: OverloadBannerProps) {
  const toast = useToast()
  const [modalOpen, setModalOpen] = useState(false)
  const [applying, setApplying] = useState(false)
  // Kunci tanggal hari ini dihitung sekali per mount (hindari `new Date()` saat render).
  const [todayKey] = useState(() => toDayKey(new Date().toISOString()))

  const preview = useMemo(
    () => (overloadedDays.length > 0 ? previewLoadBalancing(courses, tasks, options) : null),
    [overloadedDays, courses, tasks, options],
  )
  const suggestions = preview?.suggestions ?? []

  // Hari yang terdampak (asal + tujuan) beserta beban sebelum & sesudah.
  const affectedDays = useMemo(() => {
    if (!preview) return []
    const dates = new Set<string>()
    for (const suggestion of preview.suggestions) {
      dates.add(suggestion.fromDate)
      dates.add(suggestion.toDate)
    }
    const beforeByDate = new Map(preview.before.map((load) => [load.date, load]))
    const afterByDate = new Map(preview.after.map((load) => [load.date, load]))
    return [...dates]
      .map((date) => ({
        date,
        before: beforeByDate.get(date),
        after: afterByDate.get(date),
      }))
      .sort((a, b) => a.date.localeCompare(b.date))
  }, [preview])

  if (overloadedDays.length === 0) return null

  // Tampilkan hari ini bila ikut padat; otherwise hari paling padat.
  const worst =
    overloadedDays.find((day) => day.date === todayKey) ??
    [...overloadedDays].sort((a, b) => b.totalHours - a.totalHours)[0]
  const summary = `${formatDayLabel(worst.date)}: ${worst.taskHours} jam tugas + ${worst.courseHours} jam kuliah (ambang ${worst.thresholdHours} jam)`

  const handleApply = async () => {
    if (suggestions.length === 0) return
    setApplying(true)
    try {
      for (const suggestion of suggestions) {
        await taskRepo.update(suggestion.taskId, { scheduledStart: suggestion.newStart })
      }
      toast.success('Penyesuaian diterapkan', `${suggestions.length} tugas dipindah ke hari lebih luang.`)
      setModalOpen(false)
      await onApplied()
    } catch {
      toast.error('Gagal menerapkan penyesuaian', 'Coba lagi beberapa saat.')
    } finally {
      setApplying(false)
    }
  }

  return (
    <>
      <div
        className="rounded-card-lg border border-warning/40 bg-warning/10 p-3 flex items-start gap-3"
        role="alert"
      >
        <span className="flex-shrink-0 mt-0.5 text-warning-strong">
          <TriangleAlert className="w-5 h-5" aria-hidden="true" />
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-label font-bold text-text">Beban Terlalu Padat</p>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-0.5">{summary}</p>
          {overloadedDays.length > 1 && (
            <p className="text-xs text-gray-500 dark:text-gray-500 mt-0.5">
              +{overloadedDays.length - 1} hari lain juga melebihi ambang.
            </p>
          )}
          <Button
            variant="secondary"
            size="sm"
            className="mt-2"
            onClick={() => setModalOpen(true)}
          >
            Lihat Rekomendasi Penyesuaian
          </Button>
        </div>
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Rekomendasi Penyesuaian"
        description="Pindahkan tugas ber-deadline longgar ke hari yang lebih luang."
        size="lg"
      >
        <div className="space-y-4">
          {suggestions.length === 0 ? (
            <Card className="p-4">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Tidak ada hari luang dalam {options.horizonDays ?? 7} hari ke depan. Pertimbangkan memperpanjang
                estimasi, menambah jam aktif, atau menaikkan ambang beban.
              </p>
            </Card>
          ) : (
            <div className="space-y-3">
              {suggestions.map((suggestion) => {
                const { date, time } = splitDateTimeInput(toDateTimeInput(suggestion.newStart))
                return (
                  <Card key={suggestion.taskId} className="p-3 border-l-4 border-primary">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-sm font-semibold text-primary-strong">
                        {formatDayLabel(suggestion.toDate)}
                      </span>
                      <span className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                        <CalendarClock size={12} aria-hidden="true" />
                        {date} • {time}
                      </span>
                    </div>
                    <h3 className="text-label font-bold text-text">{suggestion.taskTitle}</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                      Dari {formatDayLabel(suggestion.fromDate)} — {suggestion.reason}
                    </p>
                  </Card>
                )
              })}
            </div>
          )}

          {/* Pratinjau dampak: beban harian sebelum vs sesudah penyesuaian. */}
          {affectedDays.length > 0 && (
            <Card className="bg-primary/5">
              <h3 className="text-label font-semibold text-text mb-2">Dampak pada beban harian</h3>
              <div className="space-y-2">
                {affectedDays.map((day) => (
                  <div
                    key={day.date}
                    className="flex items-center justify-between gap-2 text-sm"
                  >
                    <span className="min-w-0 flex-1 truncate text-text">
                      {formatDayLabel(day.date)}
                    </span>
                    <span className="flex-shrink-0 tabular-nums text-gray-600 dark:text-gray-300">
                      {day.before?.totalHours ?? 0} jam →{' '}
                      <strong className="text-text">{day.after?.totalHours ?? 0} jam</strong>
                    </span>
                    {day.after && day.after.overloaded ? (
                      <span className="flex-shrink-0 text-xs font-medium text-warning-strong">
                        Masih di atas ambang
                      </span>
                    ) : (
                      <span className="flex-shrink-0 text-xs font-medium text-success-strong">
                        Sesuai ambang
                      </span>
                    )}
                  </div>
                ))}
              </div>
              <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                Ambang beban {preview?.thresholdHours ?? options.workloadThresholdHours ?? 4} jam •
                {preview ? ` ${Math.round((preview.movedMin / 60) * 10) / 10} jam tugas dipindahkan` : ''}
              </p>
            </Card>
          )}

          <div className="flex gap-2 pt-1">
            <Button variant="ghost" className="flex-1" onClick={() => setModalOpen(false)}>
              Nanti Saja
            </Button>
            <Button
              className="flex-1"
              onClick={() => void handleApply()}
              loading={applying}
              disabled={applying || suggestions.length === 0}
            >
              Terapkan
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}

export default OverloadBanner