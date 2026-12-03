import { useMemo, useState } from 'react'
import { Badge, Button, Card, EmptyState, Input, Modal, useToast } from '../../components/ui'
import { CalendarClock, CheckCircle2, Info, Pencil, TriangleAlert } from 'lucide-react'
import type { Course, Task } from '../../types'
import { taskRepo } from '../../data/repositories'
import type { ScheduleBlock } from '../../lib/scheduling/gapFinder'
import { findConflicts, type ConflictInfo } from '../../lib/scheduling/gapFinder'
import { formatDayLabel, formatDuration, formatTimeRange, joinDateTimeInput, splitDateTimeInput, toDateTimeInput, toDayKey } from './scheduleFormat'

interface WorkPlanSectionProps {
  blocks: ScheduleBlock[]
  unplannedTaskIds: string[]
  courses: Course[]
  tasks: Task[]
  /** Dipanggil setelah rencana disimpan agar kalender & agenda terbarui. */
  onSaved: () => void | Promise<void>
}

interface ManualEntry {
  date: string
  time: string
  durationMin: number
}

/**
 * Seksi "Rencana Pengerjaan" (F-07 UI): kartu rekomendasi slot berurutan,
 * tombol "Setujui Rencana" (simpan `scheduledStart` — Academic Alarm aktif
 * otomatis untuk tugas dengan `reminderEnabled`), dan "Atur Ulang Manual"
 * dengan editor slot yang memeriksa bentrok kuliah/tugas lain.
 */
export function WorkPlanSection({
  blocks,
  unplannedTaskIds,
  courses,
  tasks,
  onSaved,
}: WorkPlanSectionProps) {
  const toast = useToast()
  const [approving, setApproving] = useState(false)
  const [editorOpen, setEditorOpen] = useState(false)
  const [savingManual, setSavingManual] = useState(false)

  const pendingTasks = useMemo(
    () => tasks.filter((task) => task.status !== 'completed'),
    [tasks],
  )

  const initialEntries = useMemo(() => {
    const entries: Record<string, ManualEntry> = {}
    for (const block of blocks) {
      const { date, time } = splitDateTimeInput(toDateTimeInput(block.start))
      entries[block.taskId] = { date, time, durationMin: block.durationMin }
    }
    for (const task of pendingTasks) {
      if (entries[task.id] || !task.scheduledStart) continue
      const { date, time } = splitDateTimeInput(toDateTimeInput(task.scheduledStart))
      entries[task.id] = { date, time, durationMin: task.estimateMin }
    }
    return entries
  }, [blocks, pendingTasks])

  const [entries, setEntries] = useState<Record<string, ManualEntry>>(initialEntries)

  const editorTasks = useMemo(() => {
    const seen = new Set<string>()
    const list: Task[] = []
    for (const block of blocks) {
      const task = tasks.find((item) => item.id === block.taskId)
      if (task && !seen.has(task.id)) {
        seen.add(task.id)
        list.push(task)
      }
    }
    for (const task of pendingTasks) {
      if (!seen.has(task.id) && task.scheduledStart) {
        seen.add(task.id)
        list.push(task)
      }
    }
    return list
  }, [blocks, tasks, pendingTasks])

  const conflictFor = (taskId: string): ConflictInfo[] => {
    const entry = entries[taskId]
    if (!entry || !entry.date || !entry.time) return []
    const start = new Date(joinDateTimeInput(entry.date, entry.time))
    if (Number.isNaN(start.getTime())) return []
    const end = new Date(start.getTime() + Math.max(5, entry.durationMin) * 60_000)
    return findConflicts(start.toISOString(), end.toISOString(), courses, tasks, { excludeTaskId: taskId })
  }

  const handleApprove = async () => {
    if (blocks.length === 0) return
    setApproving(true)
    try {
      for (const block of blocks) {
        await taskRepo.update(block.taskId, { scheduledStart: block.start })
      }
      const reminderCount = blocks.filter((block) => {
        const task = tasks.find((item) => item.id === block.taskId)
        return task?.reminderEnabled
      }).length
      toast.success(
        'Rencana disimpan',
        reminderCount > 0
          ? `${blocks.length} blok tersimpan • ${reminderCount} alarm pengingat aktif.`
          : `${blocks.length} blok mulai tersimpan di kalender.`,
      )
      await onSaved()
      setEditorOpen(false)
    } catch {
      toast.error('Gagal menyimpan rencana', 'Coba lagi beberapa saat.')
    } finally {
      setApproving(false)
    }
  }

  const handleManualSave = async () => {
    const payload = editorTasks
      .map((task) => ({ task, entry: entries[task.id] }))
      .filter((item): item is { task: Task; entry: ManualEntry } => Boolean(item.entry?.date && item.entry?.time))

    if (payload.length === 0) {
      toast.info('Belum ada slot diatur', 'Isi tanggal & jam minimal untuk satu tugas.')
      return
    }

    setSavingManual(true)
    try {
      for (const { task, entry } of payload) {
        const start = new Date(joinDateTimeInput(entry.date, entry.time))
        if (Number.isNaN(start.getTime())) continue
        await taskRepo.update(task.id, {
          scheduledStart: start.toISOString(),
          estimateMin: Math.max(5, entry.durationMin),
        })
      }
      toast.success('Jadwal manual disimpan', `${payload.length} tugas diperbarui.`)
      await onSaved()
      setEditorOpen(false)
    } catch {
      toast.error('Gagal menyimpan jadwal manual', 'Coba lagi beberapa saat.')
    } finally {
      setSavingManual(false)
    }
  }

  const updateEntry = (taskId: string, patch: Partial<ManualEntry>) => {
    setEntries((prev) => ({ ...prev, [taskId]: { ...prev[taskId], ...patch } }))
  }

  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <CalendarClock className="w-5 h-5 text-primary flex-shrink-0" aria-hidden="true" />
        <h2 className="text-heading font-bold text-text">Rencana Pengerjaan</h2>
        {blocks.length > 0 && <Badge variant="primary" size="sm">{blocks.length} blok</Badge>}
      </div>

      {blocks.length === 0 ? (
        <Card>
          <EmptyState
            icon={<CalendarClock className="w-8 h-8" />}
            title="Belum ada rekomendasi"
            description={
              pendingTasks.length === 0
                ? 'Semua tugas sudah selesai. Tambahkan tugas baru untuk mendapat saran slot.'
                : 'Semua tugas sudah punya jadwal, atau tidak ada slot luang sebelum tenggat.'
            }
          />
        </Card>
      ) : (
        <>
          <div className="space-y-3">
            {blocks.map((block) => {
              const task = tasks.find((item) => item.id === block.taskId)
              return (
                <Card key={`${block.taskId}-${block.start}`} className="p-3 border-l-4 border-primary">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-sm font-semibold text-primary-strong tabular-nums">
                      {formatTimeRange(block.start, block.end)}
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {formatDayLabel(toDayKey(block.start))}
                      </span>
                      <Badge variant="neutral" size="sm">{formatDuration(block.durationMin)}</Badge>
                    </span>
                  </div>
                  <h3 className="text-label font-bold text-text">{block.taskTitle}</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{block.reason}</p>
                  {task && !task.reminderEnabled && (
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                      Alarm pengingat nonaktif untuk tugas ini.
                    </p>
                  )}
                </Card>
              )
            })}
          </div>

          {unplannedTaskIds.length > 0 && (
            <div className="mt-3 flex items-start gap-2 text-sm text-warning-strong" role="status">
              <Info size={14} className="mt-0.5 flex-shrink-0" aria-hidden="true" />
              <p>
                {unplannedTaskIds.length} tugas tidak kebagian slot sebelum tenggat. Coba longgarkan ambang beban
                atau perpendek estimasi.
              </p>
            </div>
          )}

          <div className="flex gap-2 mt-3">
            <Button className="flex-1" onClick={() => void handleApprove()} loading={approving} disabled={approving}>
              <CheckCircle2 className="w-4 h-4 mr-1" />
              Setujui Rencana
            </Button>
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => {
                setEntries(initialEntries)
                setEditorOpen(true)
              }}
            >
              <Pencil className="w-4 h-4 mr-1" />
              Atur Ulang Manual
            </Button>
          </div>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-2">
            Menyetujui rencana menyimpan waktu mulai tiap blok. Tugas dengan alarm pengingat aktif akan berbunyi
            tepat pada jam mulai.
          </p>
        </>
      )}

      {/* Editor slot manual */}
      <Modal
        isOpen={editorOpen}
        onClose={() => setEditorOpen(false)}
        title="Atur Ulang Manual"
        description="Geser tanggal & jam tiap tugas. Bentrok dengan kuliah atau tugas lain ditandai otomatis."
        size="lg"
      >
        <div className="space-y-4">
          {editorTasks.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">Belum ada tugas untuk diatur.</p>
          ) : (
            editorTasks.map((task) => {
              const entry = entries[task.id]
              const conflicts = conflictFor(task.id)
              return (
                <div key={task.id} className="rounded-card border border-gray-200 dark:border-gray-700 p-3 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-label font-semibold text-text">{task.title}</p>
                    {conflicts.length > 0 && (
                      <span className="flex items-center gap-1 text-xs font-medium text-warning-strong flex-shrink-0">
                        <TriangleAlert size={12} aria-hidden="true" />
                        Bentrok
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      type="date"
                      aria-label={`Tanggal ${task.title}`}
                      value={entry?.date ?? ''}
                      onChange={(event) => updateEntry(task.id, { date: event.target.value })}
                    />
                    <Input
                      type="time"
                      aria-label={`Jam mulai ${task.title}`}
                      value={entry?.time ?? ''}
                      onChange={(event) => updateEntry(task.id, { time: event.target.value })}
                    />
                  </div>

                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-1.5">Durasi (menit)</p>
                    <div className="flex flex-wrap gap-2">
                      {[30, 60, 90, 120].map((minutes) => (
                        <button
                          key={minutes}
                          type="button"
                          onClick={() => updateEntry(task.id, { durationMin: minutes })}
                          className={`px-3 py-1.5 rounded-chip border-2 text-sm font-medium transition-colors ${
                            entry?.durationMin === minutes
                              ? 'border-primary bg-primary/10 text-primary-strong'
                              : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300'
                          }`}
                          aria-pressed={entry?.durationMin === minutes}
                        >
                          {minutes}
                        </button>
                      ))}
                    </div>
                  </div>

                  {conflicts.length > 0 && (
                    <div className="rounded-lg bg-warning/10 p-2 space-y-1" role="status">
                      {conflicts.map((conflict) => (
                        <p key={`${conflict.type}-${conflict.start}`} className="text-xs text-warning-strong">
                          Bentrok dengan {conflict.label}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              )
            })
          )}

          <div className="flex gap-2 pt-1">
            <Button variant="ghost" className="flex-1" onClick={() => setEditorOpen(false)}>
              Batal
            </Button>
            <Button className="flex-1" onClick={() => void handleManualSave()} loading={savingManual}>
              Simpan Jadwal
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

export default WorkPlanSection