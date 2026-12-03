/**
 * Titik masuk sync engine (F-08).
 *
 * `runGoogleSync()` memilih sumber data secara otomatis:
 * - **live**: Google Identity Services + Classroom REST API bila
 *   `VITE_GOOGLE_CLIENT_ID` terisi dan jaringan tersedia;
 * - **simulation**: dataset terstruktur & deterministik untuk mode offline
 *   atau konfigurasi yang belum siap.
 */

import { isGoogleConfigured } from '../googleAuth'
import { CLASSROOM_SCOPES, requestGoogleAccessToken, GoogleSignInError } from '../googleAuth'
import { fetchClassroomSnapshot } from './googleClassroom'
import { buildSimulatedSnapshot } from './simulation'
import { planGoogleSync } from './engine'
import type { ExternalSnapshot, SyncPreview } from './types'

export type { ExternalSnapshot, SyncPreview }
export type {
  ConflictChoice,
  ConflictResolution,
  ExternalCourse,
  ExternalTaskWork,
  SyncConflict,
  SyncPlanItem,
  SyncResult,
} from './types'
export { applyGoogleSync, getLastSyncInfo, planGoogleSync } from './engine'
export { CLASSROOM_SCOPES, isGoogleConfigured }

/** Alasan memilih mode simulasi (dipakai UI untuk menjelaskan ke pengguna). */
export type SimulationReason = 'unconfigured' | 'offline' | 'popup-blocked' | 'api-error'

export interface SyncRunResult {
  preview: SyncPreview
  /** Snapshot mentah — disimpan di memori agar Terapkan tak perlu popup ulang. */
  snapshot: ExternalSnapshot
  reason?: SimulationReason
}

/**
 * Jalankan satu lintasan sinkronisasi: ambil snapshot eksternal, lalu
 * susun pratinjau. Tidak menulis apa pun sampai pengguna menekan Terapkan.
 */
export async function runGoogleSync(): Promise<SyncRunResult> {
  if (!isGoogleConfigured) {
    const snapshot = buildSimulatedSnapshot()
    return { preview: await planGoogleSync(snapshot), snapshot, reason: 'unconfigured' }
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    const snapshot = buildSimulatedSnapshot()
    return { preview: await planGoogleSync(snapshot), snapshot, reason: 'offline' }
  }

  try {
    const token = await requestGoogleAccessToken(CLASSROOM_SCOPES)
    const snapshot = await fetchClassroomSnapshot(token)
    return { preview: await planGoogleSync(snapshot), snapshot }
  } catch (error) {
    if (error instanceof GoogleSignInError) {
      const reason: SimulationReason =
        error.code === 'unconfigured'
          ? 'unconfigured'
          : error.code === 'popup'
            ? 'popup-blocked'
            : 'api-error'
      const snapshot = buildSimulatedSnapshot()
      return { preview: await planGoogleSync(snapshot), snapshot, reason }
    }
    const snapshot = buildSimulatedSnapshot()
    return { preview: await planGoogleSync(snapshot), snapshot, reason: 'api-error' }
  }
}

export default runGoogleSync