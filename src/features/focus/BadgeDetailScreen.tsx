import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { ScreenHeader } from '@/components/layout'
import { Card, Chip, ProgressBar } from '@/components/ui'
import { ROUTES } from '@/constants/routes'
import { focusRepo, taskRepo } from '@/data/repositories'
import { BADGE_DEFINITIONS, getBadgeState, type BadgeState } from '@/lib/gamification'
import { Award } from 'lucide-react'

export function BadgeDetailScreen() {
  const { id = '' } = useParams()
  const definition = Object.values(BADGE_DEFINITIONS).find((item) => item.id === id)
  const [badge, setBadge] = useState<BadgeState | null>(null)

  useEffect(() => {
    let cancelled = false

    Promise.all([focusRepo.getAll(), taskRepo.getAll()]).then(([sessions, tasks]) => {
      if (cancelled) return
      setBadge(getBadgeState(id, sessions, tasks) ?? null)
    })

    return () => {
      cancelled = true
    }
  }, [id])

  const visibleProgress = badge ? Math.min(badge.progress, badge.target) : 0
  const unlocked = badge?.unlocked ?? false

  return (
    <div className="flex min-h-screen flex-col">
      <ScreenHeader
        title="Detail Lencana"
        subtitle="Pencapaian belajar"
        showBack
        backPath={ROUTES.focus}
      />

      <div className="screen-scroll">
        <Card className="text-center">
          <div className="mx-auto mb-4 flex h-24 w-24 items-center justify-center rounded-3xl bg-primary/10 text-5xl">
            {definition?.icon ?? <Award className="h-12 w-12 text-primary" />}
          </div>

          {badge && (
            <div className="mb-2 flex justify-center">
              <Chip variant={unlocked ? 'success' : 'neutral'} size="sm">
                {unlocked ? 'Terbuka' : 'Terkunci'}
              </Chip>
            </div>
          )}

          <h2 className="text-heading font-bold text-text">{definition?.name ?? 'Lencana'}</h2>
          <p className="mx-auto mt-2 max-w-xs text-label leading-relaxed text-gray-600 dark:text-gray-300">
            {definition?.description ?? 'Detail lencana ini akan tersedia pada iterasi berikutnya.'}
          </p>

          {badge && (
            <>
              <div className="mt-6">
                <ProgressBar
                  value={visibleProgress}
                  max={badge.target}
                  size="md"
                  variant={unlocked ? 'success' : 'primary'}
                  aria-label={`Progres lencana ${badge.name}`}
                />
                <div className="mt-1 flex justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>{visibleProgress} tercapai</span>
                  <span>{badge.target} dibutuhkan</span>
                </div>
              </div>
              <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">{badge.requirement}</p>
            </>
          )}
        </Card>
      </div>
    </div>
  )
}
