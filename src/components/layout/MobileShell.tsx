import { type ReactNode } from 'react'
import { cn } from '../../lib/utils'
import { Outlet } from 'react-router-dom'
import { BottomNav } from './BottomNav'
import { SafeAreaProvider } from './SafeAreaProvider'
import { AlarmScheduler } from '@/features/alarm/AlarmScheduler'
import { ReminderScheduler } from '@/features/alarm/ReminderScheduler'

interface MobileShellProps {
  children?: ReactNode
  hideNav?: boolean
}

export function MobileShell({ children, hideNav = false }: MobileShellProps) {
  const shellStyles = cn(
    'min-h-screen bg-[var(--color-bg)] text-[var(--color-text)]',
    'max-w-[480px] mx-auto relative',
    'overflow-hidden'
  )

  return (
    <SafeAreaProvider>
      <div className={shellStyles}>
        <div className="flex flex-col min-h-screen">
          <main id="app-scroll" className="flex-1 overflow-y-auto">
            {children || <Outlet />}
          </main>
          {!hideNav && <BottomNav />}
        </div>
        {/* Penjadwal alarm akademik (banner fallback + notifikasi in-app). */}
        <AlarmScheduler />
        {/* Penjadwal pengingat tenggat bertingkat H-3/H-1/H-0 (F-12). */}
        <ReminderScheduler />
      </div>
    </SafeAreaProvider>
  )
}