import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { settingsRepo } from '../data/repositories'
import { initializeDefaultSettings } from '../data/dexie'
import type { Settings } from '../types'

interface SettingsState {
  settings: Settings | null
  isLoading: boolean
  loadSettings: () => Promise<void>
  updateSettings: (data: Partial<Settings>) => Promise<void>
  toggleTheme: () => void
  setTheme: (theme: 'light' | 'dark' | 'system') => void
  /** Simpan preferensi durasi fokus/istirahat & jumlah siklus (dipakai Focus Mode). */
  updateFocusPreferences: (data: {
    focusMin?: number
    breakMin?: number
    longBreakMin?: number
    cycles?: number
  }) => Promise<void>
  /** Simpan preferensi penjadwalan pengerjaan (ambang beban & jam aktif). */
  updateSchedulingPreferences: (data: {
    workloadThresholdHours?: number
    activeHoursStart?: number
    activeHoursEnd?: number
  }) => Promise<void>
  effectiveTheme: 'light' | 'dark'
}

const getEffectiveTheme = (theme: 'light' | 'dark' | 'system'): 'light' | 'dark' => {
  if (theme === 'system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }
  return theme
}

/**
 * Tema diterapkan ke DOM seketika, tetapi penulisan Dexie di-debounce agar
 * pergantian tema beruntun tidak memicu banyak transaksi IndexedDB.
 */
let themePersistTimer: number | null = null

function applyTheme(theme: 'light' | 'dark' | 'system'): void {
  const effective = getEffectiveTheme(theme)
  document.documentElement.classList.toggle('dark', effective === 'dark')
}

function scheduleThemePersist(theme: 'light' | 'dark' | 'system'): void {
  if (typeof window === 'undefined') {
    void settingsRepo.update({ theme })
    return
  }
  if (themePersistTimer !== null) window.clearTimeout(themePersistTimer)
  themePersistTimer = window.setTimeout(() => {
    themePersistTimer = null
    void settingsRepo.update({ theme, updatedAt: new Date().toISOString() })
  }, 300)
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      settings: null,
      isLoading: true,
      effectiveTheme: 'light',

      loadSettings: async () => {
        set({ isLoading: true })
        try {
          await initializeDefaultSettings()
          const settings = await settingsRepo.get()
          if (settings) {
            applyTheme(settings.theme)
            set({ settings, effectiveTheme: getEffectiveTheme(settings.theme) })
          }
        } catch (error) {
          // Setelan dari localStorage (persist) tetap dipakai agar UI tidak
          // macet; kesalahan database sudah ditangani di lapisan data.
          console.error('[StudyPlan] Gagal memuat setelan.', error)
        } finally {
          set({ isLoading: false })
        }
      },

      updateSettings: async (data) => {
        const { settings } = get()
        if (settings) {
          const updated = { ...settings, ...data, updatedAt: new Date().toISOString() }
          await settingsRepo.update(data)
          if (data.theme) applyTheme(data.theme)
          set({
            settings: updated,
            effectiveTheme: data.theme
              ? getEffectiveTheme(data.theme)
              : get().effectiveTheme,
          })
        }
      },

      toggleTheme: () => {
        const { settings } = get()
        if (!settings) return
        const themes: ('light' | 'dark' | 'system')[] = ['light', 'dark', 'system']
        const currentIndex = themes.indexOf(settings.theme)
        const nextTheme = themes[(currentIndex + 1) % themes.length]
        get().setTheme(nextTheme)
      },

      setTheme: (theme) => {
        const { settings } = get()
        if (!settings) return

        // Terapkan ke DOM lebih dulu agar pergantian tema terasa instan.
        applyTheme(theme)
        set({
          settings: {
            ...settings,
            theme,
            updatedAt: new Date().toISOString(),
          },
          effectiveTheme: getEffectiveTheme(theme),
        })
        scheduleThemePersist(theme)
      },

      updateFocusPreferences: async (data) => {
        // Normalisasi agar nilai tidak valid (0/negatif) tidak tersimpan.
        const normalized: Partial<Settings> = {}
        if (data.focusMin !== undefined && data.focusMin > 0) normalized.focusMin = data.focusMin
        if (data.breakMin !== undefined && data.breakMin > 0) normalized.breakMin = data.breakMin
        if (data.longBreakMin !== undefined && data.longBreakMin > 0) normalized.longBreakMin = data.longBreakMin
        if (data.cycles !== undefined && data.cycles > 0) normalized.cycles = data.cycles
        if (Object.keys(normalized).length === 0) return
        await get().updateSettings(normalized)
      },

      updateSchedulingPreferences: async (data) => {
        const normalized: Partial<Settings> = {}
        if (data.workloadThresholdHours !== undefined && data.workloadThresholdHours > 0) {
          normalized.workloadThresholdHours = data.workloadThresholdHours
        }
        if (data.activeHoursStart !== undefined && data.activeHoursStart >= 0 && data.activeHoursStart <= 23) {
          normalized.activeHoursStart = data.activeHoursStart
        }
        if (data.activeHoursEnd !== undefined && data.activeHoursEnd >= 1 && data.activeHoursEnd <= 24) {
          normalized.activeHoursEnd = data.activeHoursEnd
        }
        if (Object.keys(normalized).length === 0) return
        await get().updateSettings(normalized)
      },
    }),
    {
      name: 'settings-storage',
      partialize: (state) => ({ settings: state.settings }),
    }
  )
)

if (typeof window !== 'undefined') {
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    const { settings } = useSettingsStore.getState()
    if (settings?.theme === 'system') {
      document.documentElement.classList.toggle('dark', e.matches)
      // Ganti identitas objek agar komponen yang memakai `effectiveTheme`
      // ikut render ulang saat tema sistem berubah.
      useSettingsStore.setState({
        settings: { ...settings },
        effectiveTheme: e.matches ? 'dark' : 'light',
      })
    }
  })
}