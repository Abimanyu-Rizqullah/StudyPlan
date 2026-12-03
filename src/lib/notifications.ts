/**
 * Notifikasi & getaran alarm akademik (adaptasi web/PWA).
 * - Izin notifikasi diminta secara eksplisit; bila ditolak, layar `/alarm`
 *   in-app tetap menjadi fallback (lihat AlarmScheduler).
 * - Notifikasi ditampilkan lewat service worker agar tetap jalan walau tab
 *   tidak fokus; klik notifikasi membuka `/alarm`.
 * - `navigator.vibrate` hanya tersedia di sebagian browser Android; mode DND
 *   tidak dapat di-bypass dari web, sehingga getaran bersifat best-effort.
 */

export type NotificationPermissionState = 'granted' | 'denied' | 'default' | 'unsupported'

/** Badging API (F-12) — opsional, tapi sebagian sudah tersedia. */
declare global {
  interface ServiceWorkerRegistration {
    setAppBadge?: (quantity?: number) => Promise<void>
    clearAppBadge?: () => Promise<void>
  }
}

/**
 * URL absolut ikon relatif terhadap base aplikasi, agar notifikasi fallback
 * (Notification API tanpa service worker) tetap menampilkan ikon yang benar
 * walau aplikasi dilayani dari sub-path (mis. /StudyPlan/ di GitHub Pages).
 */
const iconUrl = (relativePath: string): string =>
  new URL(relativePath, window.location.origin + import.meta.env.BASE_URL).href

export function getNotificationPermission(): NotificationPermissionState {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported'
  return Notification.permission as NotificationPermissionState
}

export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  if (getNotificationPermission() === 'unsupported') return 'unsupported'
  try {
    const result = await Notification.requestPermission()
    return result as NotificationPermissionState
  } catch {
    return getNotificationPermission()
  }
}

/** Kirim perintah ke service worker untuk menampilkan notifikasi alarm. */
export async function showAlarmNotification(title: string, body: string): Promise<void> {
  if (getNotificationPermission() !== 'granted') return

  try {
    const registration = await navigator.serviceWorker?.ready
    if (registration?.active) {
      registration.active.postMessage({ type: 'SHOW_ALARM_NOTIFICATION', title, body })
      return
    }
  } catch {
    // lanjut ke fallback Notification API
  }

  try {
    new Notification(title, {
      body,
      icon: iconUrl('icons/icon-192.png'),
      badge: iconUrl('icons/icon-72.png'),
      tag: 'studyplan-alarm',
    })
  } catch {
    // beberapa browser mewajibkan service worker — diabaikan
  }
}

/**
 * Notifikasi pengingat tenggat bertingkat (H-3/H-1/H-0) via service worker.
 * `tag` memakai taskId+level agar sistem mengganti notifikasi lama alih-alih
 * menumpuk duplikat; klik membuka detail tugas (`data.url`).
 */
export async function showReminderNotification(
  title: string,
  body: string,
  url: string,
  tag: string,
): Promise<void> {
  if (getNotificationPermission() !== 'granted') return

  try {
    const registration = await navigator.serviceWorker?.ready
    if (registration?.active) {
      registration.active.postMessage({
        type: 'SHOW_REMINDER_NOTIFICATION',
        title,
        body,
        url,
        tag,
      })
      return
    }
  } catch {
    // lanjut ke fallback Notification API
  }

  try {
    new Notification(title, {
      body,
      icon: iconUrl('icons/icon-192.png'),
      badge: iconUrl('icons/icon-72.png'),
      tag,
    })
  } catch {
    // beberapa browser mewajibkan service worker — diabaikan
  }
}

/** Pola getaran alarm (ms): panjang-pendek-panjang. Best-effort. */
export function vibrateAlarm(): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate([400, 200, 400])
    } catch {
      // diabaikan
    }
  }
}

/** Hentikan getaran yang sedang berjalan (saat alarm dihentikan). */
export function cancelVibration(): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(0)
    } catch {
      // diabaikan
    }
  }
}

/**
 * Badge ikon aplikasi (F-12): jumlah pengingat yang belum dibaca.
 * Memakai Badging API bila tersedia, dengan fallback lewat service worker
 * (`registration.setAppBadge`) agar badge juga terlihat di launcher Android.
 */
export async function setAppBadge(count: number): Promise<void> {
  if (typeof window === 'undefined') return
  const safeCount = Math.max(0, Math.floor(count))

  try {
    if (typeof navigator.setAppBadge === 'function') {
      await navigator.setAppBadge(safeCount)
      return
    }
  } catch {
    // lanjut ke fallback service worker
  }

  try {
    const registration = await navigator.serviceWorker?.ready
    if (registration && typeof registration.setAppBadge === 'function') {
      await registration.setAppBadge(safeCount)
    }
  } catch {
    // Badging API tidak didukung — badge in-app (lonceng) tetap jalan.
  }
}

/** Bersihkan badge ikon aplikasi (semua notifikasi sudah dibaca). */
export async function clearAppBadge(): Promise<void> {
  try {
    if (typeof navigator.clearAppBadge === 'function') {
      await navigator.clearAppBadge()
      return
    }
  } catch {
    // lanjut ke fallback service worker
  }

  try {
    const registration = await navigator.serviceWorker?.ready
    if (registration && typeof registration.clearAppBadge === 'function') {
      await registration.clearAppBadge()
    }
  } catch {
    // diabaikan
  }
}