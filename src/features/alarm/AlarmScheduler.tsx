import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, BellRing, X } from 'lucide-react'
import { Button } from '../../components/ui'
import { COPY } from '../../constants/copy'
import { courseRepo, focusRepo, taskRepo } from '../../data/repositories'
import {
  getNotificationPermission,
  requestNotificationPermission,
  showAlarmNotification,
  vibrateAlarm,
} from '../../lib/notifications'
import { findClassAt } from '../../lib/scheduleConflict'
import { useAlarmStore, useSettingsStore, useUIStore } from '../../state'
import type { Task } from '../../types'

/** Interval pengecekan tugas jatuh tempo (ms) saat aplikasi terbuka. */
const CHECK_INTERVAL_MS = 20_000

function findDueTask(tasks: Task[], now: number): Task | null {
  let earliest: Task | null = null
  for (const task of tasks) {
    if (!task.reminderEnabled || task.status === 'completed') continue
    if (!task.scheduledStart) continue
    const dueTime = new Date(task.scheduledStart).getTime()
    if (Number.isNaN(dueTime) || dueTime > now) continue
    if (!earliest || dueTime < new Date(earliest.scheduledStart!).getTime()) earliest = task
  }
  return earliest
}

/**
 * Penjadwal alarm in-app (Fase 5, adaptasi web):
 * - menutup sesi fokus `running` yang basi menjadi `incomplete` saat app dibuka,
 * - memantau tugas ber-`reminderEnabled` yang waktunya tiba,
 * - menampilkan notifikasi (service worker) bila izin diberikan,
 * - menampilkan banner alarm in-app + panduan aktivasi notifikasi sebagai fallback.
 */
export function AlarmScheduler() {
  const navigate = useNavigate()
  const settings = useSettingsStore((state) => state.settings)
  const showToast = useUIStore((state) => state.showToast)
  const dueTask = useAlarmStore((state) => state.dueTask)
  const permission = useAlarmStore((state) => state.permission)
  const guideDismissed = useAlarmStore((state) => state.guideDismissed)
  const setDueTask = useAlarmStore((state) => state.setDueTask)
  const setPermission = useAlarmStore((state) => state.setPermission)
  const dismissCurrent = useAlarmStore((state) => state.dismissCurrent)
  const dismissGuide = useAlarmStore((state) => state.dismissGuide)
  const isDismissed = useAlarmStore((state) => state.isDismissed)
  const vibrationOnlySetting = settings?.notifications.vibrationOnly ?? false

  /** Kunci alarm terakhir yang sudah divibrasi/dinotifikasi agar tidak berulang. */
  const lastAlertedKey = useRef<string | null>(null)

  // Deteksi force-close: tutup sesi fokus running yang basi saat app dibuka ulang.
  // Sesi terputus dicatat sebagai `incomplete` — tanpa XP dan tanpa streak.
  useEffect(() => {
    void focusRepo.markIncompleteOldSessions().then((marked) => {
      if (marked > 0) {
        showToast({
          type: 'info',
          title: 'Sesi fokus terputus',
          message: 'Sesi sebelumnya dicatat belum selesai (tanpa XP) karena aplikasi tertutup.',
        })
      }
    })
  }, [showToast])

  // Sinkronkan status izin notifikasi (dan minta sekali bila belum diputuskan).
  useEffect(() => {
    setPermission(getNotificationPermission())
    if (getNotificationPermission() === 'default') {
      void requestNotificationPermission().then(setPermission)
    }
  }, [setPermission])

  // Klik notifikasi (service worker) → arahkan halaman sesuai URL (SPA).
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return
    const onMessage = (event: MessageEvent) => {
      const data = event.data as { type?: string; url?: string } | null
      if (data?.type === 'NAVIGATE' && typeof data.url === 'string') {
        navigate(data.url)
      }
    }
    navigator.serviceWorker.addEventListener('message', onMessage)
    return () => navigator.serviceWorker.removeEventListener('message', onMessage)
  }, [navigate])

  // Pemantauan tugas jatuh tempo.
  useEffect(() => {
    let cancelled = false

    const check = async () => {
      const [tasks, courses] = await Promise.all([taskRepo.getAll(), courseRepo.getAll()])
      if (cancelled) return
      const due = findDueTask(tasks, Date.now())
      if (!due || !due.scheduledStart) return
      if (isDismissed(due.id, due.scheduledStart)) return

      // Alarm yang jatuh pada jam kuliah (atau setelan "getar saja") hanya
      // bergetar — web tidak bisa melewati DND perangkat (PRD §6.1).
      const dueTime = new Date(due.scheduledStart)
      const clashing = findClassAt(courses, dueTime)
      const vibrationOnly = vibrationOnlySetting || clashing !== null

      const key = `${due.id}@${due.scheduledStart}`
      const isNewAlert = lastAlertedKey.current !== key

      setDueTask({
        id: due.id,
        title: due.title,
        scheduledStart: due.scheduledStart,
        vibrationOnly,
        courseLabel: clashing ? `${clashing.name} • ${clashing.startTime}–${clashing.endTime}` : undefined,
      })

      if (isNewAlert) {
        lastAlertedKey.current = key
        if (vibrationOnly) {
          // Getar saja: tidak ada suara/notifikasi alarm saat jam kuliah.
          vibrateAlarm()
          return
        }
        vibrateAlarm()
        if (getNotificationPermission() === 'granted') {
          await showAlarmNotification(
            COPY.alarm.notifTitle.replace('{title}', due.title),
            COPY.alarm.notifBody,
          )
        }
      }
    }

    void check()
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') void check()
    }, CHECK_INTERVAL_MS)
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') void check()
    }
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      cancelled = true
      window.clearInterval(intervalId)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [isDismissed, setDueTask, vibrationOnlySetting])

  const handleEnableNotifications = async () => {
    const result = await requestNotificationPermission()
    setPermission(result)
    if (result === 'granted') {
      showToast({ type: 'success', title: 'Notifikasi alarm aktif' })
    } else if (result === 'denied') {
      showToast({
        type: 'warning',
        title: 'Notifikasi masih diblokir',
        message: 'Alarm tetap tampil di dalam aplikasi.',
      })
    }
  }

  return (
    <>
      {/* Banner alarm in-app (fallback & foreground) */}
      {dueTask && (
        <div
          className="fixed top-0 left-1/2 -translate-x-1/2 z-50 w-full max-w-[480px] p-3 pointer-events-none"
          role="alert"
        >
          <div className="pointer-events-auto rounded-card bg-surface shadow-card border border-primary/30 p-3 flex items-start gap-3 animate-slide-up">
            <span className="flex-shrink-0 mt-0.5 text-primary">
              <BellRing className="w-5 h-5 animate-pulse-ring" aria-hidden="true" />
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-label font-semibold text-text truncate">
                {COPY.alarm.bannerTitle.replace('{title}', dueTask.title)}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                {dueTask.vibrationOnly
                  ? `Mode getar saja${
                      dueTask.courseLabel ? ` — bertepatan dengan ${dueTask.courseLabel}` : ''
                    }.`
                  : permission === 'denied'
                    ? COPY.alarm.bannerBlockedHint
                    : COPY.alarm.bannerHint}
              </p>
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              <Button size="sm" onClick={() => navigate(`/alarm/${dueTask.id}`)}>
                {COPY.alarm.bannerOpen}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={dismissCurrent}
                aria-label={COPY.alarm.bannerClose}
              >
                <X size={16} />
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Panduan aktivasi notifikasi bila izin ditolak (fallback edukasi) */}
      {permission === 'denied' && !dueTask && !guideDismissed && (
        <div className="fixed top-0 left-1/2 -translate-x-1/2 z-40 w-full max-w-[480px] p-3 pointer-events-none">
          <div className="pointer-events-auto rounded-card bg-surface shadow-card border border-gray-200 dark:border-gray-700 p-3 flex items-start gap-3">
            <span className="flex-shrink-0 mt-0.5 text-warning-strong">
              <Bell className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-label font-semibold text-text">{COPY.alarm.notifyGuideTitle}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{COPY.alarm.notifyGuideBody}</p>
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              <Button size="sm" variant="secondary" onClick={() => void handleEnableNotifications()}>
                {COPY.alarm.notifyGuideAction}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={dismissGuide}
                aria-label={COPY.alarm.notifyGuideDismiss}
              >
                <X size={16} />
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default AlarmScheduler