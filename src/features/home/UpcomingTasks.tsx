import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { EmptyState } from '../../components/ui'
import { subtaskRepo } from '../../data/repositories'
import type { Task } from '../../types'
import { ROUTES } from '../../constants/routes'
import { FilterChipsStrip, type TaskFilter } from './FilterChipsStrip'
import { TaskMiniCard } from './TaskMiniCard'
import { ChevronRight, ClipboardList } from 'lucide-react'

interface UpcomingTasksProps {
  tasks: Task[]
  courseNames: Record<string, string>
}

const MAX_VISIBLE = 5

/**
 * Seksi "Tugas Mendatang" (F-04 UI): judul + jumlah, FilterChipsStrip,
 * daftar TaskMiniCard yang diurutkan menurut tenggat terdekat, serta
 * EmptyState dengan CTA ke /tasks/new bila kosong.
 */
export function UpcomingTasks({ tasks, courseNames }: UpcomingTasksProps) {
  const navigate = useNavigate()
  const [filter, setFilter] = useState<TaskFilter>('all')
  const [now, setNow] = useState(() => new Date())
  const [progressMap, setProgressMap] = useState<Record<string, { done: number; total: number }>>({})

  // Perbarui "sekarang" tiap menit agar label tenggat (<24 jam) tetap akurat.
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60_000)
    return () => window.clearInterval(id)
  }, [])

  const upcoming = useMemo(() => tasks.filter((t) => t.status !== 'completed'), [tasks])

  const filtered = useMemo(() => {
    let result = upcoming
    switch (filter) {
      case 'today': {
        const endOfToday = new Date(now)
        endOfToday.setHours(23, 59, 59, 999)
        result = result.filter((t) => new Date(t.deadline) <= endOfToday)
        break
      }
      case 'high':
        result = result.filter((t) => t.priority === 'high')
        break
      case 'exams':
        result = result.filter((t) => (t.isExam ?? false) || /ujian|exam/i.test(t.title))
        break
      default:
        break
    }
    return [...result].sort(
      (a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime(),
    )
  }, [upcoming, filter, now])

  const displayed = filtered.slice(0, MAX_VISIBLE)
  const displayedIds = displayed.map((t) => t.id).join(',')

  // Ambil progres sub-tugas untuk tugas yang ditampilkan (async; saat kosong
  // map dikosongkan lewat hasil Promise.all yang sudah resolve).
  useEffect(() => {
    let cancelled = false
    const ids = displayed.map((t) => t.id)
    Promise.all(
      ids.map((id) =>
        subtaskRepo.getByTaskId(id).then((subs) => [id, subs] as const),
      ),
    ).then((entries) => {
      if (cancelled) return
      const map: Record<string, { done: number; total: number }> = {}
      for (const [id, subs] of entries) {
        map[id] = { done: subs.filter((s) => s.done).length, total: subs.length }
      }
      setProgressMap(map)
    })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [displayedIds])

  const hasAnyUpcoming = upcoming.length > 0

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-heading font-bold text-text">
          Tugas Mendatang ({filtered.length})
        </h2>
        <Link to={ROUTES.tasks} className="text-sm text-primary font-medium flex items-center gap-1">
          Lihat semua <ChevronRight size={14} aria-hidden="true" />
        </Link>
      </div>

      <FilterChipsStrip value={filter} onChange={setFilter} />

      {filtered.length > 0 ? (
        <div className="space-y-3">
          {displayed.map((task) => (
            <TaskMiniCard
              key={task.id}
              task={task}
              courseName={task.courseId ? courseNames[task.courseId] : undefined}
              subtaskProgress={progressMap[task.id]}
              now={now}
            />
          ))}
          {filtered.length > MAX_VISIBLE && (
            <Link
              to={ROUTES.tasks}
              className="block text-center text-sm text-primary hover:underline"
            >
              Lihat {filtered.length - MAX_VISIBLE} tugas lainnya
            </Link>
          )}
        </div>
      ) : (
        <EmptyState
          icon={<ClipboardList className="w-8 h-8" aria-hidden="true" />}
          title={hasAnyUpcoming ? 'Tidak ada tugas pada filter ini' : 'Tidak ada tugas mendatang'}
          description={
            hasAnyUpcoming
              ? 'Coba pilih filter lain untuk melihat tugasmu.'
              : 'Tambahkan tugas pertamamu untuk memulai perencanaan semester.'
          }
          action={
            hasAnyUpcoming
              ? { label: 'Lihat Semua Tugas', onClick: () => setFilter('all') }
              : { label: 'Tambah Tugas', onClick: () => navigate(ROUTES.taskNew) }
          }
        />
      )}
    </div>
  )
}
