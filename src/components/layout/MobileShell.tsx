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
  // Tinggi shell harus TEPAT satu viewport, bukan `min-h-screen`. Kalau hanya
  // `min-height`, container ikut membesar mengikuti konten sehingga `main`
  // (`flex-1`) menjadi setinggi konten dan `overflow-y-auto`-nya tidak pernah
  // aktif — scroll pun jatuh ke dokumen/jendela browser. `h-full` mengambil
  // sisa tinggi dari SafeAreaProvider (`h-dvh`, inset sudah dikurangi).
  const shellStyles = cn(
    'h-full bg-[var(--color-bg)] text-[var(--color-text)]',
    'max-w-[480px] mx-auto relative',
    'overflow-hidden'
  )

  return (
    <SafeAreaProvider>
      <div className={shellStyles}>
        <div className="flex h-full flex-col">
          <main id="app-scroll" className="min-h-0 flex-1 overflow-y-auto">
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