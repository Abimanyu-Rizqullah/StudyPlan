import { create } from 'zustand'
import type { NotificationPermissionState } from '../lib/notifications'
import { getNotificationPermission } from '../lib/notifications'

const DISMISSED_KEY = 'studyplan:dismissed-alarms'

export interface DueAlarmTask {
  id: string
  title: string
  /** scheduledStart ISO saat alarm terpicu — dipakai membedakan jadwal baru. */
  scheduledStart: string
  /**
   * Mode "getar saja" (PRD §6.1): aktif bila pengguna memilihnya di setelan
   * atau alarm bertepatan dengan jam kuliah. Layar alarm tidak memutar suara.
   */
  vibrationOnly?: boolean
  /** Nama kelas yang bentrok (untuk penjelasan pada layar alarm). */
  courseLabel?: string
}

interface AlarmState {
  /** Tugas yang waktunya telah tiba dan sedang ditampilkan sebagai alarm. */
  dueTask: DueAlarmTask | null
  permission: NotificationPermissionState
  /** taskId → scheduledStart yang diabaikan pengguna (bertahan antar reload). */
  dismissed: Record<string, string>
  /** Panduan aktivasi notifikasi sudah ditutup pengguna (sesi ini). */
  guideDismissed: boolean
  setDueTask: (task: DueAlarmTask | null) => void
  setPermission: (permission: NotificationPermissionState) => void
  /** Tandai abaikan alarm aktif agar tidak langsung muncul lagi. */
  dismissCurrent: () => void
  /** Tutup panduan aktivasi notifikasi tanpa mengubah status izin asli. */
  dismissGuide: () => void
  /** True bila kombinasi tugas+jadwal ini sudah diabaikan pengguna. */
  isDismissed: (taskId: string, scheduledStart: string) => boolean
}

function loadDismissed(): Record<string, string> {
  try {
    const raw = localStorage.getItem(DISMISSED_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as Record<string, string>
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function saveDismissed(map: Record<string, string>): void {
  try {
    localStorage.setItem(DISMISSED_KEY, JSON.stringify(map))
  } catch {
    // storage penuh / mode privat — alarm fallback tetap jalan
  }
}

export const useAlarmStore = create<AlarmState>((set, get) => ({
  dueTask: null,
  permission: getNotificationPermission(),
  dismissed: typeof window === 'undefined' ? {} : loadDismissed(),
  guideDismissed: false,

  setDueTask: (dueTask) => set({ dueTask }),

  setPermission: (permission) => set({ permission }),

  dismissCurrent: () => {
    const { dueTask, dismissed } = get()
    if (!dueTask) return
    const next = { ...dismissed, [dueTask.id]: dueTask.scheduledStart }
    saveDismissed(next)
    set({ dismissed: next, dueTask: null })
  },

  dismissGuide: () => set({ guideDismissed: true }),

  isDismissed: (taskId, scheduledStart) => {
    const dismissedAt = get().dismissed[taskId]
    return dismissedAt !== undefined && dismissedAt === scheduledStart
  },
}))

export default useAlarmStore