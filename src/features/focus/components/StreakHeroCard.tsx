import { Flame } from 'lucide-react'
import { Card, Chip, ProgressBar } from '../../../components/ui'

interface StreakHeroCardProps {
  streak: number
  todayBlocks: number
  targetBlocks: number
}

/**
 * Kartu utama hub Fokus: angka streak besar, status berlangsung, dan target
 * blok fokus harian. Streak dibaca dari aturan Asia/Jakarta yang sama dengan
 * gamifikasi lainnya.
 */
export function StreakHeroCard({ streak, todayBlocks, targetBlocks }: StreakHeroCardProps) {
  const isActive = streak > 0
  const progress = targetBlocks > 0 ? Math.min((todayBlocks / targetBlocks) * 100, 100) : 0

  return (
    <Card className="relative overflow-hidden bg-gradient-to-br from-primary/15 via-primary-container/30 to-transparent p-5">
      <div className="pointer-events-none absolute -right-6 -top-8 h-28 w-28 rounded-full bg-primary/20 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-10 left-10 h-24 w-24 rounded-full bg-warning/10 blur-2xl" />

      <div className="relative z-10">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Chip variant={isActive ? 'success' : 'neutral'} size="sm">
              {isActive ? 'Streak Aktif' : 'Streak Belum Dimulai'}
            </Chip>

            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-5xl font-bold leading-none text-text">{streak}</span>
              <span className="text-heading font-semibold text-gray-600 dark:text-gray-400">Hari</span>
            </div>

            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
              {isActive
                ? 'Pertahankan ritme belajarmu dengan satu sesi fokus setiap hari.'
                : 'Selesaikan satu sesi fokus untuk memulai streak belajarmu.'}
            </p>
          </div>

          <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl bg-warning/10">
            <Flame className="h-7 w-7 text-warning-strong" aria-hidden="true" />
          </div>
        </div>

        <div className="mt-5 rounded-2xl bg-surface/70 p-3 backdrop-blur-sm dark:bg-gray-900/20">
          <div className="mb-2 flex items-center justify-between gap-2 text-sm">
            <span className="font-medium text-text">Target blok fokus hari ini</span>
            <span className="font-semibold text-primary-strong">
              {todayBlocks}/{targetBlocks}
            </span>
          </div>
          <ProgressBar
            value={Math.min(todayBlocks, targetBlocks)}
            max={targetBlocks}
            size="md"
            variant={todayBlocks >= targetBlocks ? 'success' : 'primary'}
            aria-label={`Target blok fokus hari ini ${todayBlocks} dari ${targetBlocks}`}
          />
          <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
            {todayBlocks >= targetBlocks
              ? 'Target hari ini tercapai. Luar biasa!'
              : `${Math.max(0, targetBlocks - todayBlocks)} blok fokus lagi menuju target.`}
          </p>
          <span className="sr-only">{progress.toFixed(0)}% dari target blok fokus</span>
        </div>
      </div>
    </Card>
  )
}
