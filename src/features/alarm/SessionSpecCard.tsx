import { Card, Chip } from '../../components/ui'
import { COPY } from '../../constants/copy'
import { Flame, Target, Zap } from 'lucide-react'
import type { Task } from '../../types'

const priorityChipVariant = (priority: Task['priority']): 'success' | 'warning' | 'danger' => {
  switch (priority) {
    case 'high': return 'danger'
    case 'medium': return 'warning'
    case 'low': return 'success'
  }
}

const priorityLabel = (priority: Task['priority']): string => {
  switch (priority) {
    case 'high': return COPY.task.priority.high
    case 'medium': return COPY.task.priority.medium
    case 'low': return COPY.task.priority.low
  }
}

interface SessionSpecCardProps {
  task: Task | null
  /** Label mata kuliah (mis. "CS-302 • Basis Data"). */
  courseLabel: string
  streak: number
  /** Target blok fokus harian (dari settings.cycles). */
  targetBlocks: number
}

/**
 * Kartu spesifikasi sesi alarm (F-05): mata kuliah + estimasi waktu,
 * badge prioritas, judul tugas, deskripsi motivasi streak, serta footer
 * streak aktif & target blok fokus.
 */
export function SessionSpecCard({ task, courseLabel, streak, targetBlocks }: SessionSpecCardProps) {
  if (!task) {
    return (
      <Card className="w-full max-w-md mx-auto">
        <div className="text-center py-4">
          <p className="text-heading font-bold text-text">{COPY.alarm.emptyTitle}</p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">{COPY.alarm.emptyDescription}</p>
        </div>
      </Card>
    )
  }

  return (
    <Card className="w-full max-w-md mx-auto">
      <div className="flex items-center justify-between gap-2 mb-3">
        <span className="px-2 py-1 bg-primary/10 text-primary-strong text-xs rounded-chip font-medium">
          {courseLabel} • {COPY.alarm.estimate.replace('{minutes}', String(task.estimateMin))}
        </span>
        <Chip variant={priorityChipVariant(task.priority)} size="sm">
          {priorityLabel(task.priority)}
        </Chip>
      </div>

      <h3 className="text-heading font-bold text-text mb-2">{COPY.alarm.timeToStart}: {task.title}</h3>
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
        Singkirkan distraksi dan masuk ke zona fokus.{' '}
        {streak > 0
          ? `Streak belajar ${streak}-harimu dipertaruhkan!`
          : 'Selesaikan sesi fokus untuk memulai streak belajarmu!'}
      </p>

      <div className="flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
        <span className="flex items-center gap-1">
          <Flame className="w-4 h-4 text-warning-strong" aria-hidden="true" />
          {streak} {COPY.alarm.streakActive}
        </span>
        <span className="flex items-center gap-1">
          <Target className="w-4 h-4 text-primary-strong" aria-hidden="true" />
          {COPY.alarm.targetBlocks.replace('{count}', String(targetBlocks))}
        </span>
        <span className="flex items-center gap-1">
          <Zap className="w-4 h-4 text-primary-strong" aria-hidden="true" />
          {task.estimateMin} menit
        </span>
      </div>
    </Card>
  )
}

export default SessionSpecCard