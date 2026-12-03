import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button, Card } from '../../components/ui'
import { courseRepo } from '../../data/repositories'
import type { Course } from '../../types'
import { ROUTES } from '../../constants/routes'
import { Calendar, ChevronRight, Clock, MapPin, MoreVertical, User } from 'lucide-react'

interface NextCourse {
  course: Course
  start: Date
}

const WEEKDAYS_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']

function toStartOn(date: Date, time: string): Date {
  const [h, m] = time.split(':').map(Number)
  const d = new Date(date)
  d.setHours(h ?? 0, m ?? 0, 0, 0)
  return d
}

/** Kelas terdekat berikutnya (hari ini, atau hari berikutnya hingga 7 hari ke depan). */
async function findNextCourse(now: Date): Promise<NextCourse | null> {
  for (let i = 0; i < 7; i++) {
    const day = new Date(now)
    day.setDate(now.getDate() + i)
    const courses = await courseRepo.getByDate(day)
    const candidates = courses
      .map((course) => ({ course, start: toStartOn(day, course.startTime) }))
      .filter((c) => c.start.getTime() > now.getTime())
      .sort((a, b) => a.start.getTime() - b.start.getTime())
    if (candidates.length > 0) return candidates[0]
  }
  return null
}

function formatCountdown(diffMs: number): string {
  const totalMin = Math.max(0, Math.floor(diffMs / 60_000))
  const days = Math.floor(totalMin / 1440)
  const hours = Math.floor((totalMin % 1440) / 60)
  const mins = totalMin % 60
  if (days > 0) return `${days} hari ${hours} jam ${mins} menit`
  if (hours > 0) return `${hours} jam ${mins} menit`
  return `${mins} menit`
}

/**
 * Kartu hero jadwal hari ini (F-03): kelas terdekat berikutnya dari courseRepo
 * dengan chip hitung mundur real-time (update tiap 30 detik, dijeda otomatis
 * saat `document.visibilityState === 'hidden'`), judul kelas, jam, ruang,
 * dosen, tombol opsi, dan tautan "Lihat semua" ke /calendar.
 */
export function TodayScheduleHeroCard() {
  const navigate = useNavigate()
  const [next, setNext] = useState<NextCourse | null>(null)
  const [loading, setLoading] = useState(true)
  const [menuOpen, setMenuOpen] = useState(false)
  const [now, setNow] = useState(() => new Date())
  const menuRef = useRef<HTMLDivElement>(null)

  // Muat kelas terdekat berikutnya saat komponen dimuat.
  useEffect(() => {
    let cancelled = false
    findNextCourse(new Date())
      .then((result) => {
        if (cancelled) return
        setNext(result)
      })
      .catch((error) => {
        if (cancelled) return
        console.error('[StudyPlan] Gagal memuat jadwal terdekat.', error)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Hitung mundur real-time tiap 30 detik; interval dihentikan saat tab hidden
  // dan dijalankan lagi saat tab aktif kembali (hemat baterai).
  useEffect(() => {
    const tick = () => setNow(new Date())
    let id = 0
    const start = () => {
      id = window.setInterval(tick, 30_000)
    }
    const stop = () => window.clearInterval(id)

    if (document.visibilityState === 'visible') {
      tick()
      start()
    } else {
      stop()
    }

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        tick()
        start()
      } else {
        stop()
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  // Tutup menu opsi saat klik di luar.
  useEffect(() => {
    if (!menuOpen) return
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [menuOpen])

  const diffMs = next ? next.start.getTime() - now.getTime() : 0
  const isOngoing = next
    ? now.getTime() >= next.start.getTime() &&
      now.getTime() < toStartOn(next.start, next.course.endTime).getTime()
    : false
  const chipLabel = !next
    ? ''
    : isOngoing
      ? 'SEDANG BERLANGSUNG'
      : `MULAI DALAM ${formatCountdown(diffMs).toUpperCase()}`
  const isToday = next ? next.start.toDateString() === now.toDateString() : false
  const dayLabel = next ? (isToday ? 'Hari ini' : WEEKDAYS_ID[next.start.getDay()]) : ''

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-heading font-bold text-text">Jadwal Hari Ini</h2>
        <Link to={ROUTES.calendar} className="text-sm text-primary font-medium flex items-center gap-1">
          Lihat semua <ChevronRight size={14} aria-hidden="true" />
        </Link>
      </div>

      {loading ? (
        <Card className="p-5">
          <div className="h-24 animate-pulse rounded-card bg-gray-100 dark:bg-gray-800" />
        </Card>
      ) : next ? (
        <Card className="border-l-4 border-primary">
          <div className="flex items-start justify-between gap-2 mb-2">
            <span
              className={`px-2 py-1 text-xs rounded-chip font-semibold ${
                isOngoing ? 'bg-success/10 text-success-strong' : 'bg-primary/10 text-primary-strong'
              }`}
            >
              {chipLabel}
            </span>
            <div className="relative" ref={menuRef}>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setMenuOpen((o) => !o)}
                aria-label="Opsi jadwal"
                aria-expanded={menuOpen}
              >
                <MoreVertical size={18} />
              </Button>
              {menuOpen && (
                <div className="absolute right-0 top-full mt-1 w-44 bg-surface rounded-card shadow-[0_8px_24px_rgba(26,27,38,0.16)] border border-gray-100 dark:border-gray-800 z-20 overflow-hidden animate-slide-up">
                  <button
                    type="button"
                    className="w-full text-left px-4 py-2.5 text-sm text-text hover:bg-gray-50 dark:hover:bg-gray-800"
                    onClick={() => {
                      setMenuOpen(false)
                      navigate(ROUTES.calendar)
                    }}
                  >
                    Lihat di Kalender
                  </button>
                </div>
              )}
            </div>
          </div>

          <h3 className="text-heading font-bold text-text">{next.course.name}</h3>
          <p className="text-metadata text-gray-500 dark:text-gray-400 mt-0.5">{dayLabel}</p>

          <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-3 text-sm text-gray-500 dark:text-gray-400">
            <span className="flex items-center gap-1.5">
              <Clock size={14} aria-hidden="true" /> {next.course.startTime} - {next.course.endTime}
            </span>
            <span className="flex items-center gap-1.5">
              <MapPin size={14} aria-hidden="true" /> Ruang: {next.course.room}
            </span>
            <span className="flex items-center gap-1.5">
              <User size={14} aria-hidden="true" /> {next.course.lecturer}
            </span>
          </div>
        </Card>
      ) : (
        <Card className="p-6 text-center">
          <Calendar
            className="w-12 h-12 mx-auto text-gray-300 dark:text-gray-600 mb-3"
            aria-hidden="true"
          />
          <p className="text-label font-medium text-text">Tidak ada kelas hari ini</p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Nikmati hari bebasmu! 🎉</p>
        </Card>
      )}
    </div>
  )
}
