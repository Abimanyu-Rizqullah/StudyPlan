import { courseOccursOn } from '../../data/courseSchedule'
import type { Course, Task } from '../../types'

/**
 * Mesin rekomendasi waktu pengerjaan (F-07 dasar).
 *
 * Menerima definisi kuliah + daftar tugas, lalu mencari slot kosong di dalam
 * jam aktif (default 07.00–22.00) yang tidak bentrok dengan jam kuliah maupun
 * tugas yang sudah dijadwalkan. Estimasi tugas dipecah menjadi blok maksimal
 * `maxBlockMin` menit, diurutkan berdasarkan prioritas (Tinggi > Sedang > Rendah)
 * lalu kedekatan deadline, dengan buffer minimal sebelum tenggat.
 *
 * Catatan performa: komputasi murni (tanpa I/O) sehingga bisa dipindah ke Web
 * Worker bila dataset membesar; UI mengandalkannya via `useMemo`.
 */

/** Slot waktu kosong (ISO lokal, s/d). */
export interface TimeGap {
  start: string
  end: string
  durationMin: number
}

/** Slot kosong internal, dinyatakan dalam menit sejak tengah hari. */
interface MinuteGap {
  start: number
  end: number
}

/** Blok pengerjaan tugas yang direkomendasikan. */
export interface ScheduleBlock {
  taskId: string
  taskTitle: string
  priority: Task['priority']
  /** Estimasi total tugas (menit). */
  estimateMin: number
  /** Durasi blok ini (menit), maksimal `maxBlockMin`. */
  durationMin: number
  start: string
  end: string
  /** Alasan rekomendasi (Bahasa Indonesia). */
  reason: string
  /** Blok lanjutan dari tugas yang dipecah menjadi beberapa sesi. */
  continuation: boolean
}

/** Beban satu hari: jam kuliah + jam estimasi tugas yang harus dikerjakan. */
export interface DayLoad {
  /** Kunci tanggal lokal `yyyy-MM-dd`. */
  date: string
  courseHours: number
  taskHours: number
  totalHours: number
  thresholdHours: number
  overloaded: boolean
}

/** Saran pemindahan tugas dari hari padat ke hari lebih luang. */
export interface RescheduleSuggestion {
  taskId: string
  taskTitle: string
  /** Hari asal tugas (kunci tanggal). */
  fromDate: string
  /** Hari tujuan (kunci tanggal). */
  toDate: string
  /** scheduledStart baru (ISO). */
  newStart: string
  reason: string
}

/**
 * Pratinjau Smart Load Balancing (F-09): saran pemindahan tugas beserta
 * beban harian sebelum & sesudah diterapkan. Dipakai dialog pratinjau agar
 * pengguna melihat dampaknya sebelum menekan "Terapkan".
 */
export interface LoadBalancingPreview {
  /** Tugas yang diusulkan dipindah (deadline longgar → hari luang). */
  suggestions: RescheduleSuggestion[]
  /** Beban harian saat ini (referensi). */
  before: DayLoad[]
  /** Beban harian bila seluruh saran diterapkan. */
  after: DayLoad[]
  /** Ambang beban yang dipakai. */
  thresholdHours: number
  /** Total menit yang akan dipindahkan. */
  movedMin: number
}

/** Bentrok antara rentang waktu yang diusulkan dengan kuliah/tugas lain. */
export interface ConflictInfo {
  type: 'course' | 'task'
  label: string
  start: string
  end: string
}

export interface GapFinderOptions {
  /** Berapa hari ke depan yang direncanakan (default 7). */
  horizonDays?: number
  /** Jam mulai jam aktif (default 7 → 07.00). */
  activeStartHour?: number
  /** Jam akhir jam aktif (default 22 → 22.00). */
  activeEndHour?: number
  /** Durasi maksimum satu blok pengerjaan (default 120 menit). */
  maxBlockMin?: number
  /** Buffer minimal selesai sebelum tenggat (default 120 menit). */
  bufferMin?: number
  /** Istirahat opsional antar blok (default 15 menit). */
  breakMin?: number
  /** Ambang beban harian di luar kuliah (default 4 jam). */
  workloadThresholdHours?: number
  /** Waktu acuan (default sekarang) — memudahkan pengujian. */
  now?: Date
}

export interface ConflictOptions extends GapFinderOptions {
  /** Abaikan tugas ini saat menghitung bentrok (mode edit). */
  excludeTaskId?: string
}

export interface GapFinderResult {
  /** Blok rekomendasi terurut waktu. */
  blocks: ScheduleBlock[]
  /** Beban harian untuk seluruh horizon. */
  dailyLoads: DayLoad[]
  /** Hari yang melebihi ambang beban. */
  overloadedDays: DayLoad[]
  /** Tugas yang tidak kebagian slot sebelum tenggat. */
  unplannedTaskIds: string[]
  /** Total menit yang berhasil direncanakan. */
  totalPlannedMin: number
}

interface BusyInterval {
  startMin: number
  endMin: number
  label: string
}

const MINUTES_PER_DAY = 24 * 60
const ROUND_STEP_MIN = 5
const MIN_CHUNK_MIN = 15
/** Ambang beban harian default bila pengaturan belum tersedia. */
const DEFAULT_WORKLOAD_THRESHOLD_HOURS = 4

const PRIORITY_WEIGHT: Record<Task['priority'], number> = { high: 0, medium: 1, low: 2 }
const PRIORITY_LABEL: Record<Task['priority'], string> = {
  high: 'Prioritas tinggi',
  medium: 'Prioritas sedang',
  low: 'Prioritas rendah',
}

function resolveOptions(options: GapFinderOptions = {}): Required<Omit<GapFinderOptions, 'now'>> & { now: Date } {
  const now = options.now ? new Date(options.now) : new Date()
  return {
    horizonDays: Math.max(1, options.horizonDays ?? 7),
    activeStartHour: clampHour(options.activeStartHour ?? 7),
    activeEndHour: clampHour(options.activeEndHour ?? 22),
    maxBlockMin: Math.max(15, options.maxBlockMin ?? 120),
    bufferMin: Math.max(0, options.bufferMin ?? 120),
    breakMin: Math.max(0, options.breakMin ?? 15),
    workloadThresholdHours: Math.max(1, options.workloadThresholdHours ?? 4),
    now,
  }
}

function clampHour(value: number): number {
  if (!Number.isFinite(value)) return 7
  return Math.max(0, Math.min(23, Math.round(value)))
}

/* ---------- Util waktu lokal ---------- */

function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

function dayKeyOf(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/** Kunci tanggal lokal `yyyy-MM-dd` (dipakai UI untuk grouping). */
export function dayKey(date: Date | string): string {
  return dayKeyOf(typeof date === 'string' ? new Date(date) : date)
}

function minutesOfDay(date: Date): number {
  return date.getHours() * 60 + date.getMinutes()
}

function parseHM(value: string): number {
  const parts = value.split(':')
  const hours = Number(parts[0])
  const minutes = Number(parts[1])
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return 0
  return Math.max(0, Math.min(MINUTES_PER_DAY, hours * 60 + minutes))
}

function formatHM(minutes: number): string {
  const safe = Math.max(0, Math.min(MINUTES_PER_DAY - 1, Math.round(minutes)))
  const hours = String(Math.floor(safe / 60)).padStart(2, '0')
  const mins = String(safe % 60).padStart(2, '0')
  return `${hours}.${mins}`
}

function atMinutes(day: Date, minutes: number): Date {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, Math.round(minutes))
}

function roundUpTo(value: number, step: number): number {
  return Math.ceil(value / step) * step
}

function roundHours(hours: number): number {
  return Math.round(hours * 10) / 10
}

/** Hari "kerja" tugas: saat dijadwalkan bila ada, otherwise jatuh tempo. */
function workDayOf(task: Task): Date {
  if (task.scheduledStart) {
    const scheduled = new Date(task.scheduledStart)
    if (!Number.isNaN(scheduled.getTime())) return scheduled
  }
  return new Date(task.deadline)
}

/** Tugas yang masih perlu dikerjakan. */
function pendingTasks(tasks: Task[]): Task[] {
  return tasks.filter((task) => task.status !== 'completed')
}

/* ---------- Operasi interval (menit dalam sehari) ---------- */

function mergeIntervals(intervals: BusyInterval[]): BusyInterval[] {
  if (intervals.length <= 1) return [...intervals]
  const sorted = [...intervals].sort((a, b) => a.startMin - b.startMin)
  const merged: BusyInterval[] = []
  for (const interval of sorted) {
    const last = merged[merged.length - 1]
    if (last && interval.startMin <= last.endMin) {
      last.endMin = Math.max(last.endMin, interval.endMin)
      if (interval.label && interval.label !== last.label) last.label = `${last.label} / ${interval.label}`
      continue
    }
    merged.push({ ...interval })
  }
  return merged
}

/** Sisa jam aktif setelah dikurangi interval sibuk (dalam menit). */
function complement(intervals: BusyInterval[], fromMin: number, toMin: number): MinuteGap[] {
  const merged = mergeIntervals(intervals)
  const gaps: MinuteGap[] = []
  let cursor = fromMin
  for (const interval of merged) {
    if (interval.endMin <= fromMin) continue
    if (interval.startMin >= toMin) break
    if (interval.startMin > cursor) gaps.push({ start: cursor, end: interval.startMin })
    cursor = Math.max(cursor, interval.endMin)
    if (cursor >= toMin) break
  }
  if (cursor < toMin) gaps.push({ start: cursor, end: toMin })
  return gaps
}

function overlaps(startA: Date, endA: Date, startB: Date, endB: Date): boolean {
  return startA < endB && startB < endA
}

/* ---------- Peta sibuk per hari ---------- */

type BusyMap = Map<string, BusyInterval[]>

function ensureDay(map: BusyMap, key: string): BusyInterval[] {
  const existing = map.get(key)
  if (existing) return existing
  const created: BusyInterval[] = []
  map.set(key, created)
  return created
}

/** Kumpulkan jam kuliah + tugas yang sudah dijadwalkan untuk seluruh horizon. */
function buildBusyMap(courses: Course[], tasks: Task[], days: Date[], busy: BusyMap): void {
  for (const day of days) {
    const key = dayKeyOf(day)
    for (const course of courses) {
      if (!courseOccursOn(course, day)) continue
      const startMin = parseHM(course.startTime)
      const endMin = parseHM(course.endTime)
      if (endMin <= startMin) continue
      ensureDay(busy, key).push({ startMin, endMin, label: `Kelas ${course.name}` })
    }
  }
  for (const task of tasks) {
    if (!task.scheduledStart) continue
    const start = new Date(task.scheduledStart)
    if (Number.isNaN(start.getTime())) continue
    ensureDay(busy, dayKeyOf(start)).push({
      startMin: minutesOfDay(start),
      endMin: minutesOfDay(start) + task.estimateMin,
      label: task.title,
    })
  }
}

/* ---------- Alasan rekomendasi ---------- */

function buildReason(
  task: Task,
  day: Date,
  blockEndMin: number,
  courses: Course[],
  continuation: boolean,
): string {
  const parts: string[] = []
  if (continuation) parts.push('Lanjutan')

  const deadline = new Date(task.deadline)
  const dayDiff = Math.round(
    (startOfLocalDay(deadline).getTime() - startOfLocalDay(day).getTime()) / 86_400_000,
  )
  if (task.priority === 'high') parts.push(PRIORITY_LABEL.high)
  if (dayDiff <= 0) parts.push('Deadline hari ini')
  else if (dayDiff === 1) parts.push('Deadline besok')
  else parts.push(`Deadline ${dayDiff} hari lagi`)

  const nextClass = courses
    .filter((course) => courseOccursOn(course, day) && parseHM(course.startTime) >= blockEndMin)
    .sort((a, b) => parseHM(a.startTime) - parseHM(b.startTime))[0]
  if (nextClass) parts.push(`Kelas terdekat ${nextClass.startTime.replace(':', '.')}`)

  if (parts.length === 0) parts.push('Slot kosong setelah jam kuliah')
  return parts.join(' · ')
}

/* ---------- Perencanaan blok ---------- */

interface PlanCandidate {
  task: Task
  remainingMin: number
}

function pickCandidate(
  candidates: PlanCandidate[],
  dayKey: string,
  bufferMin: number,
): PlanCandidate | null {
  let best: PlanCandidate | null = null
  for (const candidate of candidates) {
    const deadline = new Date(candidate.task.deadline)
    // Batas selesai = tenggat - buffer; harus tetap pada/mendatang hari ini.
    const limit = new Date(deadline.getTime() - bufferMin * 60_000)
    if (dayKeyOf(limit) < dayKey) continue
    if (!best) {
      best = candidate
      continue
    }
    const bestWeight = PRIORITY_WEIGHT[best.task.priority]
    const weight = PRIORITY_WEIGHT[candidate.task.priority]
    if (weight < bestWeight) {
      best = candidate
      continue
    }
    if (weight === bestWeight && deadline.getTime() < new Date(best.task.deadline).getTime()) {
      best = candidate
    }
  }
  return best
}

interface PlanPassOptions {
  courses: Course[]
  days: Date[]
  now: Date
  activeStartMin: number
  activeEndMin: number
  maxBlockMin: number
  breakMin: number
  bufferMin: number
}

/** Jalankan satu lintasan penjadwalan; `bufferMin` bisa 0 untuk lintasan fallback. */
function runPass(
  candidates: PlanCandidate[],
  busy: BusyMap,
  options: PlanPassOptions,
): ScheduleBlock[] {
  const blocks: ScheduleBlock[] = []
  if (candidates.length === 0) return blocks

  for (const day of options.days) {
    const key = dayKeyOf(day)
    const activeStart = options.activeStartMin
    const activeEnd = options.activeEndMin
    if (activeEnd <= activeStart) continue

    let freeGaps = complement(busy.get(key) ?? [], activeStart, activeEnd)

    // Lewati slot yang sudah lewat untuk hari ini (butuh jeda 15 menit).
    if (key === dayKeyOf(options.now)) {
      const earliest = roundUpTo(minutesOfDay(options.now) + 15, ROUND_STEP_MIN)
      freeGaps = freeGaps
        .map((gap) => ({ start: Math.max(gap.start, earliest), end: gap.end }))
        .filter((gap) => gap.end - gap.start >= MIN_CHUNK_MIN)
    }

    for (const gap of freeGaps) {
      let cursor = gap.start
      while (cursor + MIN_CHUNK_MIN <= gap.end) {
        const candidate = pickCandidate(candidates, key, options.bufferMin)
        if (!candidate) break

        const deadline = new Date(candidate.task.deadline)
        const limit = new Date(deadline.getTime() - options.bufferMin * 60_000)
        const sameDayLimit = dayKeyOf(limit) === key ? minutesOfDay(limit) : Number.POSITIVE_INFINITY
        const hardEnd = Math.min(gap.end, sameDayLimit)
        const chunk = Math.min(candidate.remainingMin, options.maxBlockMin, hardEnd - cursor)
        if (chunk < MIN_CHUNK_MIN) break

        const start = atMinutes(day, cursor)
        const end = atMinutes(day, cursor + chunk)
        const isContinuation = candidate.remainingMin < candidate.task.estimateMin
        blocks.push({
          taskId: candidate.task.id,
          taskTitle: candidate.task.title,
          priority: candidate.task.priority,
          estimateMin: candidate.task.estimateMin,
          durationMin: chunk,
          start: start.toISOString(),
          end: end.toISOString(),
          reason: buildReason(candidate.task, day, cursor + chunk, options.courses, isContinuation),
          continuation: isContinuation,
        })

        candidate.remainingMin -= chunk
        ensureDay(busy, key).push({ startMin: cursor, endMin: cursor + chunk, label: candidate.task.title })
        cursor = roundUpTo(cursor + chunk + options.breakMin, ROUND_STEP_MIN)
      }
    }
  }

  return blocks
}

/* ---------- API publik ---------- */

/**
 * Cari slot rekomendasi pengerjaan tugas dalam horizon hari ke depan.
 * Kelas & tugas yang sudah dijadwalkan diperlakukan sebagai waktu sibuk.
 */
export function findAvailableGaps(
  courses: Course[],
  tasks: Task[],
  options: GapFinderOptions = {},
): GapFinderResult {
  const opts = resolveOptions(options)
  const activeStartMin = opts.activeStartHour * 60
  const activeEndMin = opts.activeEndHour * 60

  const days: Date[] = []
  const today = startOfLocalDay(opts.now)
  for (let index = 0; index < opts.horizonDays; index += 1) {
    days.push(addDays(today, index))
  }

  const busy: BusyMap = new Map()
  buildBusyMap(courses, tasks, days, busy)

  const candidates: PlanCandidate[] = pendingTasks(tasks)
    .filter((task) => !task.scheduledStart)
    .map((task) => ({ task, remainingMin: task.estimateMin }))
    .filter((candidate) => candidate.remainingMin > 0)

  // Lintasan 1: dengan buffer sebelum tenggat. Lintasan 2 (buffer 0) hanya
  // menyelamatkan tugas yang masih kegentingan bila tidak ada slot longgar.
  const passOne = runPass(candidates, busy, {
    courses,
    days,
    now: opts.now,
    activeStartMin,
    activeEndMin,
    maxBlockMin: opts.maxBlockMin,
    breakMin: opts.breakMin,
    bufferMin: opts.bufferMin,
  })

  const leftovers = candidates.filter((candidate) => candidate.remainingMin > 0)
  const passTwo = runPass(leftovers, busy, {
    courses,
    days,
    now: opts.now,
    activeStartMin,
    activeEndMin,
    maxBlockMin: opts.maxBlockMin,
    breakMin: opts.breakMin,
    bufferMin: 0,
  })

  const blocks = [...passOne, ...passTwo].sort(
    (a, b) => new Date(a.start).getTime() - new Date(b.start).getTime(),
  )
  const dailyLoads = computeDailyLoads(courses, tasks, options)

  return {
    blocks,
    dailyLoads,
    overloadedDays: dailyLoads.filter((load) => load.overloaded),
    unplannedTaskIds: candidates.filter((candidate) => candidate.remainingMin > 0).map((candidate) => candidate.task.id),
    totalPlannedMin: blocks.reduce((sum, block) => sum + block.durationMin, 0),
  }
}

/**
 * Beban harian = jam kuliah + jam estimasi tugas yang harus dikerjakan hari itu
 * (hari dijadwalkan bila ada, otherwise hari jatuh tempo).
 */
export function computeDailyLoads(
  courses: Course[],
  tasks: Task[],
  options: GapFinderOptions = {},
): DayLoad[] {
  const opts = resolveOptions(options)
  const days: Date[] = []
  const today = startOfLocalDay(opts.now)
  for (let index = 0; index < opts.horizonDays; index += 1) {
    days.push(addDays(today, index))
  }

  const pending = pendingTasks(tasks)
  return days.map((day) => {
    const key = dayKeyOf(day)

    const courseHours = courses
      .filter((course) => courseOccursOn(course, day))
      .reduce((sum, course) => sum + (parseHM(course.endTime) - parseHM(course.startTime)) / 60, 0)

    const taskHours = pending
      .filter((task) => dayKeyOf(workDayOf(task)) === key)
      .reduce((sum, task) => sum + task.estimateMin / 60, 0)

    const totalHours = courseHours + taskHours
    return {
      date: key,
      courseHours: roundHours(courseHours),
      taskHours: roundHours(taskHours),
      totalHours: roundHours(totalHours),
      thresholdHours: opts.workloadThresholdHours,
      overloaded: totalHours > opts.workloadThresholdHours,
    }
  })
}

/**
 * Rekomendasi penyesuaian beban (dasar F-09): pindahkan tugas dengan deadline
 * longgar dari hari padat ke hari yang masih punya ruang di bawah ambang.
 */
export function suggestLoadBalancing(
  courses: Course[],
  tasks: Task[],
  options: GapFinderOptions = {},
): RescheduleSuggestion[] {
  const opts = resolveOptions(options)
  const days: Date[] = []
  const today = startOfLocalDay(opts.now)
  for (let index = 0; index < opts.horizonDays; index += 1) {
    days.push(addDays(today, index))
  }
  if (days.length === 0) return []

  const activeStartMin = opts.activeStartHour * 60
  const activeEndMin = opts.activeEndHour * 60

  const pending = pendingTasks(tasks)
  const workingLoads = computeDailyLoads(courses, tasks, options)
  const busy: BusyMap = new Map()
  buildBusyMap(courses, tasks, days, busy)

  const suggestions: RescheduleSuggestion[] = []
  const overloadedDays = [...workingLoads]
    .filter((load) => load.overloaded)
    .sort((a, b) => b.totalHours - a.totalHours)

  for (const day of overloadedDays) {
    // Kandidat dipindah: deadline paling longgar dulu, lalu prioritas terendah.
    const movable = pending
      .filter((task) => dayKeyOf(workDayOf(task)) === day.date)
      .sort((a, b) => new Date(b.deadline).getTime() - new Date(a.deadline).getTime())
      .sort((a, b) => PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority])

    for (const task of movable) {
      const taskHours = roundHours(task.estimateMin / 60)
      if (day.taskHours - taskHours < 0) continue

      // Hari tujuan: paling luang, belum melewati ambang, dan masih layak sebelum tenggat.
      const targets = [...workingLoads]
        .filter((load) => load.date !== day.date)
        .filter((load) => roundHours(load.totalHours + taskHours) <= load.thresholdHours)
        .sort((a, b) => a.totalHours - b.totalHours)

      const deadline = new Date(task.deadline)
      const deadlineLimit = new Date(deadline.getTime() - opts.bufferMin * 60_000)

      let placed: { date: string; startMin: number } | null = null
      for (const target of targets) {
        if (target.date > dayKeyOf(deadlineLimit)) continue

        const gaps = complement(busy.get(target.date) ?? [], activeStartMin, activeEndMin)
        const isToday = target.date === dayKeyOf(opts.now)
        const earliest = isToday
          ? roundUpTo(minutesOfDay(opts.now) + 15, ROUND_STEP_MIN)
          : activeStartMin

        for (const gap of gaps) {
          const startMin = Math.max(gap.start, earliest)
          // Batas selesai: akhir slot, atau tenggat - buffer bila jatuh di hari yang sama.
          const limitMin = target.date === dayKeyOf(deadlineLimit) ? minutesOfDay(deadlineLimit) : gap.end
          const boundedEnd = Math.min(gap.end, limitMin)
          if (boundedEnd - startMin < task.estimateMin) continue
          placed = { date: target.date, startMin }
          break
        }
        if (placed) break
      }
      if (!placed) continue

      const targetDay = days.find((candidate) => dayKeyOf(candidate) === placed.date)
      if (!targetDay) continue
      const movedStart = atMinutes(targetDay, placed.startMin)

      const targetLoad = workingLoads.find((load) => load.date === placed.date)

      suggestions.push({
        taskId: task.id,
        taskTitle: task.title,
        fromDate: day.date,
        toDate: placed.date,
        newStart: movedStart.toISOString(),
        reason: `Pindah ke ${formatDayLabel(placed.date)} • beban jadi ${roundHours(
          (targetLoad?.totalHours ?? 0) + taskHours,
        )} jam (ambang ${targetLoad?.thresholdHours ?? opts.workloadThresholdHours} jam)`,
      })

      // Perbarui salinan beban & interval sibuk agar saran berikutnya konsisten.
      const fromLoad = workingLoads.find((load) => load.date === day.date)
      if (fromLoad) fromLoad.taskHours = roundHours(Math.max(0, fromLoad.taskHours - taskHours))
      if (targetLoad) targetLoad.taskHours = roundHours(targetLoad.taskHours + taskHours)
      for (const load of workingLoads) {
        load.totalHours = roundHours(load.courseHours + load.taskHours)
        load.overloaded = load.totalHours > load.thresholdHours
      }
      ensureDay(busy, placed.date).push({
        startMin: placed.startMin,
        endMin: placed.startMin + task.estimateMin,
        label: task.title,
      })
      // Tugas yang sudah punya jadwal juga punya interval sibuk di hari asal — bersihkan.
      const fromIntervals = busy.get(day.date)
      if (fromIntervals && task.scheduledStart) {
        const scheduled = new Date(task.scheduledStart)
        const index = fromIntervals.findIndex(
          (interval) => interval.label === task.title && interval.startMin === minutesOfDay(scheduled),
        )
        if (index >= 0) fromIntervals.splice(index, 1)
      }
    }
  }

  return suggestions
}

/**
 * Pratinjau Smart Load Balancing (F-09). Beban "sesudah" disimulasikan dengan
 * menggeser `scheduledStart` tugas yang dipindahkan, lalu menghitung ulang
 * `computeDailyLoads` — sehingga angka pratinjau sama dengan hasil nyata.
 */
export function previewLoadBalancing(
  courses: Course[],
  tasks: Task[],
  options: GapFinderOptions = {},
): LoadBalancingPreview {
  const suggestions = suggestLoadBalancing(courses, tasks, options)
  const before = computeDailyLoads(courses, tasks, options)
  const thresholdHours =
    options.workloadThresholdHours ?? before[0]?.thresholdHours ?? DEFAULT_WORKLOAD_THRESHOLD_HOURS

  const movedStartByTask = new Map(suggestions.map((item) => [item.taskId, item.newStart]))
  const simulated: Task[] = tasks.map((task) => {
    const newStart = movedStartByTask.get(task.id)
    return newStart ? { ...task, scheduledStart: newStart } : task
  })
  const after = computeDailyLoads(courses, simulated, options)

  return {
    suggestions,
    before,
    after,
    thresholdHours,
    movedMin: suggestions.reduce(
      (sum, suggestion) => sum + (tasks.find((task) => task.id === suggestion.taskId)?.estimateMin ?? 0),
      0,
    ),
  }
}

function formatDayLabel(dateKey: string): string {
  const [year, month, day] = dateKey.split('-').map(Number)
  if (!year || !month || !day) return dateKey
  const date = new Date(year, month - 1, day)
  return date.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' })
}

/**
 * Cek bentrok sebuah rentang waktu terhadap jam kuliah dan tugas lain yang
 * sudah dijadwalkan (dipakai editor slot manual).
 */
export function findConflicts(
  startISO: string,
  endISO: string,
  courses: Course[],
  tasks: Task[],
  options: ConflictOptions = {},
): ConflictInfo[] {
  const start = new Date(startISO)
  const end = new Date(endISO)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) return []

  const conflicts: ConflictInfo[] = []
  const day = startOfLocalDay(start)

  for (const course of courses) {
    if (!courseOccursOn(course, day)) continue
    const courseStart = atMinutes(day, parseHM(course.startTime))
    const courseEnd = atMinutes(day, parseHM(course.endTime))
    if (courseEnd <= courseStart) continue
    if (overlaps(start, end, courseStart, courseEnd)) {
      conflicts.push({
        type: 'course',
        label: `Kelas ${course.name} (${course.startTime.replace(':', '.')}–${course.endTime.replace(':', '.')})`,
        start: courseStart.toISOString(),
        end: courseEnd.toISOString(),
      })
    }
  }

  for (const task of tasks) {
    if (task.status === 'completed' || !task.scheduledStart) continue
    if (options.excludeTaskId && task.id === options.excludeTaskId) continue
    const taskStart = new Date(task.scheduledStart)
    if (Number.isNaN(taskStart.getTime())) continue
    const taskEnd = new Date(taskStart.getTime() + task.estimateMin * 60_000)
    if (overlaps(start, end, taskStart, taskEnd)) {
      conflicts.push({
        type: 'task',
        label: `Tugas "${task.title}" (${formatHM(minutesOfDay(taskStart))}–${formatHM(minutesOfDay(taskEnd))})`,
        start: taskStart.toISOString(),
        end: taskEnd.toISOString(),
      })
    }
  }

  return conflicts
}