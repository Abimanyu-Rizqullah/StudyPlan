import { Card, Toggle } from '../../components/ui'
import { ScreenHeader } from '../../components/layout'
import { useSettingsStore } from '../../state'
import { Bell, Clock, Volume2, AlertTriangle } from 'lucide-react'
import type { Settings } from '../../types'

export function NotificationsAlarmsScreen() {
  const { settings, updateSettings } = useSettingsStore()

  const handleToggle = (key: keyof Settings['notifications'], value: boolean) => {
    if (!settings) return
    void updateSettings({
      notifications: { ...settings.notifications, [key]: value },
    })
  }

  return (
    <div className="flex flex-col min-h-screen">
      <ScreenHeader title="Notifikasi & Alarm" subtitle="Kelola preferensi notifikasi" showBack />

      <div className="screen-scroll">
        <Card>
          <h3 className="text-label font-semibold text-text mb-3 flex items-center gap-2">
            <Bell className="w-5 h-5 text-primary" />
            Pengingat Tenggat
          </h3>
          <div className="space-y-4">
            <Toggle
              label="H-3 (3 hari sebelum)"
              description="Notifikasi 3 hari sebelum tenggat"
              checked={settings?.notifications.deadlineH3 ?? true}
              onChange={(checked) => handleToggle('deadlineH3', checked)}
            />
            <Toggle
              label="H-1 (1 hari sebelum)"
              description="Notifikasi 1 hari sebelum tenggat"
              checked={settings?.notifications.deadlineH1 ?? true}
              onChange={(checked) => handleToggle('deadlineH1', checked)}
            />
            <Toggle
              label="H-0 (3 jam sebelum)"
              description="Notifikasi 3 jam sebelum tenggat"
              checked={settings?.notifications.deadlineH0 ?? true}
              onChange={(checked) => handleToggle('deadlineH0', checked)}
            />
          </div>
        </Card>

        <Card>
          <h3 className="text-label font-semibold text-text mb-3 flex items-center gap-2">
            <Clock className="w-5 h-5 text-primary" />
            Alarm Sesi Belajar
          </h3>
          <div className="space-y-4">
            <Toggle
              label="Alarm Sesi Fokus"
              description="Bunyi saat waktunya mulai sesi fokus"
              checked={settings?.notifications.sessionAlarm ?? true}
              onChange={(checked) => handleToggle('sessionAlarm', checked)}
            />
            <Toggle
              label="Ringkasan Harian"
              description="Ringkasan produktivitas setiap malam"
              checked={settings?.notifications.dailySummary ?? false}
              onChange={(checked) => handleToggle('dailySummary', checked)}
            />
          </div>
        </Card>

        <Card>
          <h3 className="text-label font-semibold text-text mb-3 flex items-center gap-2">
            <Volume2 className="w-5 h-5 text-primary" />
            Suara & Getaran
          </h3>
          <div className="space-y-4">
            <Toggle
              label="Suara Notifikasi"
              description="Mainkan suara saat notifikasi muncul"
              checked={settings?.notifications.sound ?? true}
              onChange={(checked) => handleToggle('sound', checked)}
            />
            <Toggle
              label="Getaran"
              description="Getarkan perangkat saat notifikasi (Android)"
              checked={settings?.notifications.vibration ?? true}
              onChange={(checked) => handleToggle('vibration', checked)}
            />
            <Toggle
              label="Getar Saja (tanpa suara)"
              description="Alarm hanya bergetar. Otomatis aktif saat alarm bertepatan dengan jam kuliah atau saat mode DND."
              checked={settings?.notifications.vibrationOnly ?? false}
              onChange={(checked) => handleToggle('vibrationOnly', checked)}
            />
          </div>
        </Card>

        <Card className="border-warning/20">
          <h3 className="text-label font-semibold text-text mb-3 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-warning" />
            Status Izin
          </h3>
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-gray-500 dark:text-gray-400">Izin Notifikasi</span>
              <span className="px-2 py-1 bg-success/10 text-success-strong text-xs rounded-chip font-medium">
                Diizinkan
              </span>
            </div>
            <p className="text-gray-500 dark:text-gray-400">
              Untuk mengubah izin, buka pengaturan sistem perangkat → Aplikasi → StudyPlan → Notifikasi
            </p>
          </div>
        </Card>
      </div>
    </div>
  )
}