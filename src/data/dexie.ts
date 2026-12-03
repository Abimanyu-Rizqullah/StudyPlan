import Dexie, { type Table } from 'dexie'
import type {
  User,
  Course,
  Task,
  Subtask,
  FocusSession,
  Settings,
  SyncQueueItem,
  IpkSimulation,
} from '../types'

export class StudyPlanDB extends Dexie {
  users!: Table<User>
  courses!: Table<Course>
  tasks!: Table<Task>
  subtasks!: Table<Subtask>
  focusSessions!: Table<FocusSession>
  settings!: Table<Settings>
  syncQueue!: Table<SyncQueueItem>
  /** Simulasi IPK & bobot RPS (F-16) — tabel baru, data lama aman. */
  ipkSimulations!: Table<IpkSimulation>

  constructor() {
    super('studyplan')

    this.version(1).stores({
      users: '++id, email, nim',
      courses: '++id, code, dayOfWeek, startTime',
      tasks: '++id, courseId, deadline, priority, status, scheduledStart, syncId',
      subtasks: '++id, taskId, position',
      focusSessions: '++id, taskId, startedAt, status',
      settings: 'id',
      syncQueue: '++id, entity, entityId, status',
    })

    // Fase 10 / F-16: tabel baru ditambahkan tanpa mengubah indeks maupun
    // isi tabel yang sudah ada, sehingga instalasi lama tetap berfungsi.
    this.version(2).stores({
      ipkSimulations: '++id, updatedAt, name',
    })
  }
}

export const db = new StudyPlanDB()

// Bila database di-upgrade/dihapus dari tab lain, lepaskan koneksi agar tab ini
// tidak memblokir proses tersebut. Tab akan memuat ulang skema saat dibuka lagi.
db.on('versionchange', () => db.close())

export async function initializeDefaultSettings(): Promise<void> {
  const existing = await db.settings.get('settings')
  if (!existing) {
    const defaultSettings = {
      id: 'settings',
      theme: 'system' as const,
      focusMin: 25,
      breakMin: 5,
      longBreakMin: 15,
      cycles: 4,
      // Preferensi penjadwalan pengerjaan (Fase 6): ambang beban & jam aktif.
      workloadThresholdHours: 4,
      activeHoursStart: 7,
      activeHoursEnd: 22,
      blockedApps: ['Instagram', 'TikTok', 'Game', 'YouTube'],
      allowedApps: ['Chrome', 'Google', 'WhatsApp', 'AI'],
      hasCompletedOnboarding: false,
      notifications: {
        deadlineH3: true,
        deadlineH1: true,
        deadlineH0: true,
        sessionAlarm: true,
        dailySummary: false,
        sound: true,
        vibration: true,
        vibrationOnly: false,
      },
      updatedAt: new Date().toISOString(),
    }
    await db.settings.put(defaultSettings)
  }
}