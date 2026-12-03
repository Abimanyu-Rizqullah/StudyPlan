import type { Subtask, Task, TaskMember } from '../../types'

const DRAFT_KEY = 'studyplan:task-draft:v1'

export interface TaskDraft {
  title: string
  courseId: string
  /** Nilai input `datetime-local` (`yyyy-MM-ddTHH:mm`) waktu lokal. */
  deadline: string
  priority: Task['priority']
  estimateMin: number
  customMinutes: string
  reminderEnabled: boolean
  /** Nilai input `datetime-local` untuk scheduledStart (opsional). */
  scheduledStart: string
  isExam: boolean
  /** Tugas kelompok (F-17). */
  isGroupTask: boolean
  /** Anggota kelompok (F-17) — dipakai sebagai pilihan assignee sub-tugas. */
  members: TaskMember[]
  subtasks: { id: string; title: string; done: boolean; assignee?: string }[]
}

/** Baca draft tersimpan; null jika tidak ada atau rusak. */
export function loadDraft(): TaskDraft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as TaskDraft
    if (!parsed || typeof parsed.title !== 'string' || !Array.isArray(parsed.subtasks)) return null
    // Normalisasi field F-17 agar draft versi lama tetap terbaca.
    return {
      ...parsed,
      isGroupTask: Boolean(parsed.isGroupTask),
      members: Array.isArray(parsed.members) ? parsed.members : [],
      subtasks: parsed.subtasks.map((sub) => ({
        ...sub,
        assignee: typeof sub.assignee === 'string' ? sub.assignee : undefined,
      })),
    }
  } catch {
    return null
  }
}

/** Simpan draft (diamkan kegagalan storage agar form tetap bisa dipakai). */
export function saveDraft(draft: TaskDraft): void {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft))
  } catch {
    // Storage penuh / privat mode — draft dilewati, tidak fatal.
  }
}

/** Hapus draft setelah tugas berhasil disimpan. */
export function clearDraft(): void {
  try {
    localStorage.removeItem(DRAFT_KEY)
  } catch {
    // diabaikan
  }
}

/** Nilai default untuk `datetime-local` = 3 hari ke depan pukul 23.59. */
export function defaultDeadlineInput(): string {
  const date = new Date()
  date.setDate(date.getDate() + 3)
  date.setHours(23, 59, 0, 0)
  return toDateTimeLocalInput(date)
}

/** ISO string → nilai input `datetime-local` (waktu lokal perangkat). */
export function toDateTimeLocalInput(value: Date | string): string {
  const date = typeof value === 'string' ? new Date(value) : value
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** Nilai input `datetime-local` → ISO string; kosong bila input tidak valid. */
export function fromDateTimeLocalInput(value: string): string | undefined {
  if (!value) return undefined
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString()
}

/** Sub-tugas dari DB → bentuk state form (ikut membawa assignee F-17). */
export function subtasksToState(
  subs: Subtask[],
): { id: string; title: string; done: boolean; assignee?: string }[] {
  return subs.map((sub) => ({
    id: sub.id,
    title: sub.title,
    done: sub.done,
    assignee: sub.assignee,
  }))
}