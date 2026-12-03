import { useState, useEffect, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Button, Card, Input, Select, Skeleton, SkeletonRow, Toggle, useToast } from '../../components/ui'
import { ScreenHeader } from '../../components/layout'
import { courseRepo, subtaskRepo, taskRepo } from '../../data/repositories'
import { useAuthStore, useUIStore } from '../../state'
import { XP_REWARDS, getEffectiveStreak, getLevelProgress } from '../../lib/gamification'
import { requestBreakdown } from '../../lib/ai/breakdown'
import {
  formatDeadlineFull,
  formatRemainingTime,
  getPriorityLabel,
  isDueWithin24Hours,
} from '../../lib/utils'
import {
  clearDraft,
  defaultDeadlineInput,
  fromDateTimeLocalInput,
  loadDraft,
  saveDraft,
  subtasksToState,
  toDateTimeLocalInput,
} from './taskDraft'
import { AlertTriangle, Check, Plus, Sparkles, Trash2, Users, X } from 'lucide-react'
import type { Course, Task, TaskMember } from '../../types'

interface SubtaskInput {
  id: string
  title: string
  done: boolean
  /** Anggota yang bertanggung jawab (F-17) — id anggota lokal. */
  assignee?: string
}

const timeOptions = [
  { value: 30, label: '30 mnt' },
  { value: 60, label: '1 jam' },
  { value: 120, label: '2 jam' },
  { value: 'custom', label: 'Kustom' },
]

const priorityStyles = {
  low: {
    active: 'border-success bg-success/10 text-success-strong',
    hint: 'Dampak Ringan',
  },
  medium: {
    active: 'border-warning bg-warning/10 text-warning-strong',
    hint: 'Dampak Sedang',
  },
  high: {
    active: 'border-danger bg-danger/10 text-danger-strong',
    hint: 'Dampak Kritis',
  },
} as const

const emptyQuickCourse = {
  name: '',
  lecturer: '',
  room: '',
  dayOfWeek: '1',
  startTime: '08:00',
  endTime: '10:00',
}

const initialForm = {
  title: '',
  courseId: '',
  deadline: '',
  priority: 'medium' as Task['priority'],
  estimateMin: 60,
  reminderEnabled: true,
  scheduledStart: '',
  isExam: false,
  isGroupTask: false,
  members: [] as TaskMember[],
}

/** Bentuk form awal: draft tersimpan (mode tambah) atau nilai default. */
function initialFormState(isEditing: boolean) {
  const base = { ...initialForm, deadline: defaultDeadlineInput() }
  if (isEditing) return base
  const draft = loadDraft()
  if (!draft) return base
  return {
    ...base,
    title: draft.title,
    courseId: draft.courseId,
    deadline: draft.deadline || base.deadline,
    priority: draft.priority,
    estimateMin: draft.estimateMin,
    reminderEnabled: draft.reminderEnabled,
    scheduledStart: draft.scheduledStart,
    isExam: draft.isExam,
    isGroupTask: draft.isGroupTask,
    members: draft.members,
  }
}

export function TaskFormScreen() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const awardXp = useAuthStore((state) => state.awardXp)
  const showReward = useUIStore((state) => state.showReward)
  const isEditing = Boolean(id)

  const [formData, setFormData] = useState(() => initialFormState(isEditing))
  const [customMinutes, setCustomMinutes] = useState(() => (isEditing ? '' : loadDraft()?.customMinutes ?? ''))
  const [subtasks, setSubtasks] = useState<SubtaskInput[]>(() =>
    isEditing ? [] : loadDraft()?.subtasks ?? [],
  )
  /** Id sub-tugas yang sudah ada di DB — dipakai untuk mendeteksi yang dihapus. */
  const [existingSubtaskIds, setExistingSubtaskIds] = useState<string[]>([])
  /** Status selesai sub-tugas saat form dibuka — untuk hadiah XP transisi. */
  const [existingSubtaskDone, setExistingSubtaskDone] = useState<Record<string, boolean>>({})
  const [wasCompleted, setWasCompleted] = useState(false)
  const [courses, setCourses] = useState<Course[]>([])
  const [loading, setLoading] = useState(isEditing)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [showQuickCourse, setShowQuickCourse] = useState(false)
  const [quickCourse, setQuickCourse] = useState(emptyQuickCourse)
  const [savingCourse, setSavingCourse] = useState(false)
  /** Pemisahan langkah oleh AI (F-15) — sedang berjalan / sudah dipakai. */
  const [breakingDown, setBreakingDown] = useState(false)
  const [breakdownSource, setBreakdownSource] = useState<'ai' | 'local' | null>(null)

  const isCustomEstimate = !timeOptions.some((opt) => opt.value === formData.estimateMin)
  const estimateValue = isCustomEstimate && customMinutes ? Number(customMinutes) : formData.estimateMin

  /* ---------- Pemuatan data ---------- */

  const loadCourses = async (selectId?: string) => {
    const allCourses = await courseRepo.getAll()
    setCourses(allCourses)
    if (selectId) {
      setFormData((prev) => ({ ...prev, courseId: selectId }))
    }
    return allCourses
  }

  const loadTask = async () => {
    if (!id) return
    const task = await taskRepo.getById(id)
    if (!task) {
      toast.error('Tugas tidak ditemukan', 'Kembali ke daftar tugas.')
      navigate('/tasks')
      return
    }
    setFormData({
      title: task.title,
      courseId: task.courseId,
      deadline: toDateTimeLocalInput(task.deadline),
      priority: task.priority,
      estimateMin: task.estimateMin,
      reminderEnabled: task.reminderEnabled,
      scheduledStart: task.scheduledStart ? toDateTimeLocalInput(task.scheduledStart) : '',
      isExam: task.isExam ?? false,
      isGroupTask: task.isGroupTask ?? false,
      members: task.members ?? [],
    })
    if (!timeOptions.some((opt) => opt.value === task.estimateMin)) {
      setCustomMinutes(String(task.estimateMin))
    }
    const subs = await subtaskRepo.getByTaskId(id)
    setSubtasks(subtasksToState(subs))
    setExistingSubtaskIds(subs.map((sub) => sub.id))
    setExistingSubtaskDone(Object.fromEntries(subs.map((sub) => [sub.id, sub.done])))
    setWasCompleted(task.status === 'completed')
  }

  useEffect(() => {
    let cancelled = false

    const init = async () => {
      try {
        if (isEditing) {
          await Promise.all([loadTask(), loadCourses()])
          return
        }
        await loadCourses()
      } catch (error) {
        if (cancelled) return
        console.error('[StudyPlan] Gagal memuat formulir tugas.', error)
        toast.error('Gagal memuat data tugas', 'Kembali ke daftar tugas lalu coba lagi.')
        if (isEditing) navigate('/tasks')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void init()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  // Beri tahu pemulihan draft hanya sekali saat form tambah dibuka.
  useEffect(() => {
    if (isEditing) return
    const draft = loadDraft()
    if (draft && draft.title.trim()) {
      toast.info('Draft dipulihkan', 'Lanjutkan tugas yang belum selesai kamu tulis.')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /* ---------- Auto-save draft (hanya mode tambah) ---------- */

  useEffect(() => {
    if (isEditing || loading) return
    saveDraft({
      title: formData.title,
      courseId: formData.courseId,
      deadline: formData.deadline,
      priority: formData.priority,
      estimateMin: formData.estimateMin,
      customMinutes,
      reminderEnabled: formData.reminderEnabled,
      scheduledStart: formData.scheduledStart,
      isExam: formData.isExam,
      isGroupTask: formData.isGroupTask,
      members: formData.members,
      subtasks,
    })
  }, [isEditing, loading, formData, customMinutes, subtasks])

  /* ---------- Peringatan duplikat (halus, tidak memblokir) ---------- */

  const [duplicateCheck, setDuplicateCheck] = useState<{ title: string; found: Task[] } | null>(null)

  useEffect(() => {
    const title = formData.title.trim()
    if (title.length < 3) return
    let cancelled = false
    const timer = window.setTimeout(async () => {
      const found = await taskRepo.findDuplicates(title, id)
      if (!cancelled) setDuplicateCheck({ title, found })
    }, 400)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [formData.title, id])

  // Hanya tampilkan bila masih sesuai judul yang sedang diketik (tanpa reset sinkron di efek).
  const duplicates =
    duplicateCheck && duplicateCheck.title === formData.title.trim() ? duplicateCheck.found : []

  /* ---------- Sub-tugas ---------- */

  const addSubtask = () => {
    setSubtasks((prev) => [
      ...prev,
      { id: `new-${Date.now()}-${prev.length}`, title: '', done: false, assignee: undefined },
    ])
  }

  const removeSubtask = (subId: string) => {
    setSubtasks((prev) => prev.filter((sub) => sub.id !== subId))
  }

  const updateSubtask = (
    subId: string,
    field: 'title' | 'done' | 'assignee',
    value: string | boolean | undefined,
  ) => {
    setSubtasks((prev) => prev.map((sub) => (sub.id === subId ? { ...sub, [field]: value } : sub)))
  }

  const completedSubtasks = subtasks.filter((sub) => sub.done).length

  /* ---------- Anggota kelompok (F-17) ---------- */

  const addMember = () => {
    setFormData((prev) => ({
      ...prev,
      members: [...prev.members, { id: `member-${Date.now()}-${prev.members.length}`, name: '', email: '' }],
    }))
  }

  const updateMember = (memberId: string, patch: Partial<TaskMember>) => {
    setFormData((prev) => ({
      ...prev,
      members: prev.members.map((member) => (member.id === memberId ? { ...member, ...patch } : member)),
    }))
  }

  const removeMember = (memberId: string) => {
    setFormData((prev) => ({
      ...prev,
      members: prev.members.filter((member) => member.id !== memberId),
      // Sub-tugas yang dipegang anggota yang dihapus kembali menjadi belum ditugaskan.
    }))
    setSubtasks((prev) =>
      prev.map((sub) => (sub.assignee === memberId ? { ...sub, assignee: undefined } : sub)),
    )
  }

  /** Anggota valid (punya nama) — dipakai sebagai pilihan assignee. */
  const assignableMembers = useMemo(
    () => formData.members.filter((member) => member.name.trim()),
    [formData.members],
  )

  const assigneeLabel = (memberId?: string): string => {
    if (!memberId) return 'Belum ditugaskan'
    const member = formData.members.find((item) => item.id === memberId)
    return member?.name.trim() || 'Belum ditugaskan'
  }

  /* ---------- Pecah dengan AI (F-15) ---------- */

  const handleBreakdown = async () => {
    const title = formData.title.trim()
    if (title.length < 3) {
      toast.error('Judul terlalu singkat', 'Tulis judul tugas minimal 3 karakter sebelum memecah.')
      return
    }

    setBreakingDown(true)
    try {
      const result = await requestBreakdown({
        title,
        estimateMin: estimateValue,
        priority: formData.priority,
      })
      setSubtasks((prev) => [
        ...prev,
        ...result.steps.map((step, index) => ({
          id: `ai-${Date.now()}-${index}`,
          title: step.title,
          done: false,
          assignee: undefined,
        })),
      ])
      setBreakdownSource(result.source)
      toast.success(
        result.source === 'ai' ? 'Langkah dari AI' : 'Langkah dari aturan lokal',
        result.note,
      )
    } finally {
      setBreakingDown(false)
    }
  }

  /* ---------- Mata kuliah cepat ---------- */

  const handleQuickCourseSave = async () => {
    if (!quickCourse.name.trim()) {
      toast.error('Nama mata kuliah wajib diisi', 'Isi nama mata kuliah dulu.')
      return
    }
    setSavingCourse(true)
    try {
      const newCourseId = await courseRepo.create({
        code: '-',
        name: quickCourse.name.trim(),
        lecturer: quickCourse.lecturer.trim() || 'Belum diisi',
        room: quickCourse.room.trim() || '-',
        colorToken: 'blue',
        dayOfWeek: Number(quickCourse.dayOfWeek),
        startTime: quickCourse.startTime,
        endTime: quickCourse.endTime,
        recurring: true,
        createdAt: new Date().toISOString(),
      })
      await loadCourses(newCourseId)
      setQuickCourse(emptyQuickCourse)
      setShowQuickCourse(false)
      toast.success('Mata kuliah ditambahkan', `"${quickCourse.name.trim()}" siap dipakai.`)
    } finally {
      setSavingCourse(false)
    }
  }

  /* ---------- Simpan ---------- */

  const validate = () => {
    const newErrors: Record<string, string> = {}
    if (!formData.title.trim()) newErrors.title = 'Judul tugas wajib diisi'
    if (!formData.deadline) newErrors.deadline = 'Tenggat waktu wajib diisi'
    if (!estimateValue || estimateValue <= 0) newErrors.estimateMin = 'Estimasi waktu harus lebih dari 0 menit'
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSave = async () => {
    if (!validate()) return
    setSaving(true)

    const deadlineISO = fromDateTimeLocalInput(formData.deadline)
    if (!deadlineISO) {
      setErrors({ deadline: 'Tenggat waktu tidak valid' })
      setSaving(false)
      return
    }

    const scheduledStartISO = formData.reminderEnabled
      ? fromDateTimeLocalInput(formData.scheduledStart)
      : undefined

    const taskData = {
      title: formData.title.trim(),
      courseId: formData.courseId,
      deadline: deadlineISO,
      priority: formData.priority,
      estimateMin: estimateValue,
      reminderEnabled: formData.reminderEnabled,
      scheduledStart: scheduledStartISO,
      isExam: formData.isExam,
      isGroupTask: formData.isGroupTask,
      members: formData.isGroupTask ? formData.members : undefined,
      source: 'manual' as const,
      updatedAt: new Date().toISOString(),
    }

    try {
      let taskId = id
      if (isEditing && id) {
        await taskRepo.update(id, taskData)
      } else {
        taskId = await taskRepo.create({ ...taskData, status: 'pending', createdAt: new Date().toISOString() })
      }

      if (!taskId) throw new Error('Tugas gagal disimpan')

      // Sinkronkan sub-tugas (relasi one-to-many): buat baru, perbarui, hapus yang hilang.
      const currentIds = new Set(subtasks.map((sub) => sub.id))
      for (const subId of existingSubtaskIds) {
        if (!currentIds.has(subId)) await subtaskRepo.delete(subId)
      }
      for (let index = 0; index < subtasks.length; index++) {
        const sub = subtasks[index]
        const title = sub.title.trim()
        if (!title) continue
        if (sub.id.startsWith('new-') || sub.id.startsWith('ai-')) {
          await subtaskRepo.create({
            taskId,
            title,
            done: sub.done,
            position: index,
            assignee: sub.assignee,
          })
        } else {
          await subtaskRepo.update(sub.id, {
            title,
            done: sub.done,
            position: index,
            assignee: sub.assignee,
          })
        }
      }

      // Progres tugas otomatis mengikuti sub-tugas yang terisi & selesai.
      const filledSubtasks = subtasks.filter((sub) => sub.title.trim())
      const newlyCompletedSubtasks = filledSubtasks.filter((sub) => {
        if (!sub.done) return false
        if (sub.id.startsWith('new-') || sub.id.startsWith('ai-')) return true
        return existingSubtaskDone[sub.id] === false
      }).length

      if (filledSubtasks.length > 0) {
        const doneCount = filledSubtasks.filter((sub) => sub.done).length
        await taskRepo.updateProgress(taskId, (doneCount / filledSubtasks.length) * 100)

        const taskJustCompleted = doneCount === filledSubtasks.length && !wasCompleted
        const earnedXp =
          newlyCompletedSubtasks * XP_REWARDS.subtask +
          (taskJustCompleted ? XP_REWARDS.task : 0)
        if (earnedXp > 0) await awardXp(earnedXp)

        // Reward +XP khusus ketika tugas benar-benar tuntas oleh aksi ini.
        if (taskJustCompleted && earnedXp > 0) {
          const nextUser = useAuthStore.getState().user
          const levelProgress = getLevelProgress(nextUser?.xp ?? 0)
          showReward({
            xp: earnedXp,
            level: levelProgress.level,
            levelPercent: levelProgress.progressPercent,
            streak: getEffectiveStreak(nextUser),
            title: 'Tugas selesai',
          })
        }
      }

      clearDraft()
      toast.success(
        isEditing ? 'Tugas diperbarui' : 'Tugas disimpan',
        isEditing ? `"${taskData.title}" berhasil diperbarui.` : `"${taskData.title}" masuk daftar tugas.`,
      )
      navigate('/tasks')
    } catch {
      toast.error('Gagal menyimpan tugas', 'Periksa data dan coba lagi.')
    } finally {
      setSaving(false)
    }
  }

  const canSave = formData.title.trim().length > 0 && !saving

  const deadlinePreview = useMemo(() => {
    if (!formData.deadline) return null
    const date = new Date(formData.deadline)
    if (Number.isNaN(date.getTime())) return null
    return date
  }, [formData.deadline])

  if (loading) {
    return (
      <div className="flex flex-col min-h-full">
        <ScreenHeader title="Edit Tugas" subtitle="Memuat tugas..." showBack />
        <div className="screen-scroll">
          <Card>
            <div className="space-y-3">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-11 w-full rounded-btn" />
            </div>
          </Card>
          <Card>
            <div className="space-y-3">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-11 w-full rounded-btn" />
              <Skeleton className="h-11 w-full rounded-btn" />
            </div>
          </Card>
          <Card>
            <div className="space-y-3">
              <Skeleton className="h-4 w-28" />
              <SkeletonRow />
              <SkeletonRow />
            </div>
          </Card>
          <p className="sr-only" role="status">
            Memuat detail tugas…
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col min-h-full">
      <ScreenHeader
        title={isEditing ? 'Edit Tugas' : 'Buat Tugas Baru'}
        subtitle="Alur Tugas"
        showBack
        actions={
          <Button variant="ghost" size="icon" onClick={() => navigate('/tasks')} aria-label="Batal">
            <X size={24} />
          </Button>
        }
      />

      <div className="screen-scroll">
        {/* Judul Tugas */}
        <Card>
          <div className="flex items-center gap-2 mb-3">
            <h2 className="text-label font-semibold text-text">Judul Tugas</h2>
            <span className="px-2 py-0.5 text-xs font-medium rounded-chip bg-danger/10 text-danger-strong">Wajib</span>
          </div>
          <Input
            aria-label="Judul tugas"
            value={formData.title}
            onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
            placeholder="Contoh: Membuat laporan praktikum"
            error={errors.title}
            enterKeyHint="next"
            autoFocus
          />
          {!isEditing && formData.title.trim().length > 0 && (
            <p className="mt-2 text-xs text-gray-400 dark:text-gray-500">Draft tersimpan otomatis di perangkat ini.</p>
          )}
          {duplicates.length > 0 && (
            <div className="mt-2 flex items-start gap-2 text-warning-strong" role="status">
              <AlertTriangle size={14} className="mt-0.5 flex-shrink-0" aria-hidden="true" />
              <p className="text-sm">
                Sudah ada tugas dengan judul serupa ({duplicates.length}). Tetap lanjutkan bila ini memang tugas berbeda.
              </p>
            </div>
          )}
          <div className="mt-3">
            <Toggle
              label="Tandai sebagai ujian"
              description="Tugas ujian tampil pada tab Ujian"
              checked={formData.isExam}
              onChange={(checked) => setFormData((prev) => ({ ...prev, isExam: checked }))}
            />
            <div className="mt-3">
              <Toggle
                label="Tugas Kelompok"
                description="Bagi tugas dengan anggota kelompok dan tugaskan tiap langkah"
                checked={formData.isGroupTask}
                onChange={(checked) =>
                  setFormData((prev) => ({
                    ...prev,
                    isGroupTask: checked,
                    // Menonaktifkan mode kelompok membersihkan penugasan langkah.
                    members: checked ? prev.members : [],
                  }))
                }
              />
            </div>
          </div>
        </Card>

        {/* Mata Kuliah */}
        <Card>
          <h2 className="text-label font-semibold text-text mb-3">Mata Kuliah</h2>
          <Select
            label="Pilih Mata Kuliah (opsional)"
            options={courses.map((c) => ({
              value: c.id,
              label: `${c.name} • ${c.lecturer}${c.room && c.room !== '-' ? ` • ${c.room}` : ''}`,
            }))}
            value={formData.courseId}
            onChange={(e) => setFormData((prev) => ({ ...prev, courseId: e.target.value }))}
            placeholder="Tanpa mata kuliah"
            placeholderSelectable
          />
          <button
            type="button"
            onClick={() => setShowQuickCourse((prev) => !prev)}
            className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary"
          >
            <Plus size={14} aria-hidden="true" />
            {showQuickCourse ? 'Tutup form tambah' : 'Tambah mata kuliah baru'}
          </button>

          {/* Anggota kelompok (F-17) — tampil hanya bila mode tugas kelompok aktif. */}
        {formData.isGroupTask && (
          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-label font-semibold text-text flex items-center gap-2">
                <Users className="h-4 w-4 text-primary" aria-hidden="true" />
                Anggota Kelompok
              </h2>
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {formData.members.length} anggota
              </span>
            </div>
            <p className="mb-3 text-sm text-gray-500 dark:text-gray-400">
              Tambahkan anggota untuk menugaskan langkah-langkah tugas ini. Data disimpan lokal
              sebagai fondasi siap-sync (F-17).
            </p>

            {formData.members.length === 0 ? (
              <p className="rounded-card border border-dashed border-gray-200 p-4 text-center text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
                Belum ada anggota. Tambahkan minimal satu agar bisa menugaskan langkah.
              </p>
            ) : (
              <div className="space-y-2">
                {formData.members.map((member, index) => (
                  <div key={member.id} className="flex items-start gap-2">
                    <div className="flex-1 space-y-2">
                      <Input
                        aria-label={`Nama anggota ${index + 1}`}
                        value={member.name}
                        onChange={(event) => updateMember(member.id, { name: event.target.value })}
                        placeholder="Nama anggota"
                      />
                      <Input
                        type="email"
                        aria-label={`Email anggota ${index + 1}`}
                        value={member.email}
                        onChange={(event) => updateMember(member.id, { email: event.target.value })}
                        placeholder="email@kampus.ac.id"
                        error={
                          member.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(member.email.trim())
                            ? 'Format email tidak valid'
                            : undefined
                        }
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => removeMember(member.id)}
                      className="mt-2 p-1 text-gray-400 transition-colors hover:text-danger"
                      aria-label={`Hapus anggota ${member.name || index + 1}`}
                    >
                      <Trash2 className="h-5 w-5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <Button variant="ghost" size="sm" className="mt-3" onClick={addMember}>
              <Plus className="mr-1 h-4 w-4" aria-hidden="true" />
              Tambah Anggota
            </Button>
          </Card>
        )}

        {showQuickCourse && (
            <div className="mt-3 space-y-3 rounded-card border border-gray-200 dark:border-gray-700 p-3">
              <Input
                label="Nama mata kuliah"
                value={quickCourse.name}
                onChange={(e) => setQuickCourse((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="Contoh: Basis Data"
              />
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Dosen"
                  value={quickCourse.lecturer}
                  onChange={(e) => setQuickCourse((prev) => ({ ...prev, lecturer: e.target.value }))}
                  placeholder="Nama dosen"
                />
                <Input
                  label="Ruang"
                  value={quickCourse.room}
                  onChange={(e) => setQuickCourse((prev) => ({ ...prev, room: e.target.value }))}
                  placeholder="A-301"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Select
                  label="Hari"
                  options={['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'].map((label, index) => ({
                    value: String(index),
                    label,
                  }))}
                  value={quickCourse.dayOfWeek}
                  onChange={(e) => setQuickCourse((prev) => ({ ...prev, dayOfWeek: e.target.value }))}
                />
                <Input
                  label="Jam mulai"
                  type="time"
                  value={quickCourse.startTime}
                  onChange={(e) => setQuickCourse((prev) => ({ ...prev, startTime: e.target.value }))}
                />
              </div>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" className="flex-1" onClick={() => setShowQuickCourse(false)}>
                  Batal
                </Button>
                <Button size="sm" className="flex-1" loading={savingCourse} onClick={() => void handleQuickCourseSave()}>
                  Simpan Mata Kuliah
                </Button>
              </div>
            </div>
          )}
        </Card>

        {/* Tenggat Waktu */}
        <Card>
          <h2 className="text-label font-semibold text-text mb-3">Tenggat Waktu</h2>
          <Input
            type="datetime-local"
            aria-label="Tenggat waktu"
            value={formData.deadline}
            onChange={(e) => setFormData((prev) => ({ ...prev, deadline: e.target.value }))}
            error={errors.deadline}
          />
          {deadlinePreview && (
            <p
              className={`text-sm mt-2 ${
                isDueWithin24Hours(deadlinePreview)
                  ? 'text-danger-strong font-medium'
                  : 'text-gray-500 dark:text-gray-400'
              }`}
            >
              {formatDeadlineFull(deadlinePreview)} • {formatRemainingTime(deadlinePreview)}
            </p>
          )}
        </Card>

        {/* Tingkat Prioritas */}
        <Card>
          <h2 className="text-label font-semibold text-text mb-3">Tingkat Prioritas</h2>
          <div className="grid grid-cols-3 gap-2">
            {(['low', 'medium', 'high'] as const).map((priority) => (
              <button
                key={priority}
                type="button"
                onClick={() => setFormData((prev) => ({ ...prev, priority }))}
                className={`
                  p-3 rounded-card border-2 transition-all text-center
                  focus:outline-none focus:ring-2 focus:ring-primary/30
                  ${formData.priority === priority
                    ? priorityStyles[priority].active
                    : 'border-gray-200 dark:border-gray-700 hover:border-primary/50'
                  }
                `}
                aria-pressed={formData.priority === priority}
              >
                <div className="font-medium">{getPriorityLabel(priority)}</div>
                <div className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">{priorityStyles[priority].hint}</div>
              </button>
            ))}
          </div>
        </Card>

        {/* Estimasi Waktu */}
        <Card>
          <h2 className="text-label font-semibold text-text mb-3">Estimasi Waktu</h2>
          <div className="flex flex-wrap gap-2">
            {timeOptions.map((opt) => {
              const active = isCustomEstimate ? opt.value === 'custom' : formData.estimateMin === opt.value
              return (
                <button
                  key={String(opt.value)}
                  type="button"
                  onClick={() =>
                    setFormData((prev) => ({
                      ...prev,
                      estimateMin: opt.value === 'custom' ? (estimateValue || 30) : Number(opt.value),
                    }))
                  }
                  className={`
                    px-3 py-2 rounded-chip border-2 text-sm font-medium transition-all
                    focus:outline-none focus:ring-2 focus:ring-primary/30
                    ${active
                      ? 'border-primary bg-primary/10 text-primary-strong'
                      : 'border-gray-200 dark:border-gray-700 hover:border-primary/50'
                    }
                  `}
                  aria-pressed={active}
                >
                  {opt.label}
                </button>
              )
            })}
          </div>
          {isCustomEstimate && (
            <div className="mt-3 flex items-center gap-2">
              <Input
                type="number"
                min={5}
                step={5}
                aria-label="Estimasi menit kustom"
                placeholder="Masukkan menit"
                value={customMinutes}
                onChange={(e) => setCustomMinutes(e.target.value)}
                error={errors.estimateMin}
                className="w-32"
              />
              <span className="text-sm text-gray-500 dark:text-gray-400">menit</span>
            </div>
          )}
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
            Blok fokus: {estimateValue || 0} menit
            <span className="text-gray-400 dark:text-gray-500"> · rekomendasi slot hadir di Fase 6</span>
          </p>
        </Card>

        {/* Pecah Langkah & Sub-tugas */}
        <Card>
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-label font-semibold text-text">Pecah Langkah & Sub-tugas</h2>
            <span className="px-2 py-0.5 text-xs font-semibold rounded-chip bg-primary/10 text-primary-strong">
              {subtasks.length}
            </span>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">
            Bagi beban kerja menjadi poin yang bisa dikerjakan ({completedSubtasks}/{subtasks.length} selesai)
          </p>
          {/* Pecah dengan AI (F-15) — proxy backend bila dikonfigurasi. */}
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void handleBreakdown()}
              loading={breakingDown}
              aria-label="Pecah tugas otomatis dengan AI"
            >
              <Sparkles className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Pecah dengan AI
            </Button>
            {breakdownSource && (
              <span
                className={`rounded-chip px-2 py-0.5 text-xs font-medium ${
                  breakdownSource === 'ai'
                    ? 'bg-primary/10 text-primary-strong'
                    : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300'
                }`}
              >
                {breakdownSource === 'ai' ? 'Hasil AI (proxy)' : 'Hasil aturan lokal'}
              </span>
            )}
            <p className="text-xs text-gray-400 dark:text-gray-500">
              Langkah ditambahkan ke daftar di bawah — bisa diedit atau dihapus.
            </p>
          </div>
          {subtasks.length === 0 ? (
            <div className="text-center py-6 text-gray-600 dark:text-gray-400">
              Belum ada sub-tugas. Tambahkan untuk memecah tugas besar.
            </div>
          ) : (
            <div className="space-y-2">
              {subtasks.map((sub, index) => (
                <div key={sub.id} className="rounded-card border border-gray-100 p-2 dark:border-gray-800">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 flex-shrink-0 rounded-full bg-gray-100 dark:bg-gray-800 text-xs font-semibold text-gray-500 dark:text-gray-400 flex items-center justify-center">
                      {index + 1}
                    </span>
                    <input
                      type="checkbox"
                      checked={sub.done}
                      onChange={(e) => updateSubtask(sub.id, 'done', e.target.checked)}
                      className="w-5 h-5 rounded border-gray-300 text-primary focus:ring-primary/20"
                      aria-label={`Tandai langkah ${index + 1} selesai`}
                    />
                    <input
                      type="text"
                      value={sub.title}
                      onChange={(e) => updateSubtask(sub.id, 'title', e.target.value)}
                      placeholder={`Langkah ${index + 1}`}
                      className="flex-1 input-field py-2"
                      aria-label={`Judul langkah ${index + 1}`}
                    />
                    <button
                      type="button"
                      onClick={() => removeSubtask(sub.id)}
                      className="text-gray-400 hover:text-danger transition-colors p-1"
                      aria-label={`Hapus langkah ${index + 1}`}
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Penugasan anggota (F-17) — hanya untuk tugas kelompok. */}
                  {formData.isGroupTask && (
                    <div className="mt-2 pl-8">
                      <Select
                        aria-label={`Pilih anggota untuk langkah ${index + 1}`}
                        options={[
                          { value: '', label: 'Belum ditugaskan' },
                          ...assignableMembers.map((member) => ({
                            value: member.id,
                            label: member.email ? `${member.name} · ${member.email}` : member.name,
                          })),
                        ]}
                        value={sub.assignee ?? ''}
                        onChange={(event) =>
                          updateSubtask(sub.id, 'assignee', event.target.value || undefined)
                        }
                      />
                      <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">
                        Ditugaskan ke: {assigneeLabel(sub.assignee)}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
          <Button variant="ghost" size="sm" className="mt-3" onClick={addSubtask}>
            <Plus className="w-4 h-4 mr-1" /> Tambah Langkah
          </Button>
        </Card>

        {/* Alarm Pengingat */}
        <Card>
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <h2 className="text-label font-semibold text-text">Alarm Pengingat</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                Dapatkan notifikasi saat waktunya mulai mengerjakan
              </p>
            </div>
            <Toggle
              checked={formData.reminderEnabled}
              onChange={(checked) => setFormData((prev) => ({ ...prev, reminderEnabled: checked }))}
              aria-label="Atur alarm pengingat"
            />
          </div>
          {formData.reminderEnabled && (
            <div className="mt-3">
              <Input
                type="datetime-local"
                label="Waktu mulai mengerjakan (opsional)"
                aria-label="Waktu mulai mengerjakan"
                value={formData.scheduledStart}
                onChange={(e) => setFormData((prev) => ({ ...prev, scheduledStart: e.target.value }))}
              />
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                Alarm akademik akan dijadwalkan dari waktu ini (Fase 5).
              </p>
            </div>
          )}
        </Card>

        {/* Sticky CTA */}
        <div className="sticky bottom-0 bg-surface/95 backdrop-blur-sm border-t border-gray-100 dark:border-gray-800 px-4 pt-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] -mx-4">
          <Button
            onClick={() => void handleSave()}
            className="w-full"
            size="lg"
            loading={saving}
            disabled={!canSave}
          >
            {saving ? null : <Check className="w-5 h-5 mr-2" />}
            {isEditing ? 'Perbarui Tugas' : 'Simpan Tugas'}
          </Button>
          {!canSave && !saving && (
            <p className="text-xs text-center text-gray-400 dark:text-gray-500 mt-2">
              Isi judul tugas terlebih dahulu untuk menyimpan.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}