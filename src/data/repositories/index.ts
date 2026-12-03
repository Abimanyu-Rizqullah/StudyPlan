import { db } from '../dexie'
import type {
  User,
  Course,
  Task,
  Subtask,
  FocusSession,
  Settings,
  SyncQueueItem,
  IpkSimulation,
} from '../../types'
import { courseOccursOn } from '../courseSchedule'

/**
 * Field "isi" (bukan meta) yang menentukan sebuah entitas. Digunakan aturan
 * *source of truth* Fase 9: bila entitas bersumber google/sync diedit manual,
 * `conflictFlag` dinaikkan agar sinkronisasi berikutnya (F-08/Fase 10) dapat
 * menampilkan pilihan konflik alih-alih menimpa perubahan pengguna.
 */
const COURSE_CONTENT_FIELDS: Array<keyof Course> = [
  'code',
  'name',
  'lecturer',
  'room',
  'dayOfWeek',
  'startTime',
  'endTime',
  'recurring',
  'startDate',
  'endDate',
]

const TASK_CONTENT_FIELDS: Array<keyof Task> = [
  'title',
  'courseId',
  'deadline',
  'priority',
  'estimateMin',
  'scheduledStart',
  'isExam',
]

/**
 * Aturan *source of truth* Fase 9: entitas bersumber google yang diedit manual
 * diberi `conflictFlag: true` agar sinkronisasi berikutnya (F-08/Fase 10) dapat
 * menampilkan pilihan konflik alih-alih menimpa perubahan pengguna. Penyuntingan
 * meta (status, pengingat, penanda level) tidak dianggap sebagai konflik.
 */
function withConflictFlag<T extends { source?: 'manual' | 'google' | 'ics'; conflictFlag?: boolean }>(
  existing: T | undefined,
  data: Partial<T>,
  contentFields: Array<keyof T>,
): Partial<T> {
  if (data.conflictFlag !== undefined || data.source !== undefined) return data
  if (existing?.source !== 'google' || existing.conflictFlag) return data
  const changesContent = contentFields.some((field) => data[field] !== undefined)
  return changesContent ? { ...data, conflictFlag: true } : data
}

// User Repository
export const userRepo = {
  async getAll(): Promise<User[]> {
    return db.users.toArray()
  },
  async getById(id: string): Promise<User | undefined> {
    return db.users.get(id)
  },
  async getByEmail(email: string): Promise<User | undefined> {
    return db.users.where('email').equals(email).first()
  },
  async create(user: Omit<User, 'id'> & { id?: string }): Promise<string> {
    const id = user.id ?? crypto.randomUUID()
    await db.users.add({ ...user, id } as User)
    return id
  },
  async update(id: string, data: Partial<User>): Promise<number> {
    return db.users.update(id, data)
  },
  async delete(id: string): Promise<void> {
    await db.users.delete(id)
  },
}

// Course Repository
export const courseRepo = {
  async getAll(): Promise<Course[]> {
    return db.courses.toArray()
  },
  async getById(id: string): Promise<Course | undefined> {
    return db.courses.get(id)
  },
  async getByDay(dayOfWeek: number): Promise<Course[]> {
    return db.courses.where('dayOfWeek').equals(dayOfWeek).toArray()
  },
  async getByDate(date: Date): Promise<Course[]> {
    // Kemunculan dihitung on-the-fly dari definisi kelas (tanpa baris duplikat):
    // kelas berulang mingguan dipetakan via dayOfWeek + rentang tanggal opsional,
    // kelas sekali-jalan dipetakan via startDate.
    const courses = await db.courses.toArray()
    return courses.filter(c => courseOccursOn(c, date))
  },
  async create(course: Omit<Course, 'id'>): Promise<string> {
    // TODO Fase 10 (F-08): catat operasi ke sync_queue
    return db.courses.add({ ...course, id: crypto.randomUUID() } as Course)
  },
  async update(id: string, data: Partial<Course>): Promise<number> {
    // TODO Fase 10 (F-08): catat operasi ke sync_queue
    const existing = await db.courses.get(id)
    return db.courses.update(id, withConflictFlag(existing, data, COURSE_CONTENT_FIELDS))
  },
  async delete(id: string): Promise<void> {
    // TODO Fase 10 (F-08): catat operasi ke sync_queue
    await db.courses.delete(id)
  },
  /** Pulihkan kelas yang baru dihapus (aksi Undo) dengan id yang sama. */
  async restore(course: Course): Promise<void> {
    await db.courses.put(course)
  },
}

// Task Repository
export const taskRepo = {
  async getAll(): Promise<Task[]> {
    return db.tasks.toArray()
  },
  async getById(id: string): Promise<Task | undefined> {
    return db.tasks.get(id)
  },
  async getByCourse(courseId: string): Promise<Task[]> {
    return db.tasks.where('courseId').equals(courseId).toArray()
  },
  async getByDate(date: Date): Promise<Task[]> {
    const start = new Date(date)
    start.setHours(0, 0, 0, 0)
    const end = new Date(date)
    end.setHours(23, 59, 59, 999)
    return db.tasks.where('deadline').between(start.toISOString(), end.toISOString()).toArray()
  },
  async getUpcoming(limit = 10): Promise<Task[]> {
    const now = new Date().toISOString()
    return db.tasks
      .where('deadline')
      .above(now)
      .filter(t => t.status !== 'completed')
      .sortBy('deadline')
      .then(tasks => tasks.slice(0, limit))
  },
  async getByPriority(priority: 'low' | 'medium' | 'high'): Promise<Task[]> {
    return db.tasks.where('priority').equals(priority).toArray()
  },
  async getCompleted(): Promise<Task[]> {
    return db.tasks.where('status').equals('completed').toArray()
  },
  async create(task: Omit<Task, 'id'>): Promise<string> {
    // TODO Fase 10 (F-08): catat operasi ke sync_queue
    const id = crypto.randomUUID()
    await db.tasks.add({ ...task, id } as Task)
    return id
  },
  async update(id: string, data: Partial<Task>): Promise<number> {
    // TODO Fase 10 (F-08): catat operasi ke sync_queue
    const existing = await db.tasks.get(id)
    return db.tasks.update(id, withConflictFlag(existing, data, TASK_CONTENT_FIELDS))
  },
  async delete(id: string): Promise<void> {
    // TODO Fase 10 (F-08): catat operasi ke sync_queue
    await db.tasks.delete(id)
    await db.subtasks.where('taskId').equals(id).delete()
  },
  /** Pulihkan tugas + sub-tugas yang baru dihapus (aksi Undo) dengan id sama. */
  async restore(task: Task, subtasks: Subtask[]): Promise<void> {
    await db.transaction('rw', db.tasks, db.subtasks, async () => {
      await db.tasks.put({ ...task, id: task.id })
      if (subtasks.length > 0) await db.subtasks.bulkPut(subtasks)
    })
  },
  async updateProgress(taskId: string, progress: number): Promise<void> {
    const task = await db.tasks.get(taskId)
    if (task) {
      const status = progress >= 100 ? 'completed' : progress > 0 ? 'in_progress' : 'pending'
      await db.tasks.update(taskId, { status })
    }
  },
  /**
   * Tandai selesai / batalkan selesai sebuah tugas sekaligus menyinkronkan
   * semua sub-tugas terkait (relasi one-to-many) dalam satu transaksi,
   * sehingga progres sub-tugas dan status tugas selalu konsisten.
   */
  async setCompleted(taskId: string, completed: boolean): Promise<void> {
    await db.transaction('rw', db.tasks, db.subtasks, async () => {
      await db.tasks.update(taskId, {
        status: completed ? 'completed' : 'pending',
        updatedAt: new Date().toISOString(),
      })
      await db.subtasks.where('taskId').equals(taskId).modify({ done: completed })
    })
  },
  /** Judul tugas lain yang sama (case-insensitive) — untuk peringatan duplikat halus. */
  async findDuplicates(title: string, excludeId?: string): Promise<Task[]> {
    const normalized = title.trim().toLowerCase()
    if (!normalized) return []
    const all = await db.tasks.toArray()
    return all.filter(
      (task) => task.title.trim().toLowerCase() === normalized && task.id !== excludeId,
    )
  },
}

// Subtask Repository
export const subtaskRepo = {
  async getAll(): Promise<Subtask[]> {
    return db.subtasks.toArray()
  },
  async getByTaskId(taskId: string): Promise<Subtask[]> {
    return db.subtasks.where('taskId').equals(taskId).sortBy('position')
  },
  /** Hitung jumlah sub-tugas (dan yang sudah selesai) untuk sekumpulan tugas. */
  async getProgressByTaskIds(taskIds: string[]): Promise<Record<string, { done: number; total: number }>> {
    const all = await db.subtasks.where('taskId').anyOf(taskIds).toArray()
    const result: Record<string, { done: number; total: number }> = {}
    for (const taskId of taskIds) result[taskId] = { done: 0, total: 0 }
    for (const sub of all) {
      const entry = result[sub.taskId]
      if (!entry) continue
      entry.total += 1
      if (sub.done) entry.done += 1
    }
    return result
  },
  /** Tandai semua sub-tugas sebuah tugas sekaligus (tanpa mengubah status tugas). */
  async setAllDone(taskId: string, done: boolean): Promise<void> {
    await db.subtasks.where('taskId').equals(taskId).modify({ done })
  },
  async create(subtask: Omit<Subtask, 'id'>): Promise<string> {
    return db.subtasks.add({ ...subtask, id: crypto.randomUUID() } as Subtask)
  },
  async update(id: string, data: Partial<Subtask>): Promise<number> {
    return db.subtasks.update(id, data)
  },
  async delete(id: string): Promise<void> {
    await db.subtasks.delete(id)
  },
  async reorder(_taskId: string, orderedIds: string[]): Promise<void> {
    await db.transaction('rw', db.subtasks, async () => {
      for (let i = 0; i < orderedIds.length; i++) {
        await db.subtasks.update(orderedIds[i], { position: i })
      }
    })
  },
}

// Focus Session Repository
export const focusRepo = {
  async getAll(): Promise<FocusSession[]> {
    return db.focusSessions.toArray()
  },
  async getById(id: string): Promise<FocusSession | undefined> {
    return db.focusSessions.get(id)
  },
  async getByTaskId(_taskId: string): Promise<FocusSession[]> {
    return db.focusSessions.where('taskId').equals(_taskId).toArray()
  },
  async getCompleted(): Promise<FocusSession[]> {
    return db.focusSessions.where('status').equals('completed').toArray()
  },
  async getRunning(): Promise<FocusSession | undefined> {
    return db.focusSessions.where('status').equals('running').first()
  },
  async create(session: Omit<FocusSession, 'id'>): Promise<string> {
    return db.focusSessions.add({ ...session, id: crypto.randomUUID() } as FocusSession)
  },
  async update(id: string, data: Partial<FocusSession>): Promise<number> {
    return db.focusSessions.update(id, data)
  },
  /**
   * Force-close/restart saat Focus Mode (PRD §6.1): sesi `running` yang sudah
   * melewati ambang waktu (default 15 menit) ditandai `incomplete` — tanpa XP
   * dan tanpa streak — sambil tetap tercatat di riwayat `focus_sessions`.
   */
  async markIncompleteOldSessions(thresholdMinutes = 15): Promise<number> {
    const running = await db.focusSessions.where('status').equals('running').toArray()
    const now = Date.now()
    let marked = 0
    for (const session of running) {
      const started = new Date(session.startedAt).getTime()
      if (Number.isNaN(started)) {
        await db.focusSessions.update(session.id, {
          status: 'incomplete',
          endedAt: new Date().toISOString(),
        })
        marked += 1
        continue
      }
      if (now - started > thresholdMinutes * 60 * 1000) {
        await db.focusSessions.update(session.id, { status: 'incomplete', endedAt: new Date().toISOString() })
        marked += 1
      }
    }
    return marked
  },
}

// Settings Repository
export const settingsRepo = {
  async get(): Promise<Settings | undefined> {
    return db.settings.get('settings')
  },
  async update(data: Partial<Settings>): Promise<number> {
    return db.settings.update('settings', { ...data, updatedAt: new Date().toISOString() })
  },
}

// IPK Simulasi Repository (F-16)
export const ipkRepo = {
  async getAll(): Promise<IpkSimulation[]> {
    const list = await db.ipkSimulations.toArray()
    return list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  },
  async getById(id: string): Promise<IpkSimulation | undefined> {
    return db.ipkSimulations.get(id)
  },
  async create(simulation: Omit<IpkSimulation, 'id'>): Promise<string> {
    const id = crypto.randomUUID()
    await db.ipkSimulations.add({ ...simulation, id })
    return id
  },
  async update(id: string, data: Partial<IpkSimulation>): Promise<number> {
    return db.ipkSimulations.update(id, { ...data, updatedAt: new Date().toISOString() })
  },
  async delete(id: string): Promise<void> {
    await db.ipkSimulations.delete(id)
  },
}

// Sync Queue Repository
export const syncQueueRepo = {
  async add(item: Omit<SyncQueueItem, 'id'>): Promise<string> {
    return db.syncQueue.add({ ...item, id: crypto.randomUUID() } as SyncQueueItem)
  },
  async getPending(): Promise<SyncQueueItem[]> {
    return db.syncQueue.where('status').equals('pending').toArray()
  },
  async markSynced(id: string): Promise<number> {
    return db.syncQueue.update(id, { status: 'synced' })
  },
  async markFailed(id: string): Promise<number> {
    return db.syncQueue.update(id, { status: 'failed' })
  },
}