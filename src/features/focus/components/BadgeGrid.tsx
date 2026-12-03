import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { Card, Chip, ProgressBar } from '../../../components/ui'
import type { BadgeState } from '../../../lib/gamification'
import { ROUTES } from '../../../constants/routes'

interface BadgeGridProps {
  badges: BadgeState[]
}

/** Grid 4 lencana dengan status terbuka/terkunci dan progres kecil. */
export function BadgeGrid({ badges }: BadgeGridProps) {
  return (
    <Card>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-label font-semibold text-text">Lencana &amp; Hadiah</h2>
        <ChevronRight className="h-5 w-5 text-gray-400" aria-hidden="true" />
      </div>

      <div className="grid grid-cols-2 gap-3">
        {badges.map((badge) => {
          const visibleProgress = Math.min(badge.progress, badge.target)
          return (
            <Link key={badge.id} to={ROUTES.badgeDetail(badge.id)} className="block">
              <div
                className={`h-full rounded-card border p-3 transition-colors ${
                  badge.unlocked
                    ? 'border-primary/20 bg-primary/5'
                    : 'border-dashed border-gray-300 bg-gray-50/60 dark:border-gray-700 dark:bg-gray-900/20'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className={`text-3xl ${badge.unlocked ? '' : 'opacity-60 grayscale'}`} aria-hidden="true">
                    {badge.icon}
                  </span>
                  <Chip variant={badge.unlocked ? 'success' : 'neutral'} size="sm">
                    {badge.unlocked ? 'Terbuka' : 'Terkunci'}
                  </Chip>
                </div>

                <h3 className="mt-2 text-sm font-semibold leading-snug text-text">{badge.name}</h3>

                <div className="mt-2">
                  <ProgressBar
                    value={visibleProgress}
                    max={badge.target}
                    size="sm"
                    variant={badge.unlocked ? 'success' : 'primary'}
                    aria-label={`Progres lencana ${badge.name}`}
                  />
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {badge.unlocked ? 'Hadiah terbuka' : `Progres ${visibleProgress}/${badge.target}`}
                  </p>
                </div>
              </div>
            </Link>
          )
        })}
      </div>
    </Card>
  )
}
