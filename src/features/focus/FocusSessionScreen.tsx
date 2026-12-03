import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { Button, Card, EmptyState, LoadError } from '../../components/ui'
import AppBlockerCard from './components/AppBlockerCard'
import ExitFocusDialog from './components/ExitFocusDialog'
import PomodoroRing from './components/PomodoroRing'
import { courseRepo, focusRepo, taskRepo } from '../../data/repositories'
import { releaseWakeLock } from '../../lib/wakeLock'
import { useAuthStore, useFocusSessionStore, useSettingsStore, useUIStore } from '../../state'
import { XP_REWARDS, getEffectiveStreak, getLevelProgress } from '../../lib/gamification'
import { COPY } from '../../constants/copy'
import { Pause, Play, RotateCcw, SkipForward, Volume2, VolumeX, X } from 'lucide-react'
import type { Course, Task } from '../../types'

/** Interval tick timer (ms) + deteksi penyelesaian blok. */
const TICK_INTERVAL_MS = 500

function formatDuration(totalSec: number): string {
  const minutes = Math.floor(totalSec / 60)
  const seconds = totalSec % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

/**
 * Focus Mode (F-06) — versi web/PWA. Timer berbasis timestamp sehingga
 * tetap akurat saat tab tersembunyi, sesi tercatat di `focus_sessions`,
 * wake lock menjaga layar menyala, dan pemblokir aplikasi bersifat
 * informasional/self-block.
 */
export function FocusSessionScreen() {
  const navigate = useNavigate()
  const location = useLocation()
  const { taskId: paramTaskId } = useParams<{ taskId?: string }>()
  const locationTaskId = (location.state as { taskId?: string } | null)?.taskId
  const targetTaskId = paramTaskId ?? locationTaskId

  const { settings } = useSettingsStore()
  const showToast = useUIStore((state) => state.showToast)
  const showReward = useUIStore((state) => state.showReward)
  useAuthStore((state) => state.user)

  const focusMin = settings?.focusMin ?? 25
  const cycles = settings?.cycles ?? 4

  const status = useFocusSessionStore((state) => state.status)
  const summary = useFocusSessionStore((state) => state.summary)
  const remainingMs = useFocusSessionStore((state) => state.remainingMs)
  const soundOn = useFocusSessionStore((state) => state.soundOn)
  const sessionIndex = useFocusSessionStore((state) => state.sessionIndex)

  const [tasks, setTasks] = useState<Task[]>([])
  const [coursesMap, setCoursesMap] = useState<Record<string, Course>>({})
  const [loading, setLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [selectedTask, setSelectedTask] = useState<Task | null>(null)
  const [showExitDialog, setShowExitDialog] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const store = useFocusSessionStore

  useEffect(() => {
    let active = true

    const load = async () => {
      setLoading(true)
      setLoadFailed(false)
      try {
        const [allTasks, allCourses] = await Promise.all([taskRepo.getAll(), courseRepo.getAll()])
        if (!active) return
        const map: Record<string, Course> = {}
        for (const course of allCourses) map[course.id] = course
        setCoursesMap(map)
        setTasks(allTasks)

        if (allTasks.length > 0) {
          if (targetTaskId) {
            const matched = allTasks.find((task) => task.id === targetTaskId)
            if (matched) {
              setSelectedTask(matched)
              store.setState({ taskId: matched.id })
            } else {
              showToast({ type: 'warning', title: 'Tugas tidak ditemukan, pilih tugas lain' })
              setSelectedTask(allTasks[0])
              store.setState({ taskId: allTasks[0].id })
            }
          } else {
            setSelectedTask(allTasks[0])
            store.setState({ taskId: allTasks[0].id })
          }
        }
      } catch (error) {
        if (!active) return
        console.error('[StudyPlan] Gagal memuat data sesi fokus.', error)
        setLoadFailed(true)
      } finally {
        if (active) setLoading(false)
      }
    }

    void load()
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetTaskId, showToast, reloadKey])

  // Tutup sesi `running` yang basi dari sesi aplikasi sebelumnya.
  useEffect(() => {
    void focusRepo.markIncompleteOldSessions()
  }, [])

  // Timer berbasis timestamp + kompensasi saat tab kembali terlihat.
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') store.getState().tick()
    }
    const intervalId = window.setInterval(() => {
      const state = store.getState()
      state.tick()
      if (state.status === 'running' && state.remainingMs <= 0) {
        void store.getState().finishSession(true)
      }
    }, TICK_INTERVAL_MS)
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      window.clearInterval(intervalId)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      void releaseWakeLock()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Notifikasi ringkas saat sesi berakhir (selesai / lebih awal).
  useEffect(() => {
    if (status === 'completed') {
      // Overlay reward: +XP, progres level, dan streak harian.
      const nextUser = useAuthStore.getState().user
      const levelProgress = getLevelProgress(nextUser?.xp ?? 0)
      showReward({
        xp: XP_REWARDS.focusSession,
        level: levelProgress.level,
        levelPercent: levelProgress.progressPercent,
        streak: getEffectiveStreak(nextUser),
        title: 'Sesi fokus selesai',
      })
    } else if (status === 'incomplete') {
      showToast({ type: 'warning', title: COPY.focus.summaryIncomplete })
    }
  }, [status, showReward, showToast])

  // Suasana suara (Rainfall) — audio lokal, volume rendah saat sesi berjalan.
  useEffect(() => {
    const audio = new Audio('/sounds/alarm.ogg')
    audio.loop = true
    audio.volume = 0.3
    audioRef.current = audio
    return () => {
      audio.pause()
      audioRef.current = null
    }
  }, [])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    if (soundOn && status === 'running') {
      void audio.play().catch(() => {})
    } else {
      audio.pause()
    }
  }, [soundOn, status])

  const totalMs = focusMin * 60 * 1000

  const handlePrimaryAction = () => {
    const state = store.getState()
    if (state.status === 'running') {
      state.pause()
      return
    }
    if (state.status === 'paused') {
      state.resume()
      return
    }
    store.getState().start(selectedTask?.id ?? null, focusMin * 60, cycles)
  }

  const handleSkip = () => {
    void store.getState().finishSession(true)
  }

  const handleReset = () => {
    store.getState().reset()
  }

  const handleExitRequest = () => {
    const state = store.getState()
    if (state.status === 'running' || state.status === 'paused') {
      setShowExitDialog(true)
      return
    }
    navigate('/focus')
  }

  const handleExitConfirm = () => {
    setShowExitDialog(false)
    void store.getState().finishSession(false).then(() => navigate('/focus'))
  }

  const handleBackToFocus = () => {
    store.getState().reset()
    navigate('/focus')
  }

  const courseLabel = selectedTask?.courseId
    ? coursesMap[selectedTask.courseId]?.name ?? 'Tanpa mata kuliah'
    : 'Tanpa mata kuliah'
  const isSessionActive = status === 'running' || status === 'paused'
  const hasSummary = summary !== null

  return (
    <div className="flex flex-col bg-[var(--color-bg)] text-[var(--color-text)]">
      {/* Header: Kerja Mendalam + toggle suara */}
      <div className="sticky top-0 z-30 bg-surface/95 backdrop-blur-sm border-b border-gray-100 dark:border-gray-800 px-4 pt-4 pb-4 flex items-center gap-2">
        <Button variant="ghost" size="icon" onClick={handleExitRequest} aria-label={COPY.focus.exit}>
          <X size={24} />
        </Button>
        <div className="flex-1 min-w-0 text-center">
          <span className="inline-flex items-center gap-1.5 max-w-full">
            <span className="w-2 h-2 rounded-full bg-success flex-shrink-0" aria-hidden="true" />
            <span className="text-label font-semibold text-text truncate">
              {COPY.focus.deepWork}: {selectedTask?.title ?? 'Memuat tugas...'}
            </span>
          </span>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => store.getState().setSound(!soundOn)}
          aria-label={soundOn ? 'Matikan suasana suara' : 'Nyalakan suasana suara'}
        >
          {soundOn ? <Volume2 size={22} /> : <VolumeX size={22} />}
        </Button>
      </div>

      <div className="screen-scroll pb-[calc(env(safe-area-inset-bottom)+1rem)]">
        {loadFailed ? (
          <LoadError onRetry={() => setReloadKey((key) => key + 1)} />
        ) : !loading && tasks.length === 0 ? (
          <EmptyState
            icon={<Play className="w-10 h-10" />}
            title={COPY.task.emptyTitle}
            description={COPY.task.emptyDescription}
            action={{ label: COPY.task.addCta, onClick: () => navigate('/tasks/new') }}
          />
        ) : (
          <>
            <Card>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="px-2 py-1 bg-primary/10 text-primary-strong text-xs rounded-chip font-medium truncate">
                  {courseLabel}
                </span>
                <span className="text-sm text-gray-500 dark:text-gray-400 whitespace-nowrap">
                  {COPY.focus.sessionOf
                    .replace('{current}', String(sessionIndex))
                    .replace('{total}', String(cycles))}
                </span>
              </div>
              <h2 className="text-heading font-bold text-text">{selectedTask?.title ?? 'Memuat tugas...'}</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                Estimasi {selectedTask?.estimateMin ?? focusMin} menit
              </p>
            </Card>

            {/* Cincin pomodoro */}
            <div className="flex justify-center">
              <PomodoroRing
                remainingMs={status === 'running' || status === 'paused' ? remainingMs : totalMs}
                totalMs={totalMs}
                sessionIndex={sessionIndex}
                totalCycles={cycles}
              />
            </div>

            {/* Ringkasan sesi selesai */}
            {hasSummary && (
              <Card className="border-l-4 border-success">
                <h3 className="text-heading font-bold text-text">
                  {summary.completed ? COPY.focus.summaryTitle : COPY.focus.summaryIncomplete}
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  {COPY.focus.summaryDuration}: {formatDuration(summary.durationSec)}
                </p>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">{COPY.focus.summaryNote}</p>
                <Button className="w-full mt-3" onClick={handleBackToFocus}>
                  {COPY.focus.summaryBack}
                </Button>
              </Card>
            )}

            {/* Kontrol: reset, jeda/lanjut, lewati */}
            {!hasSummary && (
              <div className="flex items-center justify-center gap-4">
                <Button variant="ghost" size="icon" onClick={handleReset} aria-label={COPY.focus.reset}>
                  <RotateCcw size={28} />
                </Button>
                <Button
                  variant="primary"
                  size="lg"
                  className="w-20 h-20 rounded-full"
                  onClick={handlePrimaryAction}
                  aria-label={status === 'running' ? COPY.focus.pause : COPY.focus.resume}
                >
                  {status === 'running' ? <Pause size={28} /> : <Play size={28} />}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleSkip}
                  aria-label={COPY.focus.skip}
                  disabled={!isSessionActive}
                >
                  <SkipForward size={28} />
                </Button>
              </div>
            )}

            {/* Kartu suasana suara */}
            <Card className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span
                  className={`p-3 rounded-xl transition-colors ${
                    soundOn ? 'bg-primary/10 text-primary-strong' : 'bg-gray-100 dark:bg-gray-800 text-gray-500'
                  }`}
                >
                  {soundOn ? <Volume2 size={24} /> : <VolumeX size={24} />}
                </span>
                <div>
                  <p className="font-medium text-text">{COPY.focus.soundOn}</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{COPY.focus.soundLabel}</p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => store.getState().setSound(!soundOn)}
              >
                {soundOn ? COPY.focus.pause : COPY.focus.resume}
              </Button>
            </Card>

            <AppBlockerCard />

            <Button variant="outline" className="w-full" onClick={handleExitRequest}>
              {COPY.focus.exit}
            </Button>
          </>
        )}
      </div>

      <ExitFocusDialog
        isOpen={showExitDialog}
        onContinue={() => setShowExitDialog(false)}
        onExit={handleExitConfirm}
      />
    </div>
  )
}