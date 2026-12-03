import type { ReactNode } from 'react'
import { Award, Check, Flame, Zap } from 'lucide-react'
import { Card, ProgressBar } from '../../../components/ui'
import type { LevelProgress } from '../../../lib/gamification'

interface BentoStatsProps {
  tasksCompleted: number
  streak: number
  focusEfficiency: number
  xp: number
  levelProgress: LevelProgress
}

interface StatCardProps {
  icon: ReactNode
  iconClassName: string
  value: string
  label: string
  hint?: string
}

function StatCard({ icon, iconClassName, value, label, hint }: StatCardProps) {
  return (
    <Card className="flex min-h-[7.5rem] flex-col justify-between p-4">
      <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${iconClassName}`}>
        {icon}
      </div>
      <div className="mt-3">
        <p className="text-2xl font-bold leading-tight text-text">{value}</p>
        <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">{label}</p>
        {hint && <p className="mt-0.5 text-xs text-gray-400 dark:text-gray-500">{hint}</p>}
      </div>
    </Card>
  )
}

/** Bento 2×2 ringkasan produktivitas: tugas, streak, efisiensi, dan poin studi. */
export function BentoStats({
  tasksCompleted,
  streak,
  focusEfficiency,
  xp,
  levelProgress,
}: BentoStatsProps) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <StatCard
        icon={<Check className="h-5 w-5 text-success-strong" aria-hidden="true" />}
        iconClassName="bg-success/10"
        value={String(tasksCompleted)}
        label="Tugas Selesai"
        hint="Sepanjang waktu"
      />

      <StatCard
        icon={<Flame className="h-5 w-5 text-warning-strong" aria-hidden="true" />}
        iconClassName="bg-warning/10"
        value={String(streak)}
        label="Streak Saat Ini"
        hint="Hari beruntun"
      />

      <StatCard
        icon={<Zap className="h-5 w-5 text-primary-strong" aria-hidden="true" />}
        iconClassName="bg-primary/10"
        value={`${focusEfficiency}%`}
        label="Efisiensi Fokus"
        hint="Durasi selesai vs total"
      />

      <Card className="flex min-h-[7.5rem] flex-col justify-between p-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-container">
          <Award className="h-5 w-5 text-primary-strong" aria-hidden="true" />
        </div>
        <div className="mt-3">
          <p className="text-2xl font-bold leading-tight text-text">
            {xp.toLocaleString('id-ID')} XP
          </p>
          <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">Poin Studi</p>
          <p className="mt-0.5 text-xs text-gray-400 dark:text-gray-500">
            Level {levelProgress.level} Scholar · {levelProgress.remainingXp} XP lagi
          </p>
          <ProgressBar
            className="mt-2"
            value={levelProgress.xpIntoLevel}
            max={levelProgress.xpForNextLevel}
            size="sm"
            variant="primary"
            aria-label={`Progres XP menuju Level ${levelProgress.level + 1}`}
          />
          <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">
            {levelProgress.progressPercent.toFixed(0)}% ke Level {levelProgress.level + 1}
          </p>
        </div>
      </Card>
    </div>
  )
}
