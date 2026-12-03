import { ShieldCheck } from 'lucide-react'
import { Card, Toggle } from '../../../components/ui'
import { COPY } from '../../../constants/copy'
import { useSettingsStore } from '../../../state'

const BLOCKABLE_APPS = ['Instagram', 'TikTok', 'Game', 'YouTube'] as const

/**
 * Kartu pemblokir aplikasi (F-06, adaptasi web): self-block informasional.
 * Daftar aplikasi yang diblokir/diizinkan dibaca & ditulis ke `settings`
 * sehingga konsisten dengan Preferensi Belajar (Fase 8).
 */
export function AppBlockerCard() {
  const { settings, updateSettings } = useSettingsStore()
  const blocked = settings?.blockedApps ?? []
  const allowed = settings?.allowedApps ?? []

  const toggleApp = (app: string, next: boolean) => {
    const nextBlocked = next ? [...new Set([...blocked, app])] : blocked.filter((item) => item !== app)
    void updateSettings({ blockedApps: nextBlocked })
  }

  return (
    <Card>
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-text flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-success" aria-hidden="true" />
          {COPY.focus.blockerTitle}
        </h3>
        <span className="px-2 py-0.5 text-xs font-semibold rounded-chip bg-success/10 text-success-strong">
          {COPY.focus.blockedBadge}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {BLOCKABLE_APPS.map((app) => (
          <div key={app} className="flex items-center gap-2 p-2 rounded-lg bg-gray-50 dark:bg-gray-800/50">
            <span className="text-lg" aria-hidden="true">
              {app === 'Instagram' ? '📷' : app === 'TikTok' ? '🎵' : app === 'Game' ? '🎮' : '▶️'}
            </span>
            <span className="font-medium text-text text-sm flex-1">{app}</span>
            <Toggle
              size="sm"
              checked={blocked.includes(app)}
              onChange={(checked) => toggleApp(app, checked)}
              aria-label={`Blokir ${app}`}
            />
          </div>
        ))}
      </div>

      <p className="text-xs text-gray-500 dark:text-gray-400 mt-3">
        {COPY.focus.allowedApps.replace('{apps}', allowed.join(', ') || '-')}
      </p>
      <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">{COPY.focus.blockerNote}</p>
    </Card>
  )
}

export default AppBlockerCard