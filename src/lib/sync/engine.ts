/**
 * Sync engine (F-08): memetakan coursework & jadwal eksternal ke tabel
 * `tasks` dan `courses` lokal.
 *
 * Aturan utama:
 * - Dedupe memakai `syncId` — entitas yang sama tidak pernah digandakan.
 * - Entitas bersumber `google` yang diedit manual ditandai `conflictFlag`
 *   (Fase 9). Saat sync, konflik tidak ditimpa otomatis: dialog resolusi
 *   memberi pilihan, dan bawaan adalah *manual menang* sampai sinkronisasi
 *   berikutnya.
 * - Semua perubahan dicatat ke `syncQueue` agar siap untuk sinkronisasi
 *   dua arah pada iterasi lanjututan tanpa mengubah alur offline.
 */

import { courseRepo, syncQueueRepo, taskRepo } from '../../data/repositories'
import { settingsRepo } from '../../data/repositories'
import type { Course, Task } from '../../types'
import type {
  ExternalCourse,
  ExternalSnapshot,
  ExternalTaskWork,
  SyncConflict,
  SyncPlanItem,
  SyncPreview,
  SyncResult,
} from './types'

/** Ringkasan singkat sebuah tugas untuk dialog konflik. */
function taskSummary(task: Task): string {
  const parts = [task.title]
  parts.push(new Date(task.deadline).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }))
  parts.push(`${task.estimateMin} menit`)
  return parts.join(' • ')
}

function remoteTaskSummary(work: ExternalTaskWork): string {
  const parts = [work.title]
  if (work.dueAt) {
    parts.push(new Date(work.dueAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }))
  }
  parts.push(`${work.estimateMin} menit`)
  return parts.join(' • ')
}

/** Bandingkan nilai; kembalikan entri perubahan bila berbeda. */
function diffField(
  field: string,
  local: string | number | undefined,
  remote: string | number | undefined,
): { field: string; from: string; to: string } | null {
  const a = local === undefined || local === '' ? '-' : String(local)
  const b = remote === undefined || remote === '' ? '-' : String(remote)
  if (a === b) return null
  return { field, from: a, to: b }
}

/**
 * Susun rencana sync (pratinjau) tanpa menulis apa pun ke database.
 * Aman dipanggil berulang — pemanggil bisa menampilkan dialog lebih dulu.
 */
export async function planGoogleSync(snapshot: ExternalSnapshot): Promise<SyncPreview> {
  const [localTasks, localCourses] = await Promise.all([taskRepo.getAll(), courseRepo.getAll()])

  const items: SyncPlanItem[] = []
  const conflicts: SyncConflict[] = []
  const tasksBySyncId = new Map(localTasks.filter((t) => t.syncId).map((t) => [t.syncId as string, t]))
  const coursesBySyncId = new Map(
    localCourses.filter((c) => c.syncId).map((c) => [c.syncId as string, c]),
  )

  /* ---------- Kelas eksternal ---------- */
  for (const external of snapshot.courses) {
    const existing = coursesBySyncId.get(external.syncId)

    if (!existing) {
      items.push({
        kind: 'course',
        operation: 'create',
        syncId: external.syncId,
        title: external.name,
        changes: [
          { field: 'Jadwal', from: '-', to: `${external.code} • ${external.startTime}–${external.endTime}` },
        ],
      })
      continue
    }

    // Kelas google yang diedit manual → konflik, bukan penimpaan otomatis.
    if (existing.source === 'google' && existing.conflictFlag) {
      conflicts.push({
        kind: 'course',
        localId: existing.id,
        syncId: external.syncId,
        title: existing.name,
        localSummary: `Diedit manual (${existing.startTime}–${existing.endTime})`,
        remoteSummary: `${external.startTime}–${external.endTime} • ${external.lecturer}`,
        changes: [
          {
            field: 'Jam',
            local: `${existing.startTime}–${existing.endTime}`,
            remote: `${external.startTime}–${external.endTime}`,
          },
        ],
      })
      continue
    }

    const changes = [
      diffField('Nama', existing.name, external.name),
      diffField('Dosen', existing.lecturer, external.lecturer),
      diffField('Ruang', existing.room, external.room),
      diffField('Jam', `${existing.startTime}-${existing.endTime}`, `${external.startTime}-${external.endTime}`),
    ].filter((change): change is { field: string; from: string; to: string } => change !== null)

    if (changes.length > 0) {
      items.push({
        kind: 'course',
        operation: 'update',
        localId: existing.id,
        syncId: external.syncId,
        title: existing.name,
        changes,
      })
    }
  }

  /* ---------- Coursework eksternal ---------- */
  for (const work of snapshot.works) {
    const existing = tasksBySyncId.get(work.syncId)
    const dueAt = work.dueAt ?? new Date(Date.now() + 7 * 86_400_000).toISOString()

    if (!existing) {
      items.push({
        kind: 'task',
        operation: 'create',
        syncId: work.syncId,
        title: work.title,
        changes: [
          { field: 'Tenggat', from: '-', to: new Date(dueAt).toLocaleDateString('id-ID') },
        ],
      })
      continue
    }

    if (existing.source === 'google' && existing.conflictFlag) {
      const localDeadline = new Date(existing.deadline).toLocaleDateString('id-ID')
      const remoteDeadline = new Date(dueAt).toLocaleDateString('id-ID')
      conflicts.push({
        kind: 'task',
        localId: existing.id,
        syncId: work.syncId,
        title: existing.title,
        localSummary: taskSummary(existing),
        remoteSummary: remoteTaskSummary(work),
        changes: [
          { field: 'Judul', local: existing.title, remote: work.title },
          { field: 'Tenggat', local: localDeadline, remote: remoteDeadline },
          { field: 'Estimasi', local: `${existing.estimateMin} menit`, remote: `${work.estimateMin} menit` },
        ].filter((change) => change.local !== change.remote),
      })
      continue
    }

    const changes = [
      diffField('Judul', existing.title, work.title),
      diffField('Tenggat', new Date(existing.deadline).toISOString(), dueAt),
      diffField('Estimasi', existing.estimateMin, work.estimateMin),
    ].filter((change): change is { field: string; from: string; to: string } => change !== null)

    if (changes.length > 0) {
      items.push({
        kind: 'task',
        operation: 'update',
        localId: existing.id,
        syncId: work.syncId,
        title: existing.title,
        changes,
      })
    }
  }

  const newTasks = items.filter((item) => item.kind === 'task' && item.operation === 'create').length
  const updatedTasks = items.filter((item) => item.kind === 'task' && item.operation === 'update').length
  const newCourses = items.filter((item) => item.kind === 'course' && item.operation === 'create').length
  const updatedCourses = items.filter((item) => item.kind === 'course' && item.operation === 'update').length

  return {
    mode: snapshot.mode,
    accountEmail: snapshot.accountEmail,
    note: snapshot.note,
    items,
    conflicts,
    newTasks,
    updatedTasks,
    newCourses,
    updatedCourses,
  }
}

/** Buat kelas dari data eksternal (dipakai bila tugas induk belum ada lokal). */
async function createCourseFromExternal(externalCourse: ExternalCourse): Promise<string> {
  const now = new Date().toISOString()
  const course: Omit<Course, 'id'> = {
    code: externalCourse.code,
    name: externalCourse.name,
    lecturer: externalCourse.lecturer,
    room: externalCourse.room,
    colorToken: 'blue',
    dayOfWeek: externalCourse.dayOfWeek,
    startTime: externalCourse.startTime,
    endTime: externalCourse.endTime,
    recurring: externalCourse.recurring,
    syncId: externalCourse.syncId,
    source: 'google',
    createdAt: now,
  }
  const id = await courseRepo.create(course)
  await syncQueueRepo.add({
    entity: 'courses',
    entityId: id,
    op: 'create',
    payload: course as unknown as Record<string, unknown>,
    createdAt: now,
    status: 'pending',
  })
  return id
}

/**
 * Pemeta coursework → `tasks`. Kelas induk dicari/dibuat sekali per
 * lintasan (peta `syncId → id`) agar tidak memindai tabel berulang kali.
 */
async function mapWorksToTasks(
  works: ExternalTaskWork[],
  snapshot: ExternalSnapshot,
  courseIds: Map<string, string>,
): Promise<Omit<Task, 'id'>[]> {
  const now = new Date().toISOString()
  const localCourses = await courseRepo.getAll()
  const localBySyncId = new Map(
    localCourses.filter((course) => course.syncId).map((course) => [course.syncId as string, course]),
  )

  const mapped: Omit<Task, 'id'>[] = []
  for (const work of works) {
    let courseId = ''
    const externalCourse = snapshot.courses.find((course) => course.syncId === work.courseSyncId)

    if (externalCourse) {
      const cached = courseIds.get(externalCourse.syncId)
      if (cached) {
        courseId = cached
      } else {
        const existing = localBySyncId.get(externalCourse.syncId)
        const id = existing ? existing.id : await createCourseFromExternal(externalCourse)
        courseIds.set(externalCourse.syncId, id)
        courseId = id
      }
    }

    mapped.push({
      title: work.title,
      courseId,
      deadline: work.dueAt ?? new Date(Date.now() + 7 * 86_400_000).toISOString(),
      priority: work.priority,
      estimateMin: work.estimateMin,
      status: 'pending',
      reminderEnabled: true,
      syncId: work.syncId,
      source: 'google',
      conflictFlag: false,
      isExam: work.priority === 'high' && /ujian|exam|uts|uas/i.test(work.title),
      createdAt: now,
      updatedAt: now,
    })
  }
  return mapped
}

export interface ApplySyncOptions {
  preview: SyncPreview
  snapshot: ExternalSnapshot
  /** Pilihan pengguna per konflik; default `local` bila tidak disebutkan. */
  resolutions?: Array<{ localId: string; choice: 'local' | 'remote' }>
}

/**
 * Terapkan rencana sync ke database. Konflik selalu diselesaikan sesuai
 * pilihan pengguna — default "pertahankan lokal" (manual menang).
 */
export async function applyGoogleSync({
  preview,
  snapshot,
  resolutions = [],
}: ApplySyncOptions): Promise<SyncResult> {
  const choiceByLocalId = new Map(resolutions.map((item) => [item.localId, item.choice]))
  const worksBySyncId = new Map(snapshot.works.map((work) => [work.syncId, work]))
  const coursesBySyncId = new Map(snapshot.courses.map((course) => [course.syncId, course]))
  /** Peta `syncId` kelas → id lokal, dibangun sekali per lintasan. */
  const courseIds = new Map<string, string>()

  let createdTasks = 0
  let updatedTasks = 0
  let createdCourses = 0
  let updatedCourses = 0
  let conflictsResolved = 0
  let keptLocal = 0
  let tookRemote = 0

  for (const item of preview.items) {
    if (item.kind === 'course') {
      const external = coursesBySyncId.get(item.syncId)
      if (!external) continue

      if (item.operation === 'create') {
        const now = new Date().toISOString()
        const course: Omit<Course, 'id'> = {
          code: external.code,
          name: external.name,
          lecturer: external.lecturer,
          room: external.room,
          colorToken: 'blue',
          dayOfWeek: external.dayOfWeek,
          startTime: external.startTime,
          endTime: external.endTime,
          recurring: external.recurring,
          syncId: external.syncId,
          source: 'google',
          createdAt: now,
        }
        const id = await courseRepo.create(course)
        createdCourses += 1
        await syncQueueRepo.add({
          entity: 'courses',
          entityId: id,
          op: 'create',
          payload: course as unknown as Record<string, unknown>,
          createdAt: now,
          status: 'pending',
        })
        continue
      }

      if (item.localId) {
        await courseRepo.update(item.localId, {
          code: external.code,
          name: external.name,
          lecturer: external.lecturer,
          room: external.room,
          dayOfWeek: external.dayOfWeek,
          startTime: external.startTime,
          endTime: external.endTime,
          source: 'google',
        })
        updatedCourses += 1
      }
      continue
    }

    const work = worksBySyncId.get(item.syncId)
    if (!work) continue

    if (item.operation === 'create') {
      const [task] = await mapWorksToTasks([work], snapshot, courseIds)
      const id = await taskRepo.create(task)
      createdTasks += 1
      await syncQueueRepo.add({
        entity: 'tasks',
        entityId: id,
        op: 'create',
        payload: task as unknown as Record<string, unknown>,
        createdAt: task.createdAt,
        status: 'pending',
      })
      continue
    }

    if (item.localId) {
      await taskRepo.update(item.localId, {
        title: work.title,
        deadline: work.dueAt ?? new Date(Date.now() + 7 * 86_400_000).toISOString(),
        estimateMin: work.estimateMin,
        status: 'pending',
      })
      updatedTasks += 1
    }
  }

  // Konflik: hanya tulis ulang bila pengguna memilih versi Google.
  for (const conflict of preview.conflicts) {
    const choice = choiceByLocalId.get(conflict.localId) ?? 'local'
    conflictsResolved += 1

    if (choice === 'local') {
      keptLocal += 1
      // Manual menang: pertahankan versi lokal, bersihkan penanda konflik.
      if (conflict.kind === 'task') {
        await taskRepo.update(conflict.localId, { conflictFlag: false })
      } else {
        await courseRepo.update(conflict.localId, { conflictFlag: false })
      }
      continue
    }

    tookRemote += 1
    if (conflict.kind === 'task') {
      const work = worksBySyncId.get(conflict.syncId)
      if (work) {
        await taskRepo.update(conflict.localId, {
          title: work.title,
          deadline: work.dueAt ?? new Date(Date.now() + 7 * 86_400_000).toISOString(),
          estimateMin: work.estimateMin,
          source: 'google',
          conflictFlag: false,
        })
      }
    } else {
      const external = coursesBySyncId.get(conflict.syncId)
      if (external) {
        await courseRepo.update(conflict.localId, {
          dayOfWeek: external.dayOfWeek,
          startTime: external.startTime,
          endTime: external.endTime,
          source: 'google',
          conflictFlag: false,
        })
      }
    }
  }

  const lastSyncedAt = new Date().toISOString()
  await settingsRepo.update({
    lastGoogleSyncAt: lastSyncedAt,
    googleSyncEmail: preview.accountEmail,
  })

  return {
    mode: preview.mode,
    accountEmail: preview.accountEmail,
    createdTasks,
    updatedTasks,
    createdCourses,
    updatedCourses,
    conflictsResolved,
    keptLocal,
    tookRemote,
    lastSyncedAt,
  }
}

/** Info "Terakhir disinkronkan" langsung dari settings. */
export async function getLastSyncInfo(): Promise<{ lastSyncedAt?: string; email?: string }> {
  const settings = await settingsRepo.get()
  return { lastSyncedAt: settings?.lastGoogleSyncAt, email: settings?.googleSyncEmail }
}