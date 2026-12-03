import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { RewardOverlay, ToastContainer } from '@/components/ui'
import { SyncDialog } from '@/features/settings/SyncDialog'

function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
    // MobileShell memakai kontainer scroll internal, bukan scroll halaman.
    document.querySelectorAll<HTMLElement>('#app-scroll').forEach((element) => {
      element.scrollTop = 0
    })
  }, [pathname])

  return null
}

export function Layout() {
  const { pathname } = useLocation()

  return (
    <>
      <ScrollToTop />
      {/* Transisi halaman singkat (≤250ms) saat rute berubah. */}
      <div key={pathname} className="animate-fade-in">
        <Outlet />
      </div>
      <ToastContainer />
      <RewardOverlay />
      {/* Dialog sinkronisasi Google Classroom (dipakai Kalender & Integrasi). */}
      <SyncDialog />
    </>
  )
}
