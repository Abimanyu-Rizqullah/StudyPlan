import { useState } from 'react'
import { BookOpen, Box, Calendar, CheckCircle, CloudDownload, CloudOff, Plus, RefreshCw } from 'lucide-react'
import { Button, Card, Chip } from '../../components/ui'
import { ScreenHeader } from '../../components/layout'
import { useAuthStore, useGoogleSyncStore, useSettingsStore } from '../../state'

const integrations = [
  {
    id: 'notion',
    name: 'Notion',
    description: 'Sinkronkan catatan belajar ke workspace Notion.',
    icon: Box,
    color: 'text-gray-700 dark:text-gray-300',
    bgColor: 'bg-gray-100 dark:bg-gray-800',
  },
  {
    id: 'apple-calendar',
    name: 'Apple Calendar',
    description: 'Sinkronkan jadwal kuliah ke kalender Apple.',
    icon: Calendar,
    color: 'text-gray-700 dark:text-gray-300',
    bgColor: 'bg-gray-100 dark:bg-gray-800',
  },
] as const

/** Label "Terakhir disinkronkan" yang ramah dibaca. */
function lastSyncLabel(iso?: string): string {
  if (!iso) return 'Belum pernah disinkronkan'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'Belum pernah disinkronkan'
  return `Terakhir disinkronkan ${date.toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })}`
}

export function AppIntegrationsScreen() {
  const { user } = useAuthStore()
  const { settings } = useSettingsStore()
  const status = useGoogleSyncStore((state) => state.status)
  const runSync = useGoogleSyncStore((state) => state.runSync)
  const reset = useGoogleSyncStore((state) => state.reset)

  const [connected, setConnected] = useState<Record<string, boolean>>({
    'google-classroom': true,
    notion: false,
    'apple-calendar': false,
  })

  const setConnection = (id: string, value: boolean) => {
    setConnected((prev) => ({ ...prev, [id]: value }))
  }

  const googleConnected = connected['google-classroom'] ?? false
  const syncing = status === 'loading' || status === 'applying'

  const handleSync = () => {
    reset()
    void runSync()
  }

  return (
    <div className="flex min-h-screen flex-col">
      <ScreenHeader title="Integrasi Aplikasi" subtitle="Kelola akun dan alat terhubung" showBack />

      <div className="screen-scroll">
        {/* Google Classroom — sinkronisasi nyata (F-08) */}
        <Card>
          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-blue-100 dark:bg-blue-900/30">
              <BookOpen className="h-6 w-6 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold text-text">Google Classroom</h3>
                <Chip variant={googleConnected ? 'success' : 'neutral'} size="sm">
                  {googleConnected ? 'Terhubung' : 'Belum terhubung'}
                </Chip>
              </div>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Tarik coursework & jadwal kuliah ke tugas serta kalender. Sinkronisasi memakai kunci
                `syncId` agar tidak ada data ganda.
              </p>
              {googleConnected && (
                <p className="mt-1 text-xs text-success-strong">
                  Terhubung ke email kampus · {user?.email ?? settings?.googleSyncEmail ?? '-'}
                </p>
              )}
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {lastSyncLabel(settings?.lastGoogleSyncAt)}
              </p>
              <div className="mt-1 flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                {settings?.lastGoogleSyncAt ? (
                  <CloudDownload className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <CloudOff className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>
                  {settings?.lastGoogleSyncAt
                    ? 'Pratinjau & konflik ditampilkan sebelum diterapkan.'
                    : 'Sinkronisasi pertama akan menampilkan pratinjau.'}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap justify-end gap-2">
            {googleConnected ? (
              <>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleSync}
                  loading={syncing}
                  disabled={syncing}
                >
                  <RefreshCw className="mr-1 h-4 w-4" aria-hidden="true" />
                  Sinkronkan Sekarang
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setConnection('google-classroom', false)}
                >
                  Putuskan
                </Button>
              </>
            ) : (
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setConnection('google-classroom', true)
                  handleSync()
                }}
                loading={syncing}
                disabled={syncing}
              >
                <Plus className="mr-1 h-4 w-4" aria-hidden="true" />
                Hubungkan & Sinkronkan
              </Button>
            )}
          </div>
        </Card>

        {/* Integrasi lain tetap status UI (API menyusul) */}
        {integrations.map((integration) => {
          const Icon = integration.icon
          const isConnected = connected[integration.id] ?? false

          return (
            <Card key={integration.id}>
              <div className="flex items-start gap-3">
                <div
                  className={`flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl ${integration.bgColor}`}
                >
                  <Icon className={`h-6 w-6 ${integration.color}`} aria-hidden="true" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold text-text">{integration.name}</h3>
                    <Chip variant={isConnected ? 'success' : 'neutral'} size="sm">
                      {isConnected ? 'Terhubung' : 'Belum terhubung'}
                    </Chip>
                  </div>
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    {integration.description}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex justify-end">
                {isConnected ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setConnection(integration.id, false)}
                  >
                    Putuskan
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setConnection(integration.id, true)}
                  >
                    <Plus className="mr-1 h-4 w-4" aria-hidden="true" />
                    Hubungkan
                  </Button>
                )}
              </div>
            </Card>
          )
        })}

        <Card className="bg-primary/5">
          <div className="flex items-start gap-3">
            <CheckCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-primary" aria-hidden="true" />
            <div>
              <p className="font-medium text-text">Aturan data & konflik</p>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                Sinkronisasi hanya menarik data dari Google. Tugas atau kelas yang kamu sunting manual
                ditandai konflik dan tidak akan ditimpa otomatis — kamu memilih mana yang menang pada
                dialog pratinjau. Bawaan: data manual dipertahankan sampai sinkronisasi berikutnya.
              </p>
              <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                Notion & Apple Calendar masih berupa status UI; integrasi API-nya menyusul pada iterasi
                berikutnya.
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}