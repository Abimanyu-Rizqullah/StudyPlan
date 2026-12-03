import { useNavigate } from 'react-router-dom'
import { AlertTriangle, Clock, MapPin, Pencil, Repeat, User } from 'lucide-react'
import { Chip } from '../../components/ui'
import { cn } from '../../lib/utils'
import type { AgendaItem } from './agenda'
import type { Course, Task } from '../../types'

/** Border kiri: biru = kelas, indigo = praktikum/lab, emerald = seminar, merah = tenggat. */
const courseBorder: Record<Course['colorToken'], string> = {
  blue: 'border-primary',
  indigo: 'border-indigo-400',
  emerald: 'border-success',
  red: 'border-danger',
}

const courseTypeLabel: Record<Course['colorToken'], string> = {
  blue: 'Kelas',
  indigo: 'Praktikum',
  emerald: 'Seminar',
  red: 'Tenggat Tugas',
}

const courseChipClass: Record<Course['colorToken'], string> = {
  blue: 'chip-primary',
  indigo: 'chip-indigo',
  emerald: 'chip-success',
  red: 'chip-danger',
}

const priorityLabel: Record<Task['priority'], string> = {
  high: 'tinggi',
  medium: 'sedang',
  low: 'rendah',
}

interface ScheduleCardProps {
  item: AgendaItem
  onEditClass?: (course: Course) => void
}

/**
 * Kartu agenda satu slot waktu: baris jam + badge tipe, judul mata kuliah,
 * metadata (jam, ruang, dosen), dengan indikator border kiri berwarna.
 * Kartu tenggat tugas berwarna merah dan menuju detail tugas saat diketuk.
 */
export function ScheduleCard({ item, onEditClass }: ScheduleCardProps) {
  if (item.kind === 'task') return <TaskDeadlineCard task={item.task} time={item.time} />
  return <ClassAgendaCard course={item.course} onEditClass={onEditClass} />
}

function ClassAgendaCard({ course, onEditClass }: { course: Course; onEditClass?: (course: Course) => void }) {
  const clickable = Boolean(onEditClass)

  return (
    <button
      type="button"
      onClick={clickable ? () => onEditClass?.(course) : undefined}
      disabled={!clickable}
      className={cn(
        'w-full text-left bg-surface rounded-card shadow-soft border-l-4 p-3',
        courseBorder[course.colorToken],
        clickable && 'transition-all duration-100 active:scale-[0.98]',
        clickable && 'focus:outline-none focus:ring-2 focus:ring-primary/30',
      )}
    >
      <div className="flex flex-wrap items-center gap-2 mb-1">
        <Chip className={courseChipClass[course.colorToken]} size="sm">
          {course.startTime} - {course.endTime}
        </Chip>
        <span className="text-xs font-medium text-gray-500 dark:text-gray-400">{courseTypeLabel[course.colorToken]}</span>
        {course.recurring ? (
          <span className="flex items-center gap-1 text-xs text-gray-400 dark:text-gray-500">
            <Repeat size={11} aria-hidden="true" />
            Mingguan
          </span>
        ) : (
          <span className="text-xs text-gray-400 dark:text-gray-500">Sekali</span>
        )}
        {clickable && (
          <span className="ml-auto flex items-center gap-1 text-xs text-gray-400 dark:text-gray-500">
            <Pencil size={11} aria-hidden="true" />
            Edit
          </span>
        )}
      </div>

      <h3 className="text-label font-bold text-text break-words">{course.name}</h3>

      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-sm text-gray-500 dark:text-gray-400">
        <span className="flex items-center gap-1.5">
          <Clock size={12} aria-hidden="true" /> {course.startTime} - {course.endTime}
        </span>
        <span className="flex items-center gap-1.5">
          <MapPin size={12} aria-hidden="true" /> Ruang: {course.room}
        </span>
        <span className="flex items-center gap-1.5">
          <User size={12} aria-hidden="true" /> {course.lecturer}
        </span>
      </div>
    </button>
  )
}

function TaskDeadlineCard({ task, time }: { task: Task; time: string }) {
  const navigate = useNavigate()

  return (
    <button
      type="button"
      onClick={() => navigate(`/tasks/${task.id}`)}
      className="w-full text-left bg-surface rounded-card shadow-soft border-l-4 border-danger p-3
        transition-all duration-100 active:scale-[0.98]
        focus:outline-none focus:ring-2 focus:ring-danger/30"
    >
      <div className="flex flex-wrap items-center gap-2 mb-1">
        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-chip chip-danger">
          <AlertTriangle size={11} aria-hidden="true" />
          Tenggat
        </span>
        <span className="text-xs font-medium text-gray-500 dark:text-gray-400">{time}</span>
      </div>

      <h3 className="text-label font-bold text-text break-words">{task.title}</h3>

      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-sm text-gray-500 dark:text-gray-400">
        <span className="flex items-center gap-1.5">
          <Clock size={12} aria-hidden="true" /> Tenggat {time}
        </span>
        <span>
          {task.status === 'completed' ? 'Selesai' : 'Belum selesai'} • Prioritas {priorityLabel[task.priority]}
        </span>
      </div>
    </button>
  )
}