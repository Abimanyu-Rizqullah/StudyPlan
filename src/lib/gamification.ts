import type { FocusSession, Task, User } from '../types'

/**
 * Aturan gamifikasi F-10.
 *
 * Semua perhitungan di modul ini deterministik dan memakai zona waktu
 * Asia/Jakarta agar batas hari (streak, grafik mingguan, Early Bird) tidak
 * bergantung pada zona waktu perangkat pengguna.
 */

export const JAKARTA_TIME_ZONE = 'Asia/Jakarta'
export const DAY_MS = 24 * 60 * 60 * 1000

/** Hadiah XP untuk aksi yang diselesaikan pengguna. */
export const XP_REWARDS = {
  focusSession: 50,
  subtask: 20,
  task: 10,
} as const

/** Target blok fokus per hari dan target jam belajar harian pada grafik. */
export const TARGET_FOCUS_BLOCKS = 4
export const WEEKLY_TARGET_HOURS = 4

/** Sesi dianggap "deep work" bila berdurasi minimal 45 menit. */
export const DEEP_WORK_MIN_SEC = 45 * 60

export const WEEK_LABELS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'] as const

export type BadgeId = 'pomodoro' | 'slayer' | 'thinker' | 'early'

export interface BadgeDefinition {
  id: BadgeId
  name: string
  icon: string
  description: string
  requirement: string
  /** Jumlah progres yang dibutuhkan untuk membuka lencana. */
  target: number
}

export interface BadgeState extends BadgeDefinition {
  progress: number
  unlocked: boolean
}

export interface LevelProgress {
  level: number
  xpIntoLevel: number
  xpForNextLevel: number
  remainingXp: number
  progressPercent: number
}

export interface WeeklyStudyDay {
  day: string
  dateKey: string
  hours: number
  isToday: boolean
}

interface JakartaParts {
  year: number
  month: number
  day: number
  hour: number
  minute: number
}

const jakartaPartsFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: JAKARTA_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

const jakartaWeekdayFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: JAKARTA_TIME_ZONE,
  weekday: 'short',
})

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const

function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

function getJakartaParts(date: Date): JakartaParts {
  const values: Record<string, string> = {}
  for (const part of jakartaPartsFormatter.formatToParts(date)) {
    if (part.type !== 'literal') values[part.type] = part.value
  }
  return {
    year: Number(values.year ?? 0),
    month: Number(values.month ?? 1),
    day: Number(values.day ?? 1),
    hour: Number(values.hour ?? 0),
    minute: Number(values.minute ?? 0),
  }
}

/** Kunci hari kalender Asia/Jakarta, mis. "2026-12-02". */
export function getJakartaDayKey(date: Date): string {
  const parts = getJakartaParts(date)
  return `${parts.year}-${pad2(parts.month)}-${pad2(parts.day)}`
}

/** Jam (0–23) menurut Asia/Jakarta — dipakai aturan Early Bird. */
export function getJakartaHour(date: Date): number {
  return getJakartaParts(date).hour
}

/** Indeks hari dengan Senin = 0 ... Minggu = 6. */
export function getJakartaWeekdayIndex(date: Date): number {
  const short = jakartaWeekdayFormatter.format(date)
  const index = WEEKDAY_SHORT.indexOf(short as (typeof WEEKDAY_SHORT)[number])
  return index < 0 ? 0 : (index + 6) % 7
}

function dayKeyToUtcMs(dayKey: string): number {
  const [year, month, day] = dayKey.split('-').map(Number)
  return Date.UTC(year, month - 1, day)
}

function utcMsToDayKey(ms: number): string {
  const date = new Date(ms)
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`
}

/** Sen–Min untuk minggu berjalan menurut Asia/Jakarta. */
export function buildJakartaWeekDays(now: Date = new Date()): WeeklyStudyDay[] {
  const todayKey = getJakartaDayKey(now)
  const todayIndex = getJakartaWeekdayIndex(now)
  const startMs = dayKeyToUtcMs(todayKey) - todayIndex * DAY_MS

  return WEEK_LABELS.map((day, index) => {
    const dateKey = utcMsToDayKey(startMs + index * DAY_MS)
    return { day, dateKey, hours: 0, isToday: dateKey === todayKey }
  })
}

/**
 * Kurva level: untuk naik dari level L ke L+1 dibutuhkan L × 500 XP.
 * Total XP kumulatif menuju level L = 250 × (L-1) × L.
 */
export function xpForNextLevel(level: number): number {
  return Math.max(1, Math.floor(level)) * 500
}

export function totalXpForLevel(level: number): number {
  const normalized = Math.max(1, Math.floor(level))
  return 250 * (normalized - 1) * normalized
}

export function levelForXp(xp: number): number {
  const safeXp = Math.max(0, Math.floor(xp))
  let level = 1
  while (safeXp >= totalXpForLevel(level + 1)) level += 1
  return level
}

export function getLevelProgress(xp: number): LevelProgress {
  const safeXp = Math.max(0, Math.floor(xp))
  const level = levelForXp(safeXp)
  const currentFloor = totalXpForLevel(level)
  const xpForNext = xpForNextLevel(level)
  const xpIntoLevel = safeXp - currentFloor
  const remainingXp = Math.max(0, xpForNext - xpIntoLevel)

  return {
    level,
    xpIntoLevel,
    xpForNextLevel: xpForNext,
    remainingXp,
    progressPercent: xpForNext > 0 ? (xpIntoLevel / xpForNext) * 100 : 0,
  }
}

/** Streak masih dianggap hidup bila sesi fokus terakhir ≤ 24 jam lalu. */
export function isStreakActive(user: User | null | undefined, now: Date = new Date()): boolean {
  if (!user?.lastStreakAt) return false
  const last = new Date(user.lastStreakAt)
  if (Number.isNaN(last.getTime())) return false
  return now.getTime() - last.getTime() <= DAY_MS
}

/**
 * Nilai streak yang ditampilkan. Streak lama (> 24 jam tanpa sesi fokus)
 * otomatis tampil 0 walau nilai tersimpan belum dinormalisasi.
 */
export function getEffectiveStreak(user: User | null | undefined, now: Date = new Date()): number {
  if (!user) return 0
  return isStreakActive(user, now) ? Math.max(0, user.streak) : 0
}

/**
 * Hitung streak berikutnya saat ada sesi fokus selesai:
 * - hari Jakarta yang sama → tidak bertambah (cukup 1 sesi/hari);
 * - masih dalam 24 jam & beda hari → +1;
 * - lebih dari 24 jam atau belum pernah → mulai dari 1.
 */
export function nextStreakValue(
  streak: number,
  lastStreakAt: string | undefined,
  completedAt: Date,
): number {
  const current = Math.max(0, streak)
  if (!lastStreakAt) return 1

  const last = new Date(lastStreakAt)
  if (Number.isNaN(last.getTime())) return 1

  const within24Hours = completedAt.getTime() - last.getTime() <= DAY_MS
  if (!within24Hours) return 1
  if (getJakartaDayKey(last) === getJakartaDayKey(completedAt)) return Math.max(1, current)
  return Math.max(1, current + 1)
}

/** Rekap jam belajar Sen–Min dari sesi fokus yang selesai. */
export function buildWeeklyStudy(
  sessions: FocusSession[],
  now: Date = new Date(),
): WeeklyStudyDay[] {
  const week = buildJakartaWeekDays(now)
  const byDate = new Map(week.map((day) => [day.dateKey, day]))

  for (const session of sessions) {
    if (session.status !== 'completed') continue
    const startedAt = new Date(session.startedAt)
    if (Number.isNaN(startedAt.getTime())) continue

    const day = byDate.get(getJakartaDayKey(startedAt))
    if (!day) continue
    day.hours += session.durationSec / 3600
  }

  return week.map((day) => ({ ...day, hours: Math.round(day.hours * 10) / 10 }))
}

/** Jumlah blok fokus yang sudah selesai hari ini (Asia/Jakarta). */
export function countFocusBlocksToday(
  sessions: FocusSession[],
  now: Date = new Date(),
): number {
  const todayKey = getJakartaDayKey(now)
  return sessions.filter((session) => {
    if (session.status !== 'completed') return false
    const startedAt = new Date(session.startedAt)
    return !Number.isNaN(startedAt.getTime()) && getJakartaDayKey(startedAt) === todayKey
  }).length
}

/**
 * Efisiensi fokus = durasi fokus selesai / total durasi seluruh sesi.
 * Fallback ke rasio jumlah sesi bila durasi belum tercatat.
 */
export function calculateFocusEfficiency(sessions: FocusSession[]): number {
  const tracked = sessions.filter(
    (session) =>
      session.status === 'completed' ||
      session.status === 'aborted' ||
      session.status === 'incomplete',
  )
  if (tracked.length === 0) return 0

  const totalDuration = tracked.reduce((sum, session) => sum + Math.max(0, session.durationSec), 0)
  if (totalDuration > 0) {
    const completedDuration = tracked
      .filter((session) => session.status === 'completed')
      .reduce((sum, session) => sum + Math.max(0, session.durationSec), 0)
    return Math.round((completedDuration / totalDuration) * 100)
  }

  const completedCount = tracked.filter((session) => session.status === 'completed').length
  return Math.round((completedCount / tracked.length) * 100)
}

export const BADGE_DEFINITIONS: Record<BadgeId, BadgeDefinition> = {
  pomodoro: {
    id: 'pomodoro',
    name: 'Master Pomodoro',
    icon: '⏱️',
    description: 'Menuntaskan 10 sesi fokus Pomodoro.',
    requirement: 'Selesaikan 10 sesi Focus Mode.',
    target: 10,
  },
  slayer: {
    id: 'slayer',
    name: 'Pembasmi Tugas',
    icon: '⚔️',
    description: 'Menyelesaikan tugas-tugas akademikmu.',
    requirement: 'Selesaikan 20 tugas.',
    target: 20,
  },
  thinker: {
    id: 'thinker',
    name: 'Pemikir Mendalam',
    icon: '🧠',
    description: 'Menjalani sesi fokus mendalam (minimal 45 menit).',
    requirement: 'Selesaikan 3 sesi deep work.',
    target: 3,
  },
  early: {
    id: 'early',
    name: 'Early Bird',
    icon: '🌅',
    description: 'Memulai sesi belajar sebelum pukul 08.00.',
    requirement: 'Selesaikan sesi fokus sebelum pukul 08.00.',
    target: 1,
  },
}

function badgeProgress(id: BadgeId, sessions: FocusSession[], tasks: Task[]): number {
  const completedSessions = sessions.filter((session) => session.status === 'completed')

  switch (id) {
    case 'pomodoro':
      return completedSessions.length

    case 'slayer':
      return tasks.filter((task) => task.status === 'completed').length

    case 'thinker':
      return completedSessions.filter(
        (session) => session.mode === 'deep' || session.durationSec >= DEEP_WORK_MIN_SEC,
      ).length

    case 'early':
      return completedSessions.filter((session) => {
        const startedAt = new Date(session.startedAt)
        return !Number.isNaN(startedAt.getTime()) && getJakartaHour(startedAt) < 8
      }).length
  }
}

export function getBadgeStates(sessions: FocusSession[], tasks: Task[]): BadgeState[] {
  return Object.values(BADGE_DEFINITIONS).map((definition) => {
    const progress = badgeProgress(definition.id, sessions, tasks)
    return {
      ...definition,
      progress,
      unlocked: progress >= definition.target,
    }
  })
}

export function getBadgeState(
  id: string,
  sessions: FocusSession[],
  tasks: Task[],
): BadgeState | undefined {
  if (!(id in BADGE_DEFINITIONS)) return undefined
  return getBadgeStates(sessions, tasks).find((badge) => badge.id === id)
}
