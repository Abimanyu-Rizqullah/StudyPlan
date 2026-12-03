import { Link } from 'react-router-dom'
import { Card, Chip, ProgressBar } from '../../components/ui'
import type { Task } from '../../types'
import { ROUTES } from '../../constants/routes'
import { getPriorityLabel } from '../../lib/utils'
import { ChevronRight, Clock } from 'lucide-react'

type ChipVariant = 'primary' | 'success' | 'warning' | 'danger' | 'neutral'

function priorityChipVariant(priority: Task['priority']): ChipVariant {
  switch (priority) {
    case 'high':
      return 'danger'
    case 'medium':
      return 'warning'
    case 'low':
      return 'success'
    default:
      return 'primary'
  }
}

function deadlineInfo(deadline: Date, now: Date): { text: string; urgent: boolean } {
  const diffMs = deadline.getTime() - now.getTime()
  const overdue = diffMs <= 0
  const lessThan24h = diffMs > 0 && diffMs < 24 * 60 * 60 * 1000
  const sameDay = deadline.toDateString() === now.toDateString()
  const tomorrow = new Date(now)
  tomorrow.setDate(now.getDate() + 1)
  const isTomorrow = deadline.toDateString() === tomorrow.toDateString()
  const time = deadline.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })

  let text: string
  if (overdue) text = 'Tenggat telah lewat'
  else if (sameDay) text = `Hari ini, ${time}`
  else if (isTomorrow) text = `Besok, ${time}`
  else {
    const days = Math.floor(diffMs / (24 * 60 * 60 * 1000))
    text = `Tenggat ${days} hari lagi`
  }
  return { text, urgent: overdue || lessThan24h }
}

interface TaskMiniCardProps {
  task: Task
  courseName?: string
  subtaskProgress?: { done: number; total: number }
  now: Date
}

/**
 * Kartu ringkas satu tugas (F-04 UI): label mata kuliah, judul, badge
 * prioritas, baris tenggat (merah bila < 24 jam), progres sub-tugas bila ada,
 * dan navigasi ke /tasks/:id saat diklik.
 */
export function TaskMiniCard({ task, courseName, subtaskProgress, now }: TaskMiniCardProps) {
  const deadline = new Date(task.deadline)
  const { text, urgent } = deadlineInfo(deadline, now)

  return (
    <Link to={ROUTES.taskDetail(task.id)} className="block">
      <Card className="p-3 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
        <div className="flex items-start gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className="text-metadata font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 truncate">
                {courseName ?? 'Tanpa mata kuliah'}
              </span>
              {task.isExam && (
                <Chip variant="danger" size="sm">
                  Ujian
                </Chip>
              )}
            </div>

            <h3 className="text-label font-semibold text-text truncate">{task.title}</h3>

            <div className="flex items-center gap-2 mt-1.5 flex-wrap">
              <Chip variant={priorityChipVariant(task.priority)} size="sm">
                {getPriorityLabel(task.priority)}
              </Chip>
              <span
                className={`text-xs flex items-center gap-1 ${
                  urgent ? 'text-danger-strong font-semibold' : 'text-gray-500 dark:text-gray-400'
                }`}
              >
                <Clock size={12} aria-hidden="true" /> {text}
              </span>
            </div>

            {subtaskProgress && subtaskProgress.total > 0 && (
              <div className="mt-2 flex items-center gap-2">
                <ProgressBar
                  value={subtaskProgress.done}
                  max={subtaskProgress.total}
                  variant="success"
                  size="sm"
                  className="flex-1"
                  aria-label="Progres sub-tugas"
                />
                <span className="text-metadata text-gray-500 dark:text-gray-400 whitespace-nowrap">
                  {subtaskProgress.done}/{subtaskProgress.total} selesai
                </span>
              </div>
            )}
          </div>

          <ChevronRight size={20} className="text-gray-400 flex-shrink-0" aria-hidden="true" />
        </div>
      </Card>
    </Link>
  )
}
