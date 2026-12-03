import { create } from 'zustand'
import { focusRepo } from '../data/repositories'
import type { FocusSession } from '../types'
import { releaseWakeLock, requestWakeLock } from '../lib/wakeLock'
import { useAuthStore } from './authStore'

export type FocusSessionStatus = 'idle' | 'running' | 'paused' | 'completed' | 'incomplete'

export interface FocusSessionSummary {
  durationSec: number
  completed: boolean
  taskId: string | null
}

interface FocusSessionState {
  status: FocusSessionStatus
  taskId: string | null
  /** Sesi pomodoro aktif (1-based). */
  sessionIndex: number
  totalCycles: number
  /** Durasi blok fokus dalam detik. */
  focusSec: number
  /** Sisa waktu blok aktif (ms), dihitung ulang oleh `tick()`. */
  remainingMs: number
  /** Timestamp mulai segmen berjalan saat ini (null saat dijeda). */
  segmentStartedAt: number | null
  /** Waktu fokus yang sudah terakumulasi dari segmen sebelumnya (ms). */
  accumulatedMs: number
  soundOn: boolean
  summary: FocusSessionSummary | null
  start: (taskId: string | null, focusSec: number, cycles: number) => void
  pause: () => void
  resume: () => void
  reset: () => void
  /** Hitung ulang sisa waktu dari timestamp agar presisi walau tab tersembunyi. */
  tick: () => void
  setSound: (on: boolean) => void
  /** Akhiri sesi: tulis baris `focus_sessions` dan simpan ringkasan. */
  finishSession: (completed: boolean) => Promise<void>
  clearSummary: () => void
}

/** Tulis sesi ke Dexie hanya jika ada tugas terkait dan durasi > 0. */
async function persistSession(
  taskId: string | null,
  durationSec: number,
  status: 'completed' | 'incomplete',
): Promise<FocusSession | null> {
  if (!taskId || durationSec <= 0) return null
  const endedAt = Date.now()
  const session: FocusSession = {
    id: '',
    taskId,
    startedAt: new Date(endedAt - durationSec * 1000).toISOString(),
    endedAt: new Date(endedAt).toISOString(),
    durationSec,
    status,
    mode: 'pomodoro',
    createdAt: new Date(endedAt).toISOString(),
  }
  const id = await focusRepo.create(session)
  return { ...session, id }
}

export const useFocusSessionStore = create<FocusSessionState>((set, get) => ({
  status: 'idle',
  taskId: null,
  sessionIndex: 1,
  totalCycles: 4,
  focusSec: 25 * 60,
  remainingMs: 25 * 60 * 1000,
  segmentStartedAt: null,
  accumulatedMs: 0,
  soundOn: true,
  summary: null,

  start: (taskId, focusSec, cycles) => {
    void requestWakeLock()
    set({
      status: 'running',
      taskId,
      focusSec,
      totalCycles: cycles,
      remainingMs: focusSec * 1000,
      segmentStartedAt: Date.now(),
      accumulatedMs: 0,
      summary: null,
    })
  },

  pause: () => {
    const { status, segmentStartedAt, accumulatedMs } = get()
    if (status !== 'running' || segmentStartedAt === null) return
    void releaseWakeLock()
    set({
      status: 'paused',
      accumulatedMs: accumulatedMs + (Date.now() - segmentStartedAt),
      segmentStartedAt: null,
    })
  },

  resume: () => {
    const { status, segmentStartedAt } = get()
    if (status !== 'paused' || segmentStartedAt !== null) return
    void requestWakeLock()
    set({ status: 'running', segmentStartedAt: Date.now() })
  },

  reset: () => {
    void releaseWakeLock()
    set({
      status: 'idle',
      remainingMs: get().focusSec * 1000,
      segmentStartedAt: null,
      accumulatedMs: 0,
      summary: null,
    })
  },

  tick: () => {
    const { status, focusSec, accumulatedMs, segmentStartedAt } = get()
    if (status !== 'running' || segmentStartedAt === null) return
    const elapsedMs = accumulatedMs + (Date.now() - segmentStartedAt)
    const remainingMs = Math.max(0, focusSec * 1000 - elapsedMs)
    if (remainingMs !== get().remainingMs) set({ remainingMs })
  },

  setSound: (soundOn) => set({ soundOn }),

  finishSession: async (completed) => {
    const { taskId, status, accumulatedMs, segmentStartedAt } = get()
    if (status !== 'running' && status !== 'paused') return

    const elapsedMs =
      status === 'running' && segmentStartedAt !== null
        ? accumulatedMs + (Date.now() - segmentStartedAt)
        : accumulatedMs
    const durationSec = Math.round(elapsedMs / 1000)

    void releaseWakeLock()
    const session = await persistSession(taskId, durationSec, completed ? 'completed' : 'incomplete')

    // Sesi fokus selesai memberi +50 XP dan memperbarui streak harian.
    if (session && completed) {
      await useAuthStore.getState().awardFocusSession(session)
    }

    set({
      status: completed ? 'completed' : 'incomplete',
      segmentStartedAt: null,
      remainingMs: 0,
      summary: { durationSec, completed, taskId },
    })
  },

  clearSummary: () => set({ summary: null }),
}))

export default useFocusSessionStore