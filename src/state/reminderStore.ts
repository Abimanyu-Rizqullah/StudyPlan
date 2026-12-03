import { create } from 'zustand'

const SEEN_KEY = 'studyplan:seen-notifications'
const MAX_SEEN = 200

interface ReminderState {
  /** Id notifikasi in-app yang sudah dilihat pengguna (bertahan antar reload). */
  seen: string[]
  /** Tandai sejumlah notifikasi sebagai sudah dilihat. */
  markSeen: (ids: string[]) => void
  /** Hapus riwayat "sudah dilihat" (mis. setelah data di-reset). */
  clearSeen: () => void
}

function loadSeen(): string[] {
  try {
    const raw = localStorage.getItem(SEEN_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item): item is string => typeof item === 'string').slice(-MAX_SEEN)
  } catch {
    return []
  }
}

function saveSeen(seen: string[]): void {
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify(seen.slice(-MAX_SEEN)))
  } catch {
    // storage penuh / mode privat — badge cukup tidak persisten
  }
}

/**
 * Status "belum dilihat" untuk lonceng beranda. Notifikasi sendiri diturunkan
 * dari data tugas (lihat `lib/reminders`), store ini hanya menyimpan id mana
 * yang sudah dibuka agar badge count akurat tanpa perlu push server.
 */
export const useReminderStore = create<ReminderState>((set, get) => ({
  seen: typeof window === 'undefined' ? [] : loadSeen(),

  markSeen: (ids) => {
    if (ids.length === 0) return
    const merged = [...new Set([...get().seen, ...ids])].slice(-MAX_SEEN)
    saveSeen(merged)
    set({ seen: merged })
  },

  clearSeen: () => {
    saveSeen([])
    set({ seen: [] })
  },
}))

export default useReminderStore