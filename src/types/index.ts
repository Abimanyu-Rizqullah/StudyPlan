export interface User {
  id: string
  name: string
  email: string
  nim: string
  semester: number
  program: string
  avatar?: string
  /** SHA-256 dari email + kata sandi. Akun Google tidak memiliki nilai ini. */
  passwordHash?: string
  /** Sumber akun: local (email/sandi) atau google. */
  authProvider?: 'local' | 'google'
  xp: number
  level: number
  streak: number
  lastStreakAt?: string
  createdAt: string
}

export interface Course {
  id: string
  code: string
  name: string
  lecturer: string
  room: string
  colorToken: 'blue' | 'indigo' | 'emerald' | 'red'
  dayOfWeek: number // 0 = Minggu, 1 = Senin, ...
  startTime: string // HH:mm
  endTime: string // HH:mm
  startDate?: string
  endDate?: string
  recurring: boolean
  /** Kunci stabil dari sumber eksternal (Google Classroom) — dedupe sync. */
  syncId?: string
  /**
   * Sumber entitas: manual (dibuat pengguna), google (sinkronisasi luar),
   * atau ics (impor berkas kalender `.ics` — F-14).
   * Default 'manual' untuk data lama.
   */
  source?: 'manual' | 'google' | 'ics'
  /** Penanda konflik: sumber eksternal berubah setelah diedit manual. */
  conflictFlag?: boolean
  createdAt: string
}

export interface Task {
  id: string
  title: string
  courseId: string
  deadline: string // ISO string
  priority: 'low' | 'medium' | 'high'
  estimateMin: number
  status: 'pending' | 'in_progress' | 'completed'
  scheduledStart?: string
  reminderEnabled: boolean
  syncId?: string
  conflictFlag?: boolean
  /**
   * Level pengingat bertingkat (H-3/H-1/H-0) yang sudah dikirim untuk tugas
   * ini — anti-duplikat agar notifikasi tidak muncul dua kali (Fase 9/F-12).
   */
  notifiedLevels?: string[]
  /** Kategori khusus "Ujian" (Fase 2 menyiapkan field; form mengisinya di Fase 4). */
  isExam?: boolean
  /** Tugas kelompok (F-17): menyalakan daftar anggota & penugasan sub-tugas. */
  isGroupTask?: boolean
  /** Anggota kelompok untuk tugas kolaboratif (F-17). */
  members?: TaskMember[]
  source: 'manual' | 'google' | 'ics'
  createdAt: string
  updatedAt: string
}

export interface Subtask {
  id: string
  taskId: string
  title: string
  done: boolean
  position: number
  /** Anggota yang bertanggung jawab atas langkah ini (F-17 kolaborasi). */
  assignee?: string
}

/** Anggota kelompok tugas (F-17) — disimpan lokal sebagai fondasi siap-sync. */
export interface TaskMember {
  id: string
  name: string
  email: string
}

export interface FocusSession {
  id: string
  taskId?: string
  startedAt: string
  endedAt?: string
  durationSec: number
  status: 'running' | 'paused' | 'completed' | 'aborted' | 'incomplete'
  mode: 'pomodoro' | 'deep'
  createdAt: string
}

export interface Settings {
  id: string
  theme: 'light' | 'dark' | 'system'
  focusMin: number
  breakMin: number
  longBreakMin: number
  cycles: number
  blockedApps: string[]
  allowedApps: string[]
  /**
   * Preferensi penjadwalan pengerjaan (Fase 6 / F-07).
   * Semua opsional agar instalasi lama tetap valid (fallback ke default).
   */
  /** Ambang beban harian di luar kuliah, dalam jam (default 4). */
  workloadThresholdHours?: number
  /** Jam mulai hari aktif untuk pencarian slot (default 7 → 07.00). */
  activeHoursStart?: number
  /** Jam akhir hari aktif untuk pencarian slot (default 22 → 22.00). */
  activeHoursEnd?: number
  hasCompletedOnboarding: boolean
  /**
   * Status sinkronisasi Google Classroom (F-08). Opsional agar instalasi
   * lama tetap valid — `undefined` berarti belum pernah menyinkronkan.
   */
  /** ISO waktu sinkronisasi terakhir yang berhasil. */
  lastGoogleSyncAt?: string
  /** Email akun Google yang terhubung saat sinkronisasi terakhir. */
  googleSyncEmail?: string
  notifications: {
    deadlineH3: boolean
    deadlineH1: boolean
    deadlineH0: boolean
    sessionAlarm: boolean
    dailySummary: boolean
    sound: boolean
    vibration: boolean
    /**
     * Alarm hanya bergetar tanpa suara (Fase 9 / PRD §6.1): dipakai saat DND
     * atau ketika alarm bertepatan dengan jadwal kuliah.
     */
    vibrationOnly: boolean
  }
  updatedAt: string
}

export interface SyncQueueItem {
  id: string
  entity: 'tasks' | 'courses' | 'focus_sessions'
  entityId: string
  op: 'create' | 'update' | 'delete'
  payload: Record<string, unknown>
  createdAt: string
  status: 'pending' | 'synced' | 'failed'
}

/* ---------- Simulator IPK & Analisis Bobot RPS (F-16) ---------- */

/** Huruf mutu ala SIAKAD Indonesia. */
export type GradeLetter = 'A' | 'AB' | 'B' | 'BC' | 'C' | 'D' | 'E'

/** Bobot nilai huruf mutu. */
export const GRADE_POINTS: Record<GradeLetter, number> = {
  A: 4,
  AB: 3.5,
  B: 3,
  BC: 2.5,
  C: 2,
  D: 1,
  E: 0,
}

/** Komponen penilaian dari RPS (F-16): bobot % + nilai (opsional). */
export interface IpkAssessment {
  name: string
  /** Bobot persentase 0–100. */
  weight: number
  /** Nilai 0–100; kosong berarti belum ada nilai. */
  score?: number
}

/** Satu mata kuliah dalam simulasi. */
export interface IpkSimulationItem {
  id: string
  name: string
  sks: number
  /** Huruf mutu target untuk perhitungan IPK. */
  targetGrade?: GradeLetter | ''
  /** Komponen penilaian RPS (analisis bobot). */
  assessments?: IpkAssessment[]
}

/** Simulasi tersimpan secara lokal (offline-first). */
export interface IpkSimulation {
  id: string
  name: string
  items: IpkSimulationItem[]
  createdAt: string
  updatedAt: string
}