import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Bell, Vibrate } from 'lucide-react'
import AlarmActionPanel from './AlarmActionPanel'
import SessionSpecCard from './SessionSpecCard'
import { courseRepo, taskRepo } from '../../data/repositories'
import { useAlarmStore, useAuthStore, useSettingsStore, useUIStore } from '../../state'
import { COPY } from '../../constants/copy'
import { cancelVibration, vibrateAlarm } from '../../lib/notifications'
import { hasClassAt } from '../../lib/scheduleConflict'
import type { Course, Task } from '../../types'

/** Interval pengulangan getaran selama layar alarm terbuka (ms). */
const VIBRATE_REPEAT_MS = 2_000

/**
 * Layar alarm akademik (F-05). Audio lokal `/sounds/alarm.ogg` diputar
 * setelah interaksi pengguna sesuai kebijakan autoplay browser, disertai
 * getaran `navigator.vibrate` bila perangkat mendukung.
 */
export function AlarmScreen() {
  const navigate = useNavigate()
  const { taskId } = useParams<{ taskId?: string }>()
  const { user } = useAuthStore()
  const { settings } = useSettingsStore()
  const showToast = useUIStore((state) => state.showToast)
  const dismissCurrent = useAlarmStore((state) => state.dismissCurrent)
  const dueTask = useAlarmStore((state) => state.dueTask)

  const [task, setTask] = useState<Task | null>(null)
  const [course, setCourse] = useState<Course | null>(null)
  const [courses, setCourses] = useState<Course[]>([])
  const [busy, setBusy] = useState(false)
  const [now, setNow] = useState(() => new Date())
  const audioRef = useRef<HTMLAudioElement | null>(null)

  // Mode "getar saja" (PRD §6.1): dipakai bila setelan mengaktifkannya atau
  // waktu alarm bertepatan dengan jam kuliah. Web tidak bisa bypass DND.
  const [mountedAt] = useState(() => new Date())
  const vibrationOnly = useMemo(() => {
    if (dueTask?.vibrationOnly !== undefined) return dueTask.vibrationOnly
    const reference = dueTask?.scheduledStart ? new Date(dueTask.scheduledStart) : mountedAt
    return (settings?.notifications.vibrationOnly ?? false) || hasClassAt(courses, reference)
  }, [dueTask, settings?.notifications.vibrationOnly, courses, mountedAt])

  // Jam besar yang berdetak setiap detik.
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(id)
  }, [])

  // Jadwal kuliah dipakai untuk mendeteksi mode "getar saja" bila alarm dibuka
  // langsung (mis. dari notifikasi) tanpa konteks penjadwal.
  useEffect(() => {
    let cancelled = false
    void courseRepo.getAll().then((all) => {
      if (!cancelled) setCourses(all)
    })
    return () => {
      cancelled = true
    }
  }, [])

  // Audio alarm lokal + getaran berulang selama layar aktif.
  useEffect(() => {
    // Mode getar saja: tidak ada suara alarm saat bertepatan dengan kuliah/DND.
    let audio: HTMLAudioElement | null = null
    if (!vibrationOnly) {
      audio = new Audio('/sounds/alarm.ogg')
      audio.loop = true
      audio.volume = 0.8
      audioRef.current = audio
      // Browsers menolak autoplay sebelum ada interaksi; kegagalan diabaikan diam-diam.
      void audio.play().catch(() => {})
    }

    vibrateAlarm()
    const vibrateTimer = window.setInterval(vibrateAlarm, VIBRATE_REPEAT_MS)

    return () => {
      window.clearInterval(vibrateTimer)
      cancelVibration()
      audio?.pause()
      audioRef.current = null
    }
  }, [vibrationOnly])

  useEffect(() => {
    let cancelled = false
    if (!taskId) return
    void (async () => {
      const found = await taskRepo.getById(taskId)
      if (cancelled) return
      if (!found) {
        showToast({ type: 'warning', title: 'Tugas tidak ditemukan' })
        navigate('/')
        return
      }
      setTask(found)
      if (found.courseId) {
        const foundCourse = await courseRepo.getById(found.courseId)
        if (!cancelled) setCourse(foundCourse ?? null)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [taskId, navigate, showToast])

  const stopAlarm = () => {
    audioRef.current?.pause()
    cancelVibration()
  }

  /** Tandai alarm aktif selesai/abaikan agar banner tidak muncul kembali. */
  const clearDueBanner = () => {
    // dismissCurrent() sekaligus menutup banner dan mencatat abaikan,
    // sehingga tugas yang sama tidak memicu alarm lagi setiap 20 detik.
    dismissCurrent()
  }

  const handleStartFocus = async () => {
    stopAlarm()
    clearDueBanner()
    if (taskId) {
      await taskRepo.update(taskId, { status: 'in_progress' })
    }
    navigate('/focus/session', { state: { taskId } })
  }

  const handleSnooze = async () => {
    stopAlarm()
    clearDueBanner()
    if (taskId) {
      const newTime = new Date(Date.now() + 15 * 60 * 1000).toISOString()
      await taskRepo.update(taskId, { scheduledStart: newTime })
      showToast({ type: 'info', title: COPY.focus.snoozed })
    }
    navigate('/')
  }

  const handleMarkDone = async () => {
    if (!taskId) return
    setBusy(true)
    try {
      stopAlarm()
      clearDueBanner()
      await taskRepo.update(taskId, { status: 'completed' })
      showToast({ type: 'success', title: 'Tugas ditandai selesai' })
      navigate('/')
    } finally {
      setBusy(false)
    }
  }

  const handleDismiss = () => {
    stopAlarm()
    clearDueBanner()
    navigate('/')
  }

  const courseLabel = course
    ? `${course.code !== '-' ? course.code : course.name} • ${course.name}`
    : COPY.alarm.noCourse
  const streak = user?.streak ?? 0
  const targetBlocks = settings?.cycles ?? 4

  return (
    <div className="min-h-screen bg-[var(--color-bg)] text-[var(--color-text)] flex flex-col">
      <div className="p-4 flex items-center justify-between safe-top">
        <span className="flex items-center gap-2">
          <span className="px-3 py-1 bg-primary/10 text-primary-strong text-xs rounded-chip font-medium flex items-center gap-1">
            <Bell className="w-3 h-3" aria-hidden="true" />
            {COPY.alarm.pill}
          </span>
          {vibrationOnly && (
            <span className="px-3 py-1 bg-warning/10 text-warning-strong text-xs rounded-chip font-medium flex items-center gap-1">
              <Vibrate className="w-3 h-3" aria-hidden="true" />
              Getar saja
            </span>
          )}
        </span>
        <span className="text-sm text-gray-500 dark:text-gray-400 tabular-nums" data-testid="alarm-clock">
          {now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false })}
        </span>
      </div>

      <div className="screen-scroll">
        <div className="flex min-h-full flex-col items-center justify-center">
          {/* Ilustrasi gelombang konsentris + lonceng "Siap" */}
          <div className="relative mb-6">
            <div className="w-40 h-40 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
              <Bell className="w-20 h-20 text-primary animate-pulse-ring" aria-hidden="true" />
            </div>
            <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-chip bg-surface border border-gray-100 dark:border-gray-800 text-xs font-semibold text-primary-strong shadow-soft">
              {COPY.alarm.ready}
            </span>
          </div>

          <div className="text-center mb-6">
            <p className="text-6xl font-bold text-text tabular-nums">
              {now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false })}
            </p>
          </div>

          <svg viewBox="0 0 320 120" className="w-full max-w-md h-auto text-primary/20 mb-6" aria-hidden="true">
            <defs>
              <linearGradient id="waveGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="currentColor" stopOpacity="0.3" />
                <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              d="M0,60 C40,40 80,80 120,60 C160,40 200,80 240,60 C280,40 320,80 320,60 L320,120 L0,120 Z"
              fill="url(#waveGradient)"
              className="animate-pulse-ring"
            />
            <path
              d="M0,80 C40,60 80,100 120,80 C160,60 200,100 240,80 C280,60 320,100 320,100 L320,120 L0,120 Z"
              fill="url(#waveGradient)"
              className="animate-pulse-ring"
              style={{ animationDelay: '1s' }}
            />
          </svg>

          <SessionSpecCard
            task={task}
            courseLabel={courseLabel}
            streak={streak}
            targetBlocks={targetBlocks}
          />

          <div className="mt-6 w-full">
            <AlarmActionPanel
              onStartFocus={() => void handleStartFocus()}
              onSnooze={() => void handleSnooze()}
              onMarkDone={() => void handleMarkDone()}
              onDismiss={handleDismiss}
              disabled={busy}
            />
          </div>
        </div>
      </div>
    </div>
  )
}