import { Link, useLocation } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { ROUTES } from '@/constants/routes'
import { Home, Calendar, CheckSquare, Target, User } from 'lucide-react'

const navItems = [
  { path: ROUTES.home, label: 'Beranda', icon: Home },
  { path: ROUTES.calendar, label: 'Kalender', icon: Calendar },
  { path: ROUTES.tasks, label: 'Tugas', icon: CheckSquare },
  { path: ROUTES.focus, label: 'Fokus', icon: Target },
  { path: ROUTES.profile, label: 'Profil', icon: User },
] as const

export function BottomNav() {
  const location = useLocation()

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 mx-auto max-w-[480px] border-t border-gray-100 bg-surface/95 backdrop-blur-sm safe-bottom dark:border-gray-800"
      aria-label="Navigasi utama"
    >
      <div className="flex h-[75px]">
        {navItems.map((item) => {
          const isActive =
            location.pathname === item.path ||
            (item.path !== ROUTES.home && location.pathname.startsWith(item.path))
          const Icon = item.icon

          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                'group relative flex flex-1 flex-col items-center justify-center gap-1 transition-colors duration-200',
                'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 rounded-xl',
                isActive ? 'text-primary-strong' : 'text-gray-500 dark:text-gray-400',
              )}
              aria-current={isActive ? 'page' : undefined}
              aria-label={item.label}
            >
              <span
                className={cn(
                  'flex h-8 w-14 items-center justify-center rounded-full transition-colors duration-200',
                  isActive && 'bg-primary/10',
                )}
              >
                <Icon className="h-6 w-6" size={24} aria-hidden="true" strokeWidth={isActive ? 2.5 : 2} />
              </span>
              <span
                className={cn(
                  'text-[10px] leading-none',
                  isActive ? 'font-semibold text-primary-strong' : 'font-medium',
                )}
              >
                {item.label}
              </span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
