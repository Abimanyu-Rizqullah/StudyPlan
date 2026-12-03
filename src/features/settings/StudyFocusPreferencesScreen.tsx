import { useEffect, useMemo, useState } from 'react'
import { Clock, Gauge, Info, Plus, Shield, Smartphone, X } from 'lucide-react'
import { Button, Card, Input, Select, Toggle } from '../../components/ui'
import { ScreenHeader } from '../../components/layout'
import { useSettingsStore } from '../../state'
import { courseRepo, taskRepo } from '../../data/repositories'
import { computeDailyLoads } from '../../lib/scheduling/gapFinder'
import type { Course, Task } from '../../types'

const focusDurationOptions = [
  { value: '15', label: '15 menit' },
  { value: '25', label: '25 menit (Default)' },
  { value: '30', label: '30 menit' },
  { value: '45', label: '45 menit' },
  { value: '60', label: '60 menit' },
]

const breakDurationOptions = [
  { value: '5', label: '5 menit' },
  { value: '10', label: '10 menit' },
  { value: '15', label: '15 menit' },
  { value: '20', label: '20 menit' },
]

const longBreakOptions = [
  { value: '15', label: '15 menit' },
  { value: '20', label: '20 menit' },
  { value: '30', label: '30 menit' },
]

const cyclesOptions = [
  { value: '2', label: '2 siklus' },
  { value: '4', label: '4 siklus (Default)' },
  { value: '6', label: '6 siklus' },
  { value: '8', label: '8 siklus' },
]

const BLOCKED_PRESETS = ['Instagram', 'TikTok', 'Game', 'YouTube']
const ALLOWED_PRESETS = ['Chrome', 'Google', 'WhatsApp', 'AI']

const appEmoji: Record<string, string> = {
  Instagram: '📷',
  TikTok: '🎵',
  Game: '🎮',
  YouTube: '▶️',
  Chrome: '🌐',
  Google: '🔍',
  WhatsApp: '💬',
  AI: '🤖',
}

const thresholdOptions = [2, 3, 4, 5, 6, 8].map((hours) => ({
  value: String(hours),
  label: `${hours} jam`,
}))

const hourOptions = Array.from({ length: 24 }, (_, hour) => ({
  value: String(hour),
  label: `${String(hour).padStart(2, '0')}.00`,
}))

/**
 * Field durasi dengan opsi preset **dan** nilai kustom (F-11). Saat preset
 * tidak cocok, dropdown otomatis pindah ke mode "Kustom…" sehingga pengguna
 * bisa mengetik angka bebas (1 menit … maksimum fase ini).
 */
interface DurationFieldProps {
  label: string
  value: number
  options: Array<{ value: string; label: string }>
  maxMinutes: number
  onChange: (minutes: number) => void
}

function DurationField({ label, value, options, maxMinutes, onChange }: DurationFieldProps) {
  const hasPreset = options.some((option) => option.value === String(value))
  const [customMode, setCustomMode] = useState(!hasPreset)
  const [draft, setDraft] = useState(String(value))

  // Pola penyesuaian state saat render: saat nilai berubah dari luar (mis.
  // settings selesai dimuat), mode kustom mengisi ulang angka pada input.
  const [lastValue, setLastValue] = useState(value)
  if (value !== lastValue) {
    setLastValue(value)
    if (!hasPreset) setDraft(String(value))
  }

  const commitDraft = (raw: string) => {
    const minutes = Number(raw)
    if (!Number.isFinite(minutes)) return
    const bounded = Math.max(1, Math.min(maxMinutes, Math.round(minutes)))
    onChange(bounded)
    setDraft(String(bounded))
  }

  return (
    <div>
      <Select
        label={label}
        options={[...options, { value: 'custom', label: 'Kustom…' }]}
        value={customMode ? 'custom' : String(value)}
        onChange={(event) => {
          if (event.target.value === 'custom') {
            setCustomMode(true)
            setDraft(String(value))
            return
          }
          setCustomMode(false)
          onChange(Number(event.target.value))
        }}
      />
      {customMode && (
        <Input
          className="mt-2"
          type="number"
          min={1}
          max={maxMinutes}
          aria-label={`${label} kustom (menit)`}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={(event) => commitDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') commitDraft((event.target as HTMLInputElement).value)
          }}
          helperText={`1–${maxMinutes} menit`}
        />
      )}
    </div>
  )
}

export function StudyFocusPreferencesScreen() {
  const { settings, updateSettings, updateFocusPreferences, updateSchedulingPreferences } =
    useSettingsStore()

  const blockedApps = settings?.blockedApps ?? []
  const allowedApps = settings?.allowedApps ?? []
  const [newBlockedApp, setNewBlockedApp] = useState('')
  const [newAllowedApp, setNewAllowedApp] = useState('')

  // Pratinjau beban harian untuk konfigurasi ambang (F-09).
  const [courses, setCourses] = useState<Course[]>([])
  const [tasks, setTasks] = useState<Task[]>([])

  useEffect(() => {
    let cancelled = false
    Promise.all([courseRepo.getAll(), taskRepo.getAll()]).then(([allCourses, allTasks]) => {
      if (cancelled) return
      setCourses(allCourses)
      setTasks(allTasks)
    })
    return () => {
      cancelled = true
    }
  }, [])

  const threshold = settings?.workloadThresholdHours ?? 4
  const activeStart = settings?.activeHoursStart ?? 7
  const activeEnd = settings?.activeHoursEnd ?? 22

  const loads = useMemo(
    () =>
      computeDailyLoads(courses, tasks, {
        horizonDays: 7,
        workloadThresholdHours: threshold,
        activeStartHour: activeStart,
        activeEndHour: activeEnd,
      }),
    [courses, tasks, threshold, activeStart, activeEnd],
  )
  const overloadedCount = loads.filter((load) => load.overloaded).length

  const updateAppList = (kind: 'blocked' | 'allowed', list: string[]) => {
    void updateSettings(kind === 'blocked' ? { blockedApps: list } : { allowedApps: list })
  }

  const toggleApp = (kind: 'blocked' | 'allowed', app: string, enabled: boolean) => {
    const current = kind === 'blocked' ? blockedApps : allowedApps
    const next = enabled ? [...new Set([...current, app])] : current.filter((item) => item !== app)
    updateAppList(kind, next)
  }

  const addApp = (kind: 'blocked' | 'allowed') => {
    const value = (kind === 'blocked' ? newBlockedApp : newAllowedApp).trim()
    if (!value) return

    const current = kind === 'blocked' ? blockedApps : allowedApps
    const normalized = value.toLowerCase()
    const duplicate = current.some((item) => item.toLowerCase() === normalized)
    if (duplicate) {
      if (kind === 'blocked') setNewBlockedApp('')
      else setNewAllowedApp('')
      return
    }

    updateAppList(kind, [...current, value])
    if (kind === 'blocked') setNewBlockedApp('')
    else setNewAllowedApp('')
  }

  const renderAppToggle = (kind: 'blocked' | 'allowed', app: string) => {
    const list = kind === 'blocked' ? blockedApps : allowedApps
    return (
      <div
        key={`${kind}-${app}`}
        className="flex items-center gap-2 rounded-lg bg-gray-50 p-2 dark:bg-gray-800/50"
      >
        <span className="text-lg" aria-hidden="true">
          {appEmoji[app] ?? '📱'}
        </span>
        <span className="min-w-0 flex-1 truncate text-sm font-medium text-text">{app}</span>
        <Toggle
          size="sm"
          checked={list.includes(app)}
          onChange={(checked) => toggleApp(kind, app, checked)}
          aria-label={`${kind === 'blocked' ? 'Blokir' : 'Izinkan'} ${app}`}
        />
      </div>
    )
  }

  const renderCustomChips = (kind: 'blocked' | 'allowed', apps: string[]) => {
    if (apps.length === 0) return null
    const color =
      kind === 'blocked' ? 'bg-danger/10 text-danger-strong' : 'bg-success/10 text-success-strong'

    return (
      <div className="mt-3 flex flex-wrap gap-2">
        {apps.map((app) => (
          <span
            key={`${kind}-custom-${app}`}
            className={`inline-flex items-center gap-1 rounded-chip px-3 py-1 text-sm font-medium ${color}`}
          >
            {app}
            <button
              type="button"
              onClick={() => toggleApp(kind, app, false)}
              className="ml-1 hover:opacity-70"
              aria-label={`Hapus ${app} dari daftar ${kind === 'blocked' ? 'blokir' : 'izin'}`}
            >
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          </span>
        ))}
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col">
      <ScreenHeader title="Preferensi Belajar & Fokus" subtitle="Pomodoro dan aplikasi" showBack />

      <div className="screen-scroll">
        <Card>
          <h2 className="mb-3 flex items-center gap-2 text-label font-semibold text-text">
            <Clock className="h-5 w-5 text-primary" aria-hidden="true" />
            Pengaturan Pomodoro
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <DurationField
              label="Durasi Fokus"
              value={settings?.focusMin ?? 25}
              options={focusDurationOptions}
              maxMinutes={240}
              onChange={(focusMin) => void updateFocusPreferences({ focusMin })}
            />
            <DurationField
              label="Istirahat Pendek"
              value={settings?.breakMin ?? 5}
              options={breakDurationOptions}
              maxMinutes={60}
              onChange={(breakMin) => void updateFocusPreferences({ breakMin })}
            />
            <DurationField
              label="Istirahat Panjang"
              value={settings?.longBreakMin ?? 15}
              options={longBreakOptions}
              maxMinutes={120}
              onChange={(longBreakMin) => void updateFocusPreferences({ longBreakMin })}
            />
            <Select
              label="Siklus per Sesi"
              options={cyclesOptions}
              value={String(settings?.cycles ?? 4)}
              onChange={(event) => void updateFocusPreferences({ cycles: Number(event.target.value) })}
            />
          </div>
          <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
            Pilih "Kustom…" untuk durasi di luar preset (maksimal 240 menit fokus). Satu siklus = 1
            sesi fokus + 1 istirahat pendek. Setelah {settings?.cycles ?? 4} siklus, dapatkan
            istirahat panjang.
          </p>
        </Card>

        {/* Smart Load Balancing: ambang beban & jam aktif (F-09) */}
        <Card>
          <h2 className="mb-1 flex items-center gap-2 text-label font-semibold text-text">
            <Gauge className="h-5 w-5 text-primary" aria-hidden="true" />
            Smart Load Balancing
          </h2>
          <p className="mb-3 text-sm text-gray-500 dark:text-gray-400">
            Atur ambang beban harian dan jam aktif. Kalender memakai nilai ini untuk merekomendasikan
            slot belajar serta memindahkan tugas ber-deadline longgar ke hari lebih luang.
          </p>

          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Ambang Beban Harian"
              options={thresholdOptions}
              value={String(threshold)}
              onChange={(event) =>
                void updateSchedulingPreferences({
                  workloadThresholdHours: Number(event.target.value),
                })
              }
            />
            <Select
              label="Jam Aktif Mulai"
              options={hourOptions}
              value={String(activeStart)}
              onChange={(event) =>
                void updateSchedulingPreferences({ activeHoursStart: Number(event.target.value) })
              }
            />
            <Select
              label="Jam Aktif Selesai"
              options={hourOptions}
              value={String(activeEnd)}
              onChange={(event) =>
                void updateSchedulingPreferences({ activeHoursEnd: Number(event.target.value) })
              }
            />
            <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-800/50">
              <p className="text-xs text-gray-500 dark:text-gray-400">7 hari ke depan</p>
              <p className="text-label font-semibold text-text">
                {overloadedCount} hari di atas ambang
              </p>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {loads
                  .filter((load) => load.overloaded)
                  .slice(0, 3)
                  .map((load) => new Date(`${load.date}T00:00:00`).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' }))
                  .join(', ') || 'Semua hari dalam batas aman'}
              </p>
            </div>
          </div>
        </Card>

        <Card>
          <h2 className="mb-1 flex items-center gap-2 text-label font-semibold text-text">
            <Shield className="h-5 w-5 text-danger-strong" aria-hidden="true" />
            Aplikasi Diblokir saat Focus Mode
          </h2>
          <p className="mb-3 text-sm text-gray-500 dark:text-gray-400">
            Pilih aplikasi yang sebaiknya kamu hindari selama sesi fokus.
          </p>

          <div className="grid grid-cols-2 gap-2">
            {BLOCKED_PRESETS.map((app) => renderAppToggle('blocked', app))}
          </div>

          {renderCustomChips('blocked', blockedApps.filter((app) => !BLOCKED_PRESETS.includes(app)))}

          <div className="mt-3 flex gap-2">
            <Input
              aria-label="Nama aplikasi yang diblokir"
              value={newBlockedApp}
              onChange={(event) => setNewBlockedApp(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') addApp('blocked')
              }}
              placeholder="Tambah aplikasi (mis: Snapchat)"
              className="flex-1"
            />
            <Button size="sm" onClick={() => addApp('blocked')}>
              <Plus className="mr-1 h-4 w-4" aria-hidden="true" />
              Tambah
            </Button>
          </div>
        </Card>

        <Card>
          <h2 className="mb-1 flex items-center gap-2 text-label font-semibold text-text">
            <Smartphone className="h-5 w-5 text-success-strong" aria-hidden="true" />
            Aplikasi Diizinkan (Whitelist)
          </h2>
          <p className="mb-3 text-sm text-gray-500 dark:text-gray-400">
            Aplikasi ini tetap boleh dibuka saat Focus Mode aktif.
          </p>

          <div className="grid grid-cols-2 gap-2">
            {ALLOWED_PRESETS.map((app) => renderAppToggle('allowed', app))}
          </div>

          {renderCustomChips('allowed', allowedApps.filter((app) => !ALLOWED_PRESETS.includes(app)))}

          <div className="mt-3 flex gap-2">
            <Input
              aria-label="Nama aplikasi yang diizinkan"
              value={newAllowedApp}
              onChange={(event) => setNewAllowedApp(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') addApp('allowed')
              }}
              placeholder="Tambah aplikasi (mis: Calculator)"
              className="flex-1"
            />
            <Button size="sm" variant="secondary" onClick={() => addApp('allowed')}>
              <Plus className="mr-1 h-4 w-4" aria-hidden="true" />
              Tambah
            </Button>
          </div>
        </Card>

        <Card className="border-primary/20 bg-primary/5">
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-5 w-5 flex-shrink-0 text-primary" aria-hidden="true" />
            <div>
              <p className="font-medium text-text">Langsung dipakai sesi berikutnya</p>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                Durasi, daftar aplikasi, dan ambang beban tersimpan di pengaturan lokal. Focus Mode
                membaca durasi fokus, jumlah siklus, serta daftar blokir saat sesi baru dimulai;
                kalender memakai ambang beban untuk rekomendasi penjadwalan.
              </p>
              <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                Di versi web, pemblokiran aplikasi bersifat informatif/self-blocker dan tidak menutup
                aplikasi lain secara paksa.
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}