import { useEffect, useRef } from 'react'
import { taskRepo } from '../../data/repositories'
import { buildInAppNotifications, computeDueReminders, type DueReminder } from '../../lib/reminders'
import { getNotificationPermission, setAppBadge, showReminderNotification } from '../../lib/notifications'
import { useReminderStore, useSettingsStore } from '../../state'

/** Interval pengecekan pengingat tenggat (ms) saat aplikasi terbuka. */
const CHECK_INTERVAL_MS = 60_000

/**
 * Scheduler pengingat bertingkat (F-12 adaptasi web).
 *
 * Web tidak memiliki cron/background push andal (FCM = Fase 10), sehingga
 * pengingat diperiksa saat aplikasi dibuka serta setiap menit selama tab
 * terlihat. Anti-duplikat memakai `Task.notifiedLevels` yang tersimpan di
 * IndexedDB, jadi tiap level hanya dikirim sekali per tugas.
 *
 * Bila izin notifikasi ditolak, scheduler tetap aman: tidak ada notifikasi
 * sistem, dan lonceng + badge di beranda (turunkan dari data tugas) menjadi
 * fallback in-app.
 */
export function ReminderScheduler() {
  const settings = useSettingsStore((state) => state.settings)
  const settingsLoading = useSettingsStore((state) => state.isLoading)
  /** Kunci agar dua pengecekan bersamaan tidak mengirim notifikasi ganda. */
  const running = useRef(false)

  useEffect(() => {
    if (settingsLoading) return
    let cancelled = false

    const check = async () => {
      if (running.current || document.visibilityState !== 'visible') return
      running.current = true
      try {
        const tasks = await taskRepo.getAll()
        if (cancelled) return

        const due = computeDueReminders(tasks, settings)
        const granted = getNotificationPermission() === 'granted'
        if (due.length > 0) {
          await Promise.all(due.map((reminder) => deliver(reminder, granted)))
        }

        // Badge ikon aplikasi (F-12): jumlah pengingat in-app yang belum dibaca.
        const seen = useReminderStore.getState().seen
        const unread = buildInAppNotifications(tasks).filter((item) => !seen.includes(item.id)).length
        await setAppBadge(unread)
      } catch {
        // Data lokal tidak terbaca — aplikasi tetap jalan tanpa pengingat.
      } finally {
        running.current = false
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
  }, [settings, settingsLoading])

  return null
}

/** Tandai level terkirim lebih dulu, lalu kirim notifikasi sistem (jika diizinkan). */
async function deliver(reminder: DueReminder, granted: boolean): Promise<void> {
  // Tanpa izin notifikasi, feed in-app (lonceng) tetap menjadi fallback — jadi
  // level tidak ditandai "terkirim" supaya pengingat tetap terlihat di beranda.
  if (!granted) return

  const { task, level } = reminder
  const alreadySent = new Set(task.notifiedLevels ?? [])
  if (alreadySent.has(level)) return

  // Guard pembacaan-tertulis: baca ulang dari DB agar dua tab tidak mengirim
  // notifikasi yang sama untuk level yang sama.
  const fresh = await taskRepo.getById(task.id)
  if (fresh?.notifiedLevels?.includes(level)) return

  try {
    await taskRepo.update(task.id, {
      notifiedLevels: [...new Set([...(fresh?.notifiedLevels ?? task.notifiedLevels ?? []), level])],
    })
  } catch {
    return
  }

  await showReminderNotification(
    reminder.title,
    reminder.body,
    `/tasks/${task.id}`,
    `studyplan-reminder-${level}-${task.id}`,
  )
}

export default ReminderScheduler