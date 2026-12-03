import { create } from 'zustand'

interface Toast {
  id: string
  type: 'success' | 'error' | 'info' | 'warning'
  title: string
  message?: string
  action?: { label: string; onClick: () => void }
  duration?: number
}

/** Reward XP setelah tugas/sesi fokus selesai (F-10 polish, Fase 9). */
export interface RewardPayload {
  xp: number
  level: number
  levelPercent: number
  streak: number
  /** Konteks pemberian reward, mis. "Tugas selesai" atau "Sesi fokus selesai". */
  title: string
}

interface UIState {
  toasts: Toast[]
  reward: (RewardPayload & { id: string }) | null
  globalLoading: boolean
  showToast: (toast: Omit<Toast, 'id'>) => void
  hideToast: (id: string) => void
  showReward: (reward: RewardPayload) => void
  hideReward: () => void
  setGlobalLoading: (loading: boolean) => void
}

/** Overlay reward ditutup otomatis setelah beberapa detik. */
const REWARD_DURATION_MS = 3200

export const useUIStore = create<UIState>((set) => ({
  toasts: [],
  reward: null,
  globalLoading: false,

  showToast: (toast) => {
    const id = crypto.randomUUID()
    const duration = toast.duration ?? 4000
    set((state) => ({ toasts: [...state.toasts, { ...toast, id }] }))
    if (duration > 0) {
      setTimeout(() => {
        set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }))
      }, duration)
    }
  },

  showReward: (reward) => {
    const id = crypto.randomUUID()
    set({ reward: { ...reward, id } })
    setTimeout(() => {
      set((state) => (state.reward?.id === id ? { reward: null } : state))
    }, REWARD_DURATION_MS)
  },

  hideReward: () => set({ reward: null }),

  hideToast: (id) => {
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }))
  },

  setGlobalLoading: (loading) => set({ globalLoading: loading }),
}))