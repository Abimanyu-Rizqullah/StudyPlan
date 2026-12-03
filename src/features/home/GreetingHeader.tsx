import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../../components/ui'
import { useAuthStore, useSettingsStore } from '../../state'
import { ROUTES } from '../../constants/routes'
import { Bell, Inbox, Moon, Sun } from 'lucide-react'

export interface LocalNotification {
  id: string
  title: string
  body: string
  /** Tautan tujuan saat notifikasi diketuk (detail tugas). */
  url?: string
}

interface GreetingHeaderProps {
  notifications: LocalNotification[]
  /** Jumlah notifikasi yang belum dibuka — tampil sebagai badge pada lonceng. */
  unreadCount?: number
  /** Dipanggil saat popover dibuka agar notifikasi ditandai sudah dilihat. */
  onNotificationsOpen?: () => void
}

function greetingForHour(hour: number): { greeting: string; subtext: string } {
  if (hour < 10) return { greeting: 'Selamat pagi', subtext: 'Siap menaklukkan hari ini?' }
  if (hour < 15) return { greeting: 'Selamat siang', subtext: 'Jaga fokusmu, hari masih panjang!' }
  if (hour < 18) return { greeting: 'Selamat sore', subtext: 'Hampir selesai! Semangat terus!' }
  return { greeting: 'Selamat malam', subtext: 'Waktunya istirahat. Besok kita lanjut!' }
}

/**
 * Header beranda: sapaan dinamis sesuai waktu + nama pengguna, subteks
 * penyemangat, tombol notifikasi (popover daftar notifikasi lokal + empty
 * state), toggle tema yang sinkron dengan settingsStore, dan avatar profil
 * dengan badge status online.
 */
export function GreetingHeader({ notifications, unreadCount, onNotificationsOpen }: GreetingHeaderProps) {
  const { user } = useAuthStore()
  const { effectiveTheme, toggleTheme } = useSettingsStore()
  const [now, setNow] = useState(() => new Date())
  const [notifOpen, setNotifOpen] = useState(false)
  const popoverRef = useRef<HTMLDivElement>(null)

  // Sapaan diperbarui tiap menit agar selalu sesuai waktu berjalan.
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60_000)
    return () => window.clearInterval(id)
  }, [])

  // Tutup popover notifikasi saat klik di luar.
  useEffect(() => {
    if (!notifOpen) return
    const onDown = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setNotifOpen(false)
      }
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [notifOpen])

  const { greeting, subtext } = greetingForHour(now.getHours())
  const firstName = user?.name?.split(' ')[0] || 'Mahasiswa'
  const initial = (user?.name?.trim()?.[0] ?? 'M').toUpperCase()

  return (
    <header className="sticky top-0 z-30 bg-surface/95 backdrop-blur-sm border-b border-gray-100 dark:border-gray-800 px-4 pt-4 pb-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex-1 min-w-0 space-y-1">
          <h1 className="text-heading font-bold text-text truncate">
            {greeting}, {firstName}
          </h1>
          <p className="text-metadata text-gray-500 dark:text-gray-400 truncate">{subtext}</p>
        </div>

        <div className="flex items-center gap-1 flex-shrink-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            aria-label={effectiveTheme === 'dark' ? 'Beralih ke tema terang' : 'Beralih ke tema gelap'}
          >
            {effectiveTheme === 'dark' ? <Sun size={22} /> : <Moon size={22} />}
          </Button>

          <div className="relative" ref={popoverRef}>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                setNotifOpen((open) => {
                  if (!open) onNotificationsOpen?.()
                  return !open
                })
              }}
              aria-label={
                unreadCount && unreadCount > 0
                  ? `Notifikasi, ${unreadCount} belum dibaca`
                  : 'Notifikasi'
              }
              aria-expanded={notifOpen}
            >
              <Bell size={22} />
            </Button>
            {unreadCount !== undefined && unreadCount > 0 ? (
              <span className="absolute -top-0.5 right-0 min-w-[18px] h-[18px] px-1 rounded-full bg-danger text-[10px] font-bold text-white flex items-center justify-center">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            ) : notifications.length > 0 ? (
              <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-danger" aria-hidden="true" />
            ) : null}
            {notifOpen && (
              <div
                className="absolute right-0 top-full mt-2 w-80 max-w-[85vw] bg-surface rounded-card-lg shadow-[0_8px_24px_rgba(26,27,38,0.16)] border border-gray-100 dark:border-gray-800 animate-slide-up z-40 overflow-hidden"
                role="dialog"
                aria-label="Daftar notifikasi"
              >
                <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-800">
                  <p className="text-label font-semibold text-text">Notifikasi</p>
                </div>
                <div className="max-h-72 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-8 px-4 text-center">
                      <div className="w-14 h-14 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-gray-400 mb-3">
                        <Inbox size={24} aria-hidden="true" />
                      </div>
                      <p className="text-label font-medium text-text">Belum ada notifikasi</p>
                      <p className="text-metadata text-gray-500 dark:text-gray-400 mt-1">
                        Pengingat tenggat dan alarm akan muncul di sini.
                      </p>
                    </div>
                  ) : (
                    <ul className="divide-y divide-gray-100 dark:divide-gray-800">
                      {notifications.map((n) => {
                        const content = (
                          <>
                            <p className="text-sm font-medium text-text">{n.title}</p>
                            <p className="text-metadata text-gray-500 dark:text-gray-400 mt-0.5">{n.body}</p>
                          </>
                        )
                        return (
                          <li key={n.id}>
                            {n.url ? (
                              <Link
                                to={n.url}
                                onClick={() => setNotifOpen(false)}
                                className="block px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-800/60 transition-colors"
                              >
                                {content}
                              </Link>
                            ) : (
                              <div className="px-4 py-3">{content}</div>
                            )}
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </div>

          <Link to={ROUTES.profile} aria-label="Buka profil" className="relative ml-1">
            <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden">
              {user?.avatar ? (
                <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
              ) : (
                <span className="text-sm font-bold text-primary-strong" aria-hidden="true">
                  {initial}
                </span>
              )}
            </div>
            <span
              className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-success border-2 border-surface"
              title="Online"
            />
          </Link>
        </div>
      </div>
    </header>
  )
}
