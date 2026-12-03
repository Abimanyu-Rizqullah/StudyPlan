import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FAB } from '../../components/layout'
import { Button, LoadError, Skeleton, SkeletonRow } from '../../components/ui'
import { useAuthStore, useAlarmStore, useReminderStore } from '../../state'
import { courseRepo, taskRepo } from '../../data/repositories'
import { buildInAppNotifications } from '../../lib/reminders'
import { getNotificationPermission, requestNotificationPermission, setAppBadge } from '../../lib/notifications'
import type { Task } from '../../types'
import { ROUTES } from '../../constants/routes'
import { GreetingHeader, type LocalNotification } from './GreetingHeader'
import { GamificationWidget } from './GamificationWidget'
import { TodayScheduleHeroCard } from './TodayScheduleHeroCard'
import { UpcomingTasks } from './UpcomingTasks'
import { BellOff } from 'lucide-react'

/**
 * Notifikasi in-app diturunkan dari daftar tugas: tenggat lewat, pengingat
 * bertingkat (H-3/H-1/H-0) yang waktunya tiba, dan penanda konflik data.
 * Berjalan sepenuhnya offline dan tanpa izin notifikasi sistem (fallback F-12).
 */
function toLocalNotifications(tasks: Task[]): LocalNotification[] {
  return buildInAppNotifications(tasks).map((item) => ({
    id: item.id,
    title: item.title,
    body: item.body,
    url: item.url,
  }))
}

export function HomeScreen() {
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const seen = useReminderStore((state) => state.seen)
  const markSeen = useReminderStore((state) => state.markSeen)
  const setPermission = useAlarmStore((state) => state.setPermission)

  const [tasks, setTasks] = useState<Task[]>([])
  const [courseNames, setCourseNames] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [permissionHint, setPermissionHint] = useState<boolean>(() => {
    const permission = getNotificationPermission()
    return permission === 'denied' || permission === 'default'
  })

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      setLoading(true)
      setLoadFailed(false)
      try {
        const [allTasks, courses] = await Promise.all([taskRepo.getAll(), courseRepo.getAll()])
        if (cancelled) return
        setTasks(allTasks)
        setCourseNames(Object.fromEntries(courses.map((c) => [c.id, c.name])))
      } catch (error) {
        if (cancelled) return
        console.error('[StudyPlan] Gagal memuat data beranda.', error)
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

  const notifications = useMemo(() => toLocalNotifications(tasks), [tasks])
  const unreadCount = useMemo(
    () => notifications.filter((item) => !seen.includes(item.id)).length,
    [notifications, seen],
  )

  // Banner edukasi ringan: izin notifikasi belum diberikan/ditolak. Tidak
  // memaksa — pengguna tetap bisa memakai daftar tugas & kalender.
  const showPermissionHint =
    permissionHint && getNotificationPermission() !== 'granted' && unreadCount > 0

  return (
    <div className="flex flex-col min-h-full">
      <GreetingHeader
        notifications={notifications}
        unreadCount={unreadCount}
        onNotificationsOpen={() => {
          const ids = notifications.map((item) => item.id)
          markSeen(ids)
          // Badge ikon aplikasi dibersihkan saat semua notifikasi dibuka.
          const remaining = notifications.length - ids.length
          void setAppBadge(remaining)
        }}
      />

      <div className="screen-scroll">
        {showPermissionHint && (
          <div
            className="flex items-start gap-3 rounded-card border border-warning/30 bg-warning/10 p-3"
            role="status"
          >
            <BellOff className="mt-0.5 h-5 w-5 flex-shrink-0 text-warning-strong" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-label font-semibold text-text">Aktifkan notifikasi pengingat</p>
              <p className="mt-0.5 text-sm text-gray-600 dark:text-gray-300">
                Izin notifikasi belum aktif, jadi pengingat tenggat hanya tampil di dalam aplikasi.
                Aktifkan izin di pengaturan perangkat untuk menerima pengingat H-3, H-1, dan 3 jam.
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    void requestNotificationPermission().then(setPermission)
                  }}
                >
                  Aktifkan notifikasi
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => navigate(ROUTES.profileNotifications)}
                >
                  Setelan notifikasi
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setPermissionHint(false)}>
                  Nanti saja
                </Button>
              </div>
            </div>
          </div>
        )}

        {loading ? (
          <div className="space-y-3" aria-hidden="true">
            <Skeleton className="h-24 w-full rounded-card" />
            <SkeletonRow />
            <SkeletonRow />
            <SkeletonRow />
          </div>
        ) : loadFailed ? (
          <LoadError onRetry={() => setReloadKey((key) => key + 1)} />
        ) : (
          <>
            <GamificationWidget />
            <TodayScheduleHeroCard />
            <UpcomingTasks tasks={tasks} courseNames={courseNames} />
          </>
        )}
      </div>

      <FAB onClick={() => navigate(ROUTES.taskNew)} aria-label="Tambah tugas" />
    </div>
  )
}