import { useMemo, useState } from 'react'
import { AlertTriangle, CheckCircle2, CloudDownload, CloudOff, RefreshCw } from 'lucide-react'
import { Button, Card, Modal } from '../../components/ui'
import { useGoogleSyncStore } from '../../state'
import type { ConflictChoice, SyncConflict } from '../../lib/sync'

/** Label alasan mode simulasi (Bahasa Indonesia). */
const SIMULATION_REASONS: Record<string, string> = {
  unconfigured:
    'VITE_GOOGLE_CLIENT_ID belum diisi, jadi sinkronisasi memakai data contoh terstruktur agar alur tetap bisa diuji.',
  offline:
    'Kamu sedang offline. Data contoh terstruktur dipakai; sinkronisasi nyata berjalan saat online.',
  'popup-blocked':
    'Popup Google diblokir atau ditutup. Buka ulang sinkronisasi untuk mencoba lagi dengan data nyata.',
  'api-error': 'Google API tidak merespons. Coba lagi beberapa saat.',
}

/**
 * Dialog sinkronisasi Google Classroom (F-08): pratinjau perubahan, resolusi
 * konflik dengan aturan *source of truth* (manual menang sampai sync
 * berikutnya), lalu ringkasan hasil.
 *
 * Dirender global dari `Layout` sehingga tombol sinkronisasi di Kalender dan
 * halaman Integrasi memakai dialog yang sama.
 */
export function SyncDialog() {
  const status = useGoogleSyncStore((state) => state.status)
  const preview = useGoogleSyncStore((state) => state.preview)
  const result = useGoogleSyncStore((state) => state.result)
  const error = useGoogleSyncStore((state) => state.error)
  const simulationReason = useGoogleSyncStore((state) => state.simulationReason)
  const applySync = useGoogleSyncStore((state) => state.applySync)
  const reset = useGoogleSyncStore((state) => state.reset)

  // Pilihan konflik: bawaan `local` (manual menang). Direset saat pratinjau
  // baru muncul memakai pola penyesuaian state saat render (tanpa efek).
  const [choiceKey, setChoiceKey] = useState(preview)
  const [choices, setChoices] = useState<Record<string, ConflictChoice>>({})
  if (choiceKey !== preview) {
    setChoiceKey(preview)
    setChoices({})
  }

  const conflicts = useMemo(() => preview?.conflicts ?? [], [preview])
  const isPreviewOpen = status === 'preview' && preview !== null
  const isResultOpen = status === 'done' && result !== null
  const isErrorOpen = status === 'error'

  const resolutions = useMemo(
    () =>
      conflicts.map((conflict: SyncConflict) => ({
        localId: conflict.localId,
        choice: choices[conflict.localId] ?? 'local',
      })),
    [conflicts, choices],
  )

  const totalChanges = preview
    ? preview.newTasks + preview.updatedTasks + preview.newCourses + preview.updatedCourses
    : 0

  return (
    <>
      <Modal
        isOpen={isPreviewOpen}
        onClose={reset}
        title="Sinkronkan Google Classroom"
        description="Tinjau perubahan sebelum diterapkan ke perangkat ini."
        size="lg"
      >
        {preview && (
          <div className="space-y-4">
            <div className="flex items-start gap-2 rounded-card bg-primary/5 p-3">
              {preview.mode === 'simulation' ? (
                <CloudOff className="mt-0.5 h-5 w-5 flex-shrink-0 text-gray-500" aria-hidden="true" />
              ) : (
                <CloudDownload className="mt-0.5 h-5 w-5 flex-shrink-0 text-primary" aria-hidden="true" />
              )}
              <div className="min-w-0">
                <p className="text-sm font-medium text-text">
                  {preview.mode === 'simulation' ? 'Mode simulasi' : 'Mode langsung (Google API)'}
                </p>
                <p className="mt-0.5 text-sm text-gray-600 dark:text-gray-300">
                  {simulationReason ? SIMULATION_REASONS[simulationReason] ?? preview.note : preview.note}
                </p>
                {preview.accountEmail && (
                  <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{preview.accountEmail}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <SummaryTile label="Tugas baru" value={preview.newTasks} />
              <SummaryTile label="Tugas diperbarui" value={preview.updatedTasks} />
              <SummaryTile label="Kelas baru" value={preview.newCourses} />
              <SummaryTile label="Kelas diperbarui" value={preview.updatedCourses} />
            </div>

            {conflicts.length > 0 && (
              <Card className="border-warning/30 bg-warning/5">
                <div className="mb-3 flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0 text-warning-strong" aria-hidden="true" />
                  <div>
                    <p className="text-label font-semibold text-text">
                      {conflicts.length} konflik perlu diputuskan
                    </p>
                    <p className="mt-0.5 text-sm text-gray-600 dark:text-gray-300">
                      Data yang kamu sunting manual dilindungi: bawaan adalah mempertahankan versi lokal
                      sampai sinkronisasi berikutnya.
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  {conflicts.map((conflict) => {
                    const choice = choices[conflict.localId] ?? 'local'
                    return (
                      <div
                        key={`${conflict.kind}-${conflict.localId}`}
                        className="rounded-card border border-gray-200 dark:border-gray-700 p-3"
                      >
                        <div className="mb-1 flex items-center justify-between gap-2">
                          <p className="text-label font-semibold text-text">{conflict.title}</p>
                          <span className="text-xs text-gray-500 dark:text-gray-400">
                            {conflict.kind === 'task' ? 'Tugas' : 'Kelas'}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Lokal: {conflict.localSummary}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Google: {conflict.remoteSummary}
                        </p>
                        <div className="mt-2 flex gap-2">
                          <ChoiceButton
                            active={choice === 'local'}
                            onClick={() =>
                              setChoices((prev) => ({ ...prev, [conflict.localId]: 'local' }))
                            }
                            label="Pertahankan lokal"
                          />
                          <ChoiceButton
                            active={choice === 'remote'}
                            onClick={() =>
                              setChoices((prev) => ({ ...prev, [conflict.localId]: 'remote' }))
                            }
                            label="Pakai dari Google"
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </Card>
            )}

            {totalChanges === 0 && conflicts.length === 0 && (
              <Card className="p-4">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Semua data sudah sinkron. Tidak ada perubahan baru.
                </p>
              </Card>
            )}

            <div className="flex gap-2 pt-1">
              <Button variant="ghost" className="flex-1" onClick={reset}>
                Nanti Saja
              </Button>
              <Button
                className="flex-1"
                onClick={() => void applySync(resolutions)}
                loading={status === 'applying'}
                disabled={status === 'applying' || (totalChanges === 0 && conflicts.length === 0)}
              >
                <RefreshCw className="mr-1 h-4 w-4" aria-hidden="true" />
                Terapkan
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={isResultOpen}
        onClose={reset}
        title="Sinkronisasi selesai"
        size="sm"
      >
        {result && (
          <div className="space-y-4">
            <div className="flex items-start gap-2 rounded-card bg-success/10 p-3 text-success-strong">
              <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0" aria-hidden="true" />
              <div className="text-sm">
                <p>
                  {result.createdTasks} tugas baru, {result.updatedTasks} tugas diperbarui,{' '}
                  {result.createdCourses} kelas baru, {result.updatedCourses} kelas diperbarui.
                </p>
                {result.conflictsResolved > 0 && (
                  <p className="mt-1">
                    {result.keptLocal} konflik dipertahankan secara lokal,{' '}
                    {result.tookRemote} diambil dari Google.
                  </p>
                )}
              </div>
            </div>
            <Button className="w-full" onClick={reset}>
              Selesai
            </Button>
          </div>
        )}
      </Modal>

      <Modal isOpen={isErrorOpen} onClose={reset} title="Sinkronisasi gagal" size="sm">
        <div className="space-y-4">
          <p className="text-sm text-danger-strong" role="alert">
            {error}
          </p>
          <Button className="w-full" onClick={reset}>
            Tutup
          </Button>
        </div>
      </Modal>
    </>
  )
}

function SummaryTile({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-card bg-gray-50 p-3 text-center dark:bg-gray-800/50">
      <p className="text-xl font-bold text-text tabular-nums">{value}</p>
      <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
    </div>
  )
}

function ChoiceButton({
  active,
  onClick,
  label,
}: {
  active: boolean
  onClick: () => void
  label: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex-1 rounded-btn border-2 px-3 py-2 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-primary/30 ${
        active
          ? 'border-primary bg-primary/10 text-primary-strong'
          : 'border-gray-200 text-gray-600 dark:border-gray-700 dark:text-gray-300'
      }`}
    >
      {label}
    </button>
  )
}

export default SyncDialog