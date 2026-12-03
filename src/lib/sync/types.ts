/**
 * Tipe bersama untuk sync engine Google Classroom & Calendar (F-08).
 *
 * Semua struktur sengaja "flat" dan ter-serialisasi agar mudah dipakai untuk
 * pratinjau, dialog resolusi konflik, dan penulisan ke Dexie.
 */

/** Jadwal eksternal (kelas) yang dipetakan dari sumber luar. */
export interface ExternalCourse {
  /** Kunci stabil dari sumber eksternal (dedupe sync). */
  syncId: string
  code: string
  name: string
  lecturer: string
  room: string
  dayOfWeek: number
  startTime: string
  endTime: string
  recurring: boolean
}

/** Coursework/tugas eksternal yang dipetakan dari sumber luar. */
export interface ExternalTaskWork {
  /** Kunci stabil dari sumber eksternal (dedupe sync). */
  syncId: string
  title: string
  /** syncId kelas induk (referensi ke `ExternalCourse`). */
  courseSyncId?: string
  /** Tenggat ISO bila sumber menyediakannya. */
  dueAt?: string
  priority: 'low' | 'medium' | 'high'
  estimateMin: number
  description?: string
}

/** Data mentah dari sumber eksternal untuk satu lintasan sync. */
export interface ExternalSnapshot {
  mode: 'live' | 'simulation'
  accountEmail?: string
  courses: ExternalCourse[]
  works: ExternalTaskWork[]
  /** Catatan cara data diperoleh (untuk UI). */
  note: string
}

/** Rencana satu entitas dalam pratinjau sync. */
export interface SyncPlanItem {
  kind: 'course' | 'task'
  /** `create` untuk entitas baru, `update` untuk yang sudah ada. */
  operation: 'create' | 'update'
  /** Id entitas lokal (kosong untuk `create`). */
  localId?: string
  syncId: string
  title: string
  /** Ringkasan perubahan per field yang akan ditulis. */
  changes: Array<{ field: string; from: string; to: string }>
}

/** Konflik: entitas google yang diedit manual secara lokal. */
export interface SyncConflict {
  kind: 'course' | 'task'
  localId: string
  syncId: string
  title: string
  /** Versi lokal (hasil edit manual pengguna). */
  localSummary: string
  /** Versi yang ditawarkan sumber eksternal. */
  remoteSummary: string
  changes: Array<{ field: string; local: string; remote: string }>
}

/** Pratinjau sync sebelum pengguna menekan Terapkan. */
export interface SyncPreview {
  mode: 'live' | 'simulation'
  accountEmail?: string
  note: string
  items: SyncPlanItem[]
  conflicts: SyncConflict[]
  newTasks: number
  updatedTasks: number
  newCourses: number
  updatedCourses: number
}

/** Resolusi konflik yang dipilih pengguna dalam dialog. */
export type ConflictChoice = 'local' | 'remote'

export interface ConflictResolution {
  localId: string
  choice: ConflictChoice
}

/** Ringkasan hasil setelah sync diterapkan. */
export interface SyncResult {
  mode: 'live' | 'simulation'
  accountEmail?: string
  createdTasks: number
  updatedTasks: number
  createdCourses: number
  updatedCourses: number
  conflictsResolved: number
  keptLocal: number
  tookRemote: number
  lastSyncedAt: string
}