import { Check, Monitor, Moon, Sun } from 'lucide-react'
import { Card } from '../../components/ui'
import { ScreenHeader } from '../../components/layout'
import { useSettingsStore } from '../../state'
import type { Settings } from '../../types'

type ThemeOption = Settings['theme']

const themeOptions: Array<{
  value: ThemeOption
  label: string
  description: string
  Icon: typeof Sun
}> = [
  {
    value: 'light',
    label: 'Terang',
    description: 'Tampilan cerah untuk penggunaan siang hari.',
    Icon: Sun,
  },
  {
    value: 'dark',
    label: 'Gelap',
    description: 'Lebih nyaman untuk mata saat malam.',
    Icon: Moon,
  },
  {
    value: 'system',
    label: 'Ikuti Sistem',
    description: 'Menyesuaikan preferensi perangkat secara otomatis.',
    Icon: Monitor,
  },
]

export function AppearanceScreen() {
  const { settings, effectiveTheme, setTheme } = useSettingsStore()
  const selectedTheme = settings?.theme ?? 'system'

  return (
    <div className="flex min-h-screen flex-col">
      <ScreenHeader title="Preferensi Tampilan" subtitle="Terang, gelap, atau ikuti sistem" showBack />

      <div className="screen-scroll">
        <Card>
          <h2 className="text-label font-semibold text-text">Tema Aplikasi</h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Perubahan langsung diterapkan tanpa memuat ulang halaman, lalu disimpan otomatis.
          </p>

          <div className="mt-4 space-y-2">
            {themeOptions.map(({ value, label, description, Icon }) => {
              const selected = selectedTheme === value
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => setTheme(value)}
                  aria-pressed={selected}
                  className={`flex w-full items-center gap-3 rounded-card border-2 p-3 text-left transition-colors focus:outline-none focus:ring-2 focus:ring-primary/30 ${
                    selected
                      ? 'border-primary bg-primary/10'
                      : 'border-gray-200 hover:border-primary/40 dark:border-gray-700'
                  }`}
                >
                  <span
                    className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl ${
                      selected
                        ? 'bg-primary/15 text-primary-strong'
                        : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'
                    }`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-text">{label}</span>
                    <span className="block text-sm text-gray-500 dark:text-gray-400">
                      {description}
                    </span>
                  </span>
                  {selected && (
                    <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-primary text-white dark:text-slate-950">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </Card>

        <Card className="bg-primary/5">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            Tema aktif saat ini: <strong className="text-text">{effectiveTheme === 'dark' ? 'Gelap' : 'Terang'}</strong>.
            Mode “Ikuti Sistem” membaca pengaturan <code>prefers-color-scheme</code> perangkat dan
            menyesuaikan tampilan secara otomatis.
          </p>
        </Card>
      </div>
    </div>
  )
}
