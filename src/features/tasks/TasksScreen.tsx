import { useState, useEffect, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Button,
  Card,
  Chip,
  EmptyState,
  Input,
  LoadError,
  Modal,
  ProgressBar,
  Skeleton,
  SkeletonRow,
  useToast,
} from '../../components/ui'
import { ScreenHeader, FAB, SegmentedControl } from '../../components/layout'
import { taskRepo, courseRepo, subtaskRepo } from '../../data/repositories'
import { useAuthStore, useUIStore } from '../../state'
import { XP_REWARDS, getEffectiveStreak, getLevelProgress } from '../../lib/gamification'
import type { Subtask, Task } from '../../types'
import {
  formatDeadlineLabel,
  getPriorityLabel,
  isDueWithin24Hours,
} from '../../lib/utils'
import { CheckCircle, Filter, Pencil, Search, Trash2 } from 'lucide-react'

const priorityChipVariant = (priority: Task['priority']): 'success' | 'warning' | 'danger' => {
  switch (priority) {
    case 'high': return 'danger'
    case 'medium': return 'warning'
    case 'low': return 'success'
  }
}

/** Urutan prioritas untuk tie-breaker sorting (deadline lebih dulu). */
const priorityWeight: Record<Task['priority'], number> = { high: 0, medium: 1, low: 2 }

const filterTabs = [
  { value: 'all', label: 'Semua' },
  { value: 'today', label: 'Hari Ini' },
  { value: 'high', label: 'Prioritas Tinggi' },
  { value: 'exams', label: 'Ujian' },
  { value: 'completed', label: 'Selesai' },
] as const

type TaskFilter = (typeof filterTabs)[number]['value']

interface SubtaskProgress {
  done: number
  total: number
}

export function TasksScreen() {
  const navigate = useNavigate()
  const toast = useToast()
  const awardXp = useAuthStore((state) => state.awardXp)
  const showReward = useUIStore((state) => state.showReward)

  const [tasks, setTasks] = useState<Task[]>([])
  const [courseNames, setCourseNames] = useState<Record<string, string>>({})
  const [progress, setProgress] = useState<Record<string, SubtaskProgress>>({})
  const [searchQuery, setSearchQuery] = useState('')
  const [activeFilter, setActiveFilter] = useState<TaskFilter>('all')
  const [loading, setLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      setLoading(true)
      setLoadFailed(false)
      try {
        const [allTasks, courses] = await Promise.all([taskRepo.getAll(), courseRepo.getAll()])
        if (cancelled) return
        const subtaskProgress = await subtaskRepo.getProgressByTaskIds(allTasks.map((task) => task.id))
        if (cancelled) return
        setCourseNames(Object.fromEntries(courses.map((course) => [course.id, course.name])))
        setTasks(allTasks)
        setProgress(subtaskProgress)
      } catch (error) {
        if (cancelled) return
        console.error('[StudyPlan] Gagal memuat daftar tugas.', error)
        setLoadFailed(true)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  const loadTasks = async () => {
    const [allTasks, courses] = await Promise.all([taskRepo.getAll(), courseRepo.getAll()])
    const subtaskProgress = await subtaskRepo.getProgressByTaskIds(allTasks.map((task) => task.id))
    setCourseNames(Object.fromEntries(courses.map((course) => [course.id, course.name])))
    setTasks(allTasks)
    setProgress(subtaskProgress)
  }

  const filteredTasks = useMemo(() => {
    let result = tasks

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase()
      result = result.filter(
        (task) =>
          task.title.toLowerCase().includes(q) ||
          (task.courseId && (courseNames[task.courseId] ?? '').toLowerCase().includes(q)),
      )
    }

    const now = new Date()
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999)

    switch (activeFilter) {
      // Hari Ini: jatuh tempo hari ini atau sudah terlewat dan belum selesai.
      case 'today':
        result = result.filter(
          (task) =>
            task.status !== 'completed' &&
            new Date(task.deadline).getTime() <= endOfToday.getTime(),
        )
        break
      case 'high':
        result = result.filter((task) => task.priority === 'high')
        break
      case 'exams':
        result = result.filter((task) => task.isExam ?? /ujian|exam/i.test(task.title))
        break
      case 'completed':
        result = result.filter((task) => task.status === 'completed')
        break
      default:
        result = result.filter((task) => task.status !== 'completed')
    }

    // Sort: tenggat terdekat dulu, lalu prioritas tinggi, lalu judul.
    return [...result].sort((a, b) => {
      const byDeadline = new Date(a.deadline).getTime() - new Date(b.deadline).getTime()
      if (byDeadline !== 0) return byDeadline
      const byPriority = priorityWeight[a.priority] - priorityWeight[b.priority]
      if (byPriority !== 0) return byPriority
      return a.title.localeCompare(b.title)
    })
  }, [tasks, searchQuery, activeFilter, courseNames])

  const toggleTaskComplete = async (task: Task) => {
    const wasCompleted = task.status === 'completed'
    const completed = !wasCompleted
    const subProgress = progress[task.id]

    // Menandai tugas selesai juga menuntaskan sub-tugas yang tersisa, jadi
    // hadiahnya mencakup +10 XP tugas dan +20 XP untuk setiap sub-tugas baru.
    const newlyCompletedSubtasks =
      completed && subProgress ? Math.max(0, subProgress.total - subProgress.done) : 0
    const earnedXp = XP_REWARDS.task + newlyCompletedSubtasks * XP_REWARDS.subtask

    await taskRepo.setCompleted(task.id, completed)
    if (completed && earnedXp > 0) {
      await awardXp(earnedXp)
    }
    await loadTasks()

    if (completed) {
      const nextUser = useAuthStore.getState().user
      const levelProgress = getLevelProgress(nextUser?.xp ?? 0)
      showReward({
        xp: earnedXp,
        level: levelProgress.level,
        levelPercent: levelProgress.progressPercent,
        streak: getEffectiveStreak(nextUser),
        title: 'Tugas selesai',
      })
    }

    toast.success(
      completed ? 'Tugas selesai' : 'Tugas dibuka kembali',
      completed ? `"${task.title}" ditandai selesai.` : `"${task.title}" kembali berstatus belum selesai.`,
    )
  }

  const handleDelete = async () => {
    if (!taskToDelete) return
    setDeleting(true)
    try {
      const snapshot = taskToDelete
      const subtasks = await subtaskRepo.getByTaskId(snapshot.id)
      await taskRepo.delete(snapshot.id)
      setTaskToDelete(null)
      await loadTasks()

      // Toast aksi global dengan Undo: kembalikan tugas beserta sub-tugasnya.
      toast.success(
        'Tugas dihapus',
        `"${snapshot.title}" dihapus beserta sub-tugasnya.`,
        {
          label: 'Undo',
          onClick: () => {
            void (async () => {
              await taskRepo.restore(snapshot, subtasks as Subtask[])
              await loadTasks()
            })()
          },
        },
      )
    } finally {
      setDeleting(false)
    }
  }

  const handleFilterChange = (value: string) => {
    setActiveFilter(value as TaskFilter)
  }

  if (loading) {
    return (
      <div className="flex flex-col min-h-full">
        <ScreenHeader title="Tugas Saya" subtitle="Memuat tugas..." />
        <div className="screen-scroll">
          <Skeleton className="h-11 w-full rounded-btn" />
          <div className="space-y-3" aria-hidden="true">
            <SkeletonRow />
            <SkeletonRow />
            <SkeletonRow />
            <SkeletonRow />
          </div>
          <p className="sr-only" role="status">
            Memuat daftar tugas…
          </p>
        </div>
      </div>
    )
  }

  if (loadFailed) {
    return (
      <div className="flex flex-col min-h-full">
        <ScreenHeader title="Tugas Saya" subtitle="Gagal memuat tugas" />
        <div className="screen-scroll">
          <LoadError onRetry={() => setReloadKey((key) => key + 1)} />
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col min-h-full">
      <ScreenHeader
        title="Tugas Saya"
        subtitle={`${filteredTasks.length} tugas`}
        actions={
          <Button variant="ghost" size="icon" aria-label="Filter">
            <Filter size={24} />
          </Button>
        }
      />

      <div className="screen-scroll">
        <Input
          placeholder="Cari tugas, topik, mata kuliah..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          leftIcon={<Search size={20} />}
          className="sticky top-16 z-10 bg-surface"
        />

        <SegmentedControl
          options={filterTabs.map((f) => ({ value: f.value, label: f.label }))}
          value={activeFilter}
          onChange={handleFilterChange}
        />

        {filteredTasks.length > 0 ? (
          <div className="space-y-3">
            {filteredTasks.map((task) => {
              const isCompleted = task.status === 'completed'
              const deadline = new Date(task.deadline)
              const isUrgent = !isCompleted && isDueWithin24Hours(deadline)
              const subProgress = progress[task.id]
              const courseName = task.courseId ? courseNames[task.courseId] ?? 'Mata kuliah' : 'Tanpa mata kuliah'

              return (
                <Card key={task.id} className="p-3 transition-colors">
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => void toggleTaskComplete(task)}
                      className={`
                        w-6 h-6 rounded-full border-2 flex-shrink-0 mt-0.5 transition-colors
                        focus:outline-none focus:ring-2 focus:ring-primary/30
                        ${isCompleted
                          ? 'bg-success border-success text-white'
                          : 'border-gray-300 dark:border-gray-600 hover:border-primary'
                        }
                      `}
                      aria-label={isCompleted ? 'Batalkan selesai' : 'Tandai selesai'}
                    >
                      {isCompleted && <CheckCircle size={14} />}
                    </button>

                    <Link to={`/tasks/${task.id}`} className="flex-1 min-w-0 block">
                      <div className="flex items-center gap-2 mb-1">
                        <Chip variant={priorityChipVariant(task.priority)} size="sm">
                          {getPriorityLabel(task.priority)}
                        </Chip>
                        {task.isGroupTask && (
                          <Chip variant="primary" size="sm">
                            Kelompok
                          </Chip>
                        )}
                        {task.conflictFlag && (
                          <Chip variant="warning" size="sm" title="Perubahan manual dipertahankan sampai sinkronisasi berikutnya">
                            Konflik
                          </Chip>
                        )}
                        <span className="text-xs text-gray-500 dark:text-gray-400 truncate">{courseName}</span>
                      </div>
                      <h2
                        className={`
                          text-label font-semibold break-words
                          ${isCompleted ? 'line-through text-gray-500 dark:text-gray-400' : 'text-text'}
                        `}
                      >
                        {task.title}
                      </h2>
                      <p className={`text-sm mt-1 ${isUrgent ? 'text-danger-strong font-medium' : 'text-gray-500 dark:text-gray-400'}`}>
                        {formatDeadlineLabel(deadline)}
                      </p>
                    </Link>

                    <div className="flex flex-col items-center gap-1 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => navigate(`/tasks/${task.id}`)}
                        className="p-1.5 rounded-full text-gray-400 hover:text-primary hover:bg-primary/10 transition-colors"
                        aria-label={`Edit ${task.title}`}
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setTaskToDelete(task)}
                        className="p-1.5 rounded-full text-gray-400 hover:text-danger hover:bg-danger/10 transition-colors"
                        aria-label={`Hapus ${task.title}`}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  {/* Progres sub-tugas: x/y selesai + progress bar */}
                  {subProgress && subProgress.total > 0 && (
                    <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-800">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          Sub-tugas: {subProgress.done}/{subProgress.total} selesai
                        </span>
                        {subProgress.done === subProgress.total && (
                          <span className="text-xs font-medium text-success-strong">Semua selesai</span>
                        )}
                      </div>
                      <ProgressBar
                        value={subProgress.done}
                        max={subProgress.total}
                        size="sm"
                        variant={subProgress.done === subProgress.total ? 'success' : 'primary'}
                      />
                    </div>
                  )}
                </Card>
              )
            })}
          </div>
        ) : (
          <EmptyState
            icon={<Search className="w-8 h-8" />}
            title={activeFilter === 'completed' ? 'Belum ada tugas selesai' : 'Tidak ada tugas'}
            description={
              activeFilter === 'completed'
                ? 'Tugas yang diselesaikan akan muncul di sini'
                : 'Tambahkan tugas pertama kamu untuk memulai perencanaan'
            }
            action={{
              label: activeFilter === 'completed' ? 'Lihat Semua Tugas' : 'Tambah Tugas',
              onClick: () =>
                activeFilter === 'completed' ? setActiveFilter('all') : navigate('/tasks/new'),
            }}
          />
        )}
      </div>

      <FAB onClick={() => navigate('/tasks/new')} aria-label="Tambah tugas baru" />

      {/* Konfirmasi hapus tugas (ikuti pola konfirmasi modal Fase 3) */}
      <Modal
        isOpen={taskToDelete !== null}
        onClose={() => setTaskToDelete(null)}
        title="Hapus tugas?"
        description="Tugas dan semua sub-tugasnya akan dihapus permanen dari perangkat ini."
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-text">
            <span className="font-bold">{taskToDelete?.title}</span> tidak dapat dipulihkan setelah dihapus.
          </p>
          <div className="flex gap-2">
            <Button variant="ghost" className="flex-1" onClick={() => setTaskToDelete(null)}>
              Batal
            </Button>
            <Button variant="destructive" className="flex-1" onClick={() => void handleDelete()} loading={deleting}>
              Ya, Hapus
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}