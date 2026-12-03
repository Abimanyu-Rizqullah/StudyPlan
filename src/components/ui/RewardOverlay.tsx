import { Flame, Sparkles, X } from 'lucide-react'
import { useUIStore } from '../../state'
import { ProgressBar } from './ProgressBar'

/**
 * Overlay reward "+XP" (Fase 9): tampil saat tugas atau sesi fokus selesai,
 * menampilkan XP yang didapat, progres level Scholar, dan streak harian.
 * Ditutup otomatis, bisa juga diketuk untuk menutup lebih awal.
 */
export function RewardOverlay() {
  const reward = useUIStore((state) => state.reward)
  const hideReward = useUIStore((state) => state.hideReward)

  if (!reward) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="status"
      aria-live="polite"
      aria-label={`Reward ${reward.xp} XP`}
    >
      <button
        type="button"
        onClick={hideReward}
        aria-label="Tutup reward"
        className="absolute inset-0 bg-slate-950/30 backdrop-blur-[2px]"
      />

      <div className="relative w-full max-w-xs animate-reward-pop rounded-card-lg bg-surface p-6 text-center shadow-card">
        <button
          type="button"
          onClick={hideReward}
          aria-label="Tutup"
          className="absolute right-2 top-2 rounded-full p-1 text-gray-400 transition-colors hover:text-text"
        >
          <X size={16} />
        </button>

        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary-strong">
          <Sparkles className="h-7 w-7" aria-hidden="true" />
        </div>

        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{reward.title}</p>
        <p className="mt-1 text-4xl font-bold text-primary-strong">+{reward.xp} XP</p>

        <div className="mt-4 text-left">
          <div className="mb-1 flex items-center justify-between text-sm">
            <span className="font-medium text-text">Level {reward.level}</span>
            <span className="text-gray-500 dark:text-gray-400">{Math.round(reward.levelPercent)}%</span>
          </div>
          <ProgressBar value={reward.levelPercent} max={100} size="sm" />
        </div>

        <p className="mt-3 flex items-center justify-center gap-1.5 text-sm text-success-strong">
          <Flame className="h-4 w-4" aria-hidden="true" />
          Streak {reward.streak} hari
        </p>
      </div>
    </div>
  )
}

export default RewardOverlay