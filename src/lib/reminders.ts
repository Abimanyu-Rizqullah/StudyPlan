/**
 * Pengingat tenggat bertingkat (F-12 adaptasi web).
 *
 * Notifikasi dijadwalkan dari daftar tugas lokal — tidak ada cron di service
 * worker — dengan tiga level: H-3 (3 hari), H-1 (1 hari), H-0 (3 jam sebelum
 * tenggat). Masing-masing level bisa dimatikan dari Pengaturan → Notifikasi.
 *
 * Anti-duplikat: level yang sudah terpicu dicatat di `Task.notifiedLevels`,
 * sehingga pengingat yang sama tidak muncul lagi walau aplikasi ditutup dan
 * dibuka ulang (persisten di IndexedDB).
 */

import type { Settings, Task } from '../types'

export type ReminderLevel = 'H-3' | 'H-1' | 'H-0'

export const REMINDER_LEVELS: ReminderLevel[] = ['H-3', 'H-1', 'H-0']

/** Jarak sebelum tenggat untuk tiap level (ms). */
export const REMINDER_OFFSETS: Record<ReminderLevel, number> = {
  'H-3': 3 * 24 * 60 * 60 * 1000,
  'H-1': 24 * 60 * 60 * 1000,
  'H-0': 3 * 60 * 60 * 1000,
}

const REMINDER_LABELS: Record<ReminderLevel, string> = {
  'H-3': 'Tenggat 3 hari lagi',
  'H-1': 'Tenggat besok',
  'H-0': 'Tenggat 3 jam lagi',
}

const REMINDER_BODIES: Record<ReminderLevel, string> = {
  'H-3': 'Sisa waktu 3 hari untuk menuntaskan tugas ini.',
  'H-1': 'Sisa waktu 1 hari. Siapkan sesi fokus terakhirmu.',
  'H-0': 'Tinggal 3 jam! Mulai sekarang kalau belum selesai.',
}

export interface DueReminder {
  task: Task
  level: ReminderLevel
  /** Waktu pengingat seharusnya sudah terpicu. */
  dueAt: number
  title: string
  body: string
}

/** Level pengingat diaktifkan menurut `settings.notifications`. */
export function isReminderLevelEnabled(settings: Settings | null, level: ReminderLevel): boolean {
  const notifications = settings?.notifications
  if (!notifications) return true
  switch (level) {
    case 'H-3':
      return notifications.deadlineH3 ?? true
    case 'H-1':
      return notifications.deadlineH1 ?? true
    case 'H-0':
      return notifications.deadlineH0 ?? true
  }
}

/** Tugas yang masih perlu pengingat: belum selesai & punya tenggat valid. */
function isRemindable(task: Task): boolean {
  if (task.status === 'completed') return false
  if (!task.reminderEnabled) return false
  const deadline = new Date(task.deadline).getTime()
  return !Number.isNaN(deadline)
}

/**
 * Semua pengingat yang sudah jatuh tempo pada `now` dan belum dikirim
 * (`notifiedLevels` belum memuat level tersebut).
 */
export function computeDueReminders(
  tasks: Task[],
  settings: Settings | null,
  now: number = Date.now(),
): DueReminder[] {
  const due: DueReminder[] = []

  for (const task of tasks) {
    if (!isRemindable(task)) continue
    const deadline = new Date(task.deadline).getTime()
    const sent = new Set(task.notifiedLevels ?? [])

    for (const level of REMINDER_LEVELS) {
      if (sent.has(level)) continue
      if (!isReminderLevelEnabled(settings, level)) continue
      const dueAt = deadline - REMINDER_OFFSETS[level]
      // Sudah jatuh tempo, tetapi tidak lebih dari 30 hari terlewat agar
      // pengingat usang tidak membanjiri feed saat aplikasi dibuka lagi.
      if (dueAt > now || now - dueAt > 30 * 24 * 60 * 60 * 1000) continue
      due.push({
        task,
        level,
        dueAt,
        title: `${REMINDER_LABELS[level]}: ${task.title}`,
        body: REMINDER_BODIES[level],
      })
    }
  }

  return due
}

export interface InAppNotification {
  id: string
  title: string
  body: string
  /** Tautan tujuan saat notifikasi diketuk (detail tugas). */
  url: string
  level: ReminderLevel | 'overdue' | 'conflict'
  taskId: string
  read?: boolean
}

/** Notifikasi in-app yang selalu tersedia walau izin sistem ditolak. */
export function buildInAppNotifications(tasks: Task[]): InAppNotification[] {
  const now = Date.now()
  const items: InAppNotification[] = []

  for (const task of tasks) {
    const deadline = new Date(task.deadline).getTime()
    if (Number.isNaN(deadline)) continue

    if (task.status === 'completed') continue

    if (deadline < now) {
      items.push({
        id: `overdue-${task.id}`,
        title: 'Tenggat lewat',
        body: `${task.title} sudah melewati tenggat.`,
        url: `/tasks/${task.id}`,
        level: 'overdue',
        taskId: task.id,
      })
      continue
    }

    // Pengingat bertingkat yang waktunya sudah tiba tetap tampil di feed in-app
    // (khususnya bila izin notifikasi sistem belum diberikan).
    for (const level of REMINDER_LEVELS) {
      if (!task.reminderEnabled) continue
      if (!isReminderLevelEnabled(null, level)) continue
      const dueAt = deadline - REMINDER_OFFSETS[level]
      if (dueAt > now || now - dueAt > 30 * 24 * 60 * 60 * 1000) continue
      items.push({
        id: `reminder-${level}-${task.id}`,
        title: `${REMINDER_LABELS[level]}: ${task.title}`,
        body: REMINDER_BODIES[level],
        url: `/tasks/${task.id}`,
        level,
        taskId: task.id,
      })
    }

    if (task.conflictFlag) {
      items.push({
        id: `conflict-${task.id}`,
        title: 'Konflik data',
        body: `"${task.title}" diedit manual setelah berubah dari sumber eksternal. Perubahan manual dipertahankan sampai sinkronisasi berikutnya.`,
        url: `/tasks/${task.id}`,
        level: 'conflict',
        taskId: task.id,
      })
    }
  }

  return items
}