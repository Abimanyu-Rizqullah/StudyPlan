import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ScreenHeader } from '../../components/layout'
import { Card, LoadError, Skeleton, SkeletonRow } from '../../components/ui'
import { focusRepo, taskRepo } from '../../data/repositories'
import { useAuthStore } from '../../state'
import { ROUTES } from '../../constants/routes'
import type { FocusSession, Task } from '../../types'
import {
  TARGET_FOCUS_BLOCKS,
  WEEKLY_TARGET_HOURS,
  buildWeeklyStudy,
  calculateFocusEfficiency,
  countFocusBlocksToday,
  getBadgeStates,
  getEffectiveStreak,
  getLevelProgress,
} from '../../lib/gamification'
import { FocusQuickStart } from './components/FocusQuickStart'
import { StreakHeroCard } from './components/StreakHeroCard'
import { WeeklyStudyChart } from './components/WeeklyStudyChart'
import { BentoStats } from './components/BentoStats'
import { BadgeGrid } from './components/BadgeGrid'
import { Award } from 'lucide-react'

/**
 * Hub Fokus (F-10): statistik produktivitas, XP/level, streak, grafik belajar
 * mingguan, dan lencana. Seluruh angka diturunkan dari `focus_sessions`,
 * `tasks`, dan `users` dengan aturan Asia/Jakarta yang sama dengan Home.
 */
export function FocusHubScreen() {
  const navigate = useNavigate()
  const { user } = useAuthStore()

  const [tasks, setTasks] = useState<Task[]>([])
  const [sessions, setSessions] = useState<FocusSession[]>([])
  const [selectedTaskId, setSelectedTaskId] = useState('')
  const [loading, setLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      setLoading(true)
      setLoadFailed(false)
      try {
        const [allTasks, allSessions] = await Promise.all([taskRepo.getAll(), focusRepo.getAll()])
        if (cancelled) return
        setTasks(allTasks)
        setSessions(allSessions)
      } catch (error) {
        if (cancelled) return
        console.error('[StudyPlan] Gagal memuat statistik fokus.', error)
        setLoadFailed(true)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [user?.id, reloadKey])

  const activeTasks = useMemo(
    () =>
      tasks
        .filter((task) => task.status !== 'completed')
        .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime()),
    [tasks],
  )

  // Pilihan tetap valid saat daftar tugas berubah; fallback ke tugas terdekat.
  const effectiveSelectedTaskId = activeTasks.some((task) => task.id === selectedTaskId)
    ? selectedTaskId
    : activeTasks[0]?.id ?? ''

  const weeklyStudy = useMemo(() => buildWeeklyStudy(sessions), [sessions])
  const todayBlocks = useMemo(() => countFocusBlocksToday(sessions), [sessions])
  const focusEfficiency = useMemo(() => calculateFocusEfficiency(sessions), [sessions])
  const badges = useMemo(() => getBadgeStates(sessions, tasks), [sessions, tasks])
  const tasksCompleted = useMemo(
    () => tasks.filter((task) => task.status === 'completed').length,
    [tasks],
  )

  const xp = user?.xp ?? 0
  const levelProgress = useMemo(() => getLevelProgress(xp), [xp])
  const currentStreak = getEffectiveStreak(user)

  const handleStartFocus = () => {
    if (!effectiveSelectedTaskId) return
    navigate(ROUTES.focusSession, { state: { taskId: effectiveSelectedTaskId } })
  }

  if (loading) {
    return (
      <div className="flex min-h-full flex-col">
        <ScreenHeader title="Fokus" subtitle="Memuat statistik..." />
        <div className="screen-scroll">
          <Skeleton className="h-28 w-full rounded-card" />
          <div className="space-y-3" aria-hidden="true">
            <SkeletonRow />
            <SkeletonRow />
          </div>
          <p className="sr-only" role="status">
            Memuat statistik fokus…
          </p>
        </div>
      </div>
    )
  }

  if (loadFailed) {
    return (
      <div className="flex min-h-full flex-col">
        <ScreenHeader title="Fokus" subtitle="Gagal memuat statistik" />
        <div className="screen-scroll">
          <LoadError onRetry={() => setReloadKey((key) => key + 1)} />
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-full flex-col">
      <ScreenHeader title="Fokus" subtitle="Gamifikasi & Statistik Produktivitas" />

      <div className="screen-scroll">
        <FocusQuickStart
          tasks={activeTasks}
          selectedTaskId={effectiveSelectedTaskId}
          onSelectTask={setSelectedTaskId}
          onStart={handleStartFocus}
        />

        <StreakHeroCard
          streak={currentStreak}
          todayBlocks={todayBlocks}
          targetBlocks={TARGET_FOCUS_BLOCKS}
        />

        <WeeklyStudyChart days={weeklyStudy} targetHours={WEEKLY_TARGET_HOURS} />

        <BentoStats
          tasksCompleted={tasksCompleted}
          streak={currentStreak}
          focusEfficiency={focusEfficiency}
          xp={xp}
          levelProgress={levelProgress}
        />

        <BadgeGrid badges={badges} />

        <Card className="flex items-start gap-3 bg-primary/5">
          <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-primary/10">
            <Award className="h-5 w-5 text-primary-strong" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-text">Cara mengumpulkan XP</h2>
            <p className="mt-1 text-xs leading-relaxed text-gray-500 dark:text-gray-400">
              +50 XP setiap sesi fokus selesai, +20 XP per sub-tugas, dan +10 XP saat tugas
              dituntaskan. Selesaikan minimal satu sesi fokus setiap hari untuk menjaga streak.
            </p>
          </div>
        </Card>
      </div>
    </div>
  )
}
