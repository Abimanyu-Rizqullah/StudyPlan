/**
 * Screen Wake Lock API — menjaga layar tetap menyala selama sesi fokus berjalan.
 * Semua kegagalan (API tidak didukung, izin ditolak, tab hidden) diabaikan
 * secara diam-diam agar sesi fokus tetap berjalan normal.
 */

interface WakeLockSentinelLike {
  released: boolean
  release: () => Promise<void>
}

interface WakeLockLike {
  request: (type: 'screen') => Promise<WakeLockSentinelLike>
}

type NavigatorWithWakeLock = Navigator & { wakeLock?: WakeLockLike }

let sentinel: WakeLockSentinelLike | null = null

/** Minta wake lock; no-op bila API tidak tersedia. */
export async function requestWakeLock(): Promise<void> {
  try {
    const wakeLock = (navigator as NavigatorWithWakeLock).wakeLock
    if (!wakeLock) return
    if (sentinel && !sentinel.released) return
    sentinel = await wakeLock.request('screen')
  } catch {
    // Fallback aman: layar boleh mati sesuai setelan perangkat.
  }
}

/** Lepas wake lock bila sedang aktif. */
export async function releaseWakeLock(): Promise<void> {
  try {
    if (sentinel && !sentinel.released) {
      await sentinel.release()
    }
  } catch {
    // diabaikan
  } finally {
    sentinel = null
  }
}