import { Card, ProgressBar } from '../../components/ui'
import { useAuthStore } from '../../state'
import { getEffectiveStreak, getLevelProgress } from '../../lib/gamification'
import { Flame, Trophy } from 'lucide-react'

/**
 * Widget gamifikasi Beranda (F-10 UI): poin XP, streak harian, dan progress
 * level. Nilai diturunkan dari sumber logika yang sama dengan hub Fokus agar
 * XP, level, dan streak selalu konsisten setelah sesi/tugas diselesaikan.
 */
export function GamificationWidget() {
  const { user } = useAuthStore()
  const xp = user?.xp ?? 0
  const streak = getEffectiveStreak(user)
  const levelProgress = getLevelProgress(xp)

  return (
    <Card className="bg-gradient-to-r from-primary/10 to-primary-container p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-2xl bg-primary/10">
            <Trophy size={20} className="text-primary-strong" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-metadata font-semibold uppercase tracking-wide text-primary-strong">
              Poin Kamu
            </p>
            <p className="text-xl font-bold leading-6 text-text">
              {xp.toLocaleString('id-ID')} XP
            </p>
          </div>
        </div>

        <div className="flex flex-shrink-0 items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-warning/10">
            <Flame size={20} className="text-warning-strong" aria-hidden="true" />
          </div>
          <div>
            <p className="text-metadata font-semibold uppercase tracking-wide text-warning-strong">
              Streak
            </p>
            <p className="text-xl font-bold leading-6 text-text">Streak {streak} Hari!</p>
          </div>
        </div>
      </div>

      <div className="mt-4">
        <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
          <span className="font-semibold text-text">Level {levelProgress.level} Scholar</span>
          <span className="text-right text-gray-500 dark:text-gray-400">
            {levelProgress.remainingXp.toLocaleString('id-ID')} XP menuju Level{' '}
            {levelProgress.level + 1}
          </span>
        </div>
        <ProgressBar
          value={levelProgress.xpIntoLevel}
          max={levelProgress.xpForNextLevel}
          variant="primary"
          size="md"
          aria-label={`Progres menuju Level ${levelProgress.level + 1}`}
        />
        <p className="mt-1.5 text-right text-metadata text-gray-500 dark:text-gray-400">
          {levelProgress.progressPercent.toFixed(0)}%
        </p>
      </div>
    </Card>
  )
}
