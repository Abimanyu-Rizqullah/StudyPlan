import { create } from 'zustand'
import {
  applyGoogleSync,
  runGoogleSync,
  type ConflictResolution,
  type ExternalSnapshot,
  type SimulationReason,
  type SyncPreview,
  type SyncResult,
} from '../lib/sync'

/**
 * Status sinkronisasi Google Classroom untuk UI (F-08).
 *
 * Satu store global dipakai Kalender dan halaman Integrasi supaya dialog
 * pratinjau + resolusi konflik konsisten di kedua tempat. Snapshot mentah
 * disimpan di memori agar menekan "Terapkan" tidak memunculkan popup Google
 * untuk kedua kali — token tidak pernah ikut disimpan.
 */
export interface GoogleSyncState {
  status: 'idle' | 'loading' | 'preview' | 'applying' | 'done' | 'error'
  preview: SyncPreview | null
  result: SyncResult | null
  error: string | null
  /** Alasan jatuh ke mode simulasi, bila ada. */
  simulationReason: SimulationReason | null
  snapshot: ExternalSnapshot | null
  runSync: () => Promise<void>
  applySync: (resolutions: ConflictResolution[]) => Promise<void>
  reset: () => void
}

export const useGoogleSyncStore = create<GoogleSyncState>((set, get) => ({
  status: 'idle',
  preview: null,
  result: null,
  error: null,
  simulationReason: null,
  snapshot: null,

  runSync: async () => {
    set({ status: 'loading', error: null, result: null, simulationReason: null, snapshot: null })
    try {
      const { preview, snapshot, reason } = await runGoogleSync()
      set({ status: 'preview', preview, snapshot, simulationReason: reason ?? null, error: null })
    } catch (error: unknown) {
      set({
        status: 'error',
        error: error instanceof Error ? error.message : 'Sinkronisasi gagal. Coba lagi.',
      })
    }
  },

  applySync: async (resolutions) => {
    const { preview, snapshot } = get()
    if (!preview || !snapshot) return
    set({ status: 'applying', error: null })
    try {
      const result = await applyGoogleSync({ preview, snapshot, resolutions })
      set({ status: 'done', result, preview: null, snapshot: null })
    } catch (error: unknown) {
      set({
        status: 'error',
        error: error instanceof Error ? error.message : 'Gagal menerapkan sinkronisasi.',
      })
    }
  },

  reset: () =>
    set({
      status: 'idle',
      preview: null,
      result: null,
      error: null,
      simulationReason: null,
      snapshot: null,
    }),
}))

export default useGoogleSyncStore