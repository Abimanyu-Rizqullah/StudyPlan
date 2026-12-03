import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card, Input, LoadError, Select, useToast } from '../../components/ui'
import { ScreenHeader } from '../../components/layout'
import { ipkRepo } from '../../data/repositories'
import {
  effectiveGrade,
  predictedScoreFromAssessments,
  remainingWeight,
  summarizeSimulation,
} from '../../lib/ipk'
import { GRADE_POINTS, type GradeLetter, type IpkSimulation, type IpkSimulationItem } from '../../types'
import { GraduationCap, Plus, Save, Trash2, TriangleAlert } from 'lucide-react'

const GRADE_OPTIONS: Array<{ value: string; label: string }> = (
  ['A', 'AB', 'B', 'BC', 'C', 'D', 'E'] as GradeLetter[]
).map((grade) => ({ value: grade, label: `${grade} (${GRADE_POINTS[grade]})` }))

function makeItem(): IpkSimulationItem {
  return {
    id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: '',
    sks: 3,
    targetGrade: '',
    assessments: [],
  }
}

function blankSimulation(): IpkSimulation {
  const now = new Date().toISOString()
  return {
    id: '',
    name: 'Simulasi Baru',
    items: [makeItem()],
    createdAt: now,
    updatedAt: now,
  }
}

/** Huruf mutu → warna ringkas untuk badge. */
function gradeTone(grade: GradeLetter): string {
  if (grade === 'A') return 'bg-success/10 text-success-strong'
  if (grade === 'AB' || grade === 'B') return 'bg-primary/10 text-primary-strong'
  if (grade === 'BC' || grade === 'C') return 'bg-warning/10 text-warning-strong'
  return 'bg-danger/10 text-danger-strong'
}

/**
 * Simulator IPK & Analisis Bobot RPS (F-16).
 *
 * Semua perhitungan berjalan lokal di perangkat dan simulasi disimpan ke
 * IndexedDB (`ipkSimulations`), sehingga tetap bisa dipakai offline. Analisis
 * bobot RPS diisi manual oleh pengguna — ekstraksi otomatis dari PDF RPS
 * memerlukan backend proxy (didokumentasikan sebagai perluasan lanjutan).
 */
export function IpkSimulatorScreen() {
  const navigate = useNavigate()
  const toast = useToast()

  const [simulations, setSimulations] = useState<IpkSimulation[]>([])
  const [currentId, setCurrentId] = useState<string | null>(null)
  const [draft, setDraft] = useState<IpkSimulation | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      setLoading(true)
      setLoadFailed(false)
      try {
        const list = await ipkRepo.getAll()
        if (cancelled) return
        setSimulations(list)
        const latest = list[0]
        if (latest) {
          setCurrentId(latest.id)
          setDraft({ ...latest, items: latest.items.map((item) => ({ ...item })) })
        }
      } catch (error) {
        if (cancelled) return
        console.error('[StudyPlan] Gagal memuat simulasi IPK.', error)
        setLoadFailed(true)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  const summary = useMemo(
    () => (draft ? summarizeSimulation(draft.items) : null),
    [draft],
  )

  const patchDraft = (patch: Partial<IpkSimulation>) => {
    setDraft((prev) => (prev ? { ...prev, ...patch, updatedAt: new Date().toISOString() } : prev))
  }

  const patchItem = (itemId: string, patch: Partial<IpkSimulationItem>) => {
    setDraft((prev) =>
      prev
        ? {
            ...prev,
            items: prev.items.map((item) => (item.id === itemId ? { ...item, ...patch } : item)),
          }
        : prev,
    )
  }

  const addItem = () => {
    setDraft((prev) => (prev ? { ...prev, items: [...prev.items, makeItem()] } : prev))
  }

  const removeItem = (itemId: string) => {
    setDraft((prev) =>
      prev ? { ...prev, items: prev.items.filter((item) => item.id !== itemId) } : prev,
    )
  }

  const addAssessment = (itemId: string) => {
    setDraft((prev) =>
      prev
        ? {
            ...prev,
            items: prev.items.map((item) =>
              item.id === itemId
                ? {
                    ...item,
                    assessments: [...(item.assessments ?? []), { name: '', weight: 0, score: undefined }],
                  }
                : item,
            ),
          }
        : prev,
    )
  }

  const patchAssessment = (itemId: string, index: number, patch: Partial<{ name: string; weight: number; score?: number }>) => {
    setDraft((prev) =>
      prev
        ? {
            ...prev,
            items: prev.items.map((item) => {
              if (item.id !== itemId) return item
              const next = (item.assessments ?? []).map((assessment, position) =>
                position === index ? { ...assessment, ...patch } : assessment,
              )
              return { ...item, assessments: next }
            }),
          }
        : prev,
    )
  }

  const removeAssessment = (itemId: string, index: number) => {
    setDraft((prev) =>
      prev
        ? {
            ...prev,
            items: prev.items.map((item) =>
              item.id === itemId
                ? { ...item, assessments: (item.assessments ?? []).filter((_, position) => position !== index) }
                : item,
            ),
          }
        : prev,
    )
  }

  const openSimulation = (simulation: IpkSimulation) => {
    setCurrentId(simulation.id)
    setDraft({ ...simulation, items: simulation.items.map((item) => ({ ...item, assessments: item.assessments ?? [] })) })
    setConfirmDelete(false)
  }

  const handleNew = () => {
    setCurrentId(null)
    setDraft(blankSimulation())
    setConfirmDelete(false)
  }

  const handleSave = async () => {
    if (!draft) return
    const name = draft.name.trim() || 'Simulasi tanpa nama'
    if (draft.items.length === 0) {
      toast.error('Belum ada mata kuliah', 'Tambahkan minimal satu mata kuliah.')
      return
    }

    setSaving(true)
    try {
      const cleaned: IpkSimulation = {
        ...draft,
        name,
        items: draft.items.map((item) => ({ ...item, assessments: item.assessments ?? [] })),
        updatedAt: new Date().toISOString(),
      }

      if (currentId) {
        await ipkRepo.update(currentId, cleaned)
        setSimulations((prev) => prev.map((item) => (item.id === currentId ? cleaned : item)))
      } else {
        const id = await ipkRepo.create(cleaned)
        cleaned.id = id
        setCurrentId(id)
        setSimulations((prev) => [cleaned, ...prev])
        setDraft({ ...cleaned })
      }
      toast.success('Simulasi disimpan', `"${name}" tersimpan di perangkat ini.`)
    } catch {
      toast.error('Gagal menyimpan simulasi', 'Coba lagi beberapa saat.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!currentId) return
    try {
      await ipkRepo.delete(currentId)
      const remaining = simulations.filter((item) => item.id !== currentId)
      setSimulations(remaining)
      setCurrentId(null)
      setConfirmDelete(false)
      setDraft(remaining[0] ? { ...remaining[0] } : null)
      toast.success('Simulasi dihapus', 'Data simulasi dibuang dari perangkat ini.')
    } catch {
      toast.error('Gagal menghapus simulasi', 'Coba lagi beberapa saat.')
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-full flex-col">
        <ScreenHeader title="Simulator IPK" subtitle="Memuat simulasi..." showBack />
        <div className="screen-scroll">
          <Card>
            <div className="space-y-3">
              <div className="h-4 w-32 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />
              <div className="h-11 w-full animate-pulse rounded bg-gray-200 dark:bg-gray-800" />
              <div className="h-11 w-full animate-pulse rounded bg-gray-200 dark:bg-gray-800" />
            </div>
          </Card>
          <p className="sr-only" role="status">
            Memuat simulasi IPK…
          </p>
        </div>
      </div>
    )
  }

  if (loadFailed) {
    return (
      <div className="flex min-h-full flex-col">
        <ScreenHeader title="Simulator IPK" subtitle="Gagal memuat simulasi" showBack />
        <div className="screen-scroll">
          <LoadError onRetry={() => setReloadKey((key) => key + 1)} />
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-full flex-col">
      <ScreenHeader
        title="Simulator IPK & RPS"
        subtitle="Prediksi IPK berbasis SKS dan bobot penilaian"
        showBack
        actions={
          <Button variant="ghost" size="icon" aria-label="Simulasi baru" onClick={handleNew}>
            <Plus size={24} />
          </Button>
        }
      />

      <div className="screen-scroll">
        {/* Daftar simulasi tersimpan */}
        <Card>
          <h2 className="text-label font-semibold text-text mb-3">Simulasi Tersimpan</h2>
          {simulations.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Belum ada simulasi. Tekan tombol <span className="font-medium text-text">+</span> di kanan
              atas untuk mulai menghitung.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {simulations.map((simulation) => {
                const active = simulation.id === currentId
                return (
                  <button
                    key={simulation.id}
                    type="button"
                    onClick={() => openSimulation(simulation)}
                    aria-pressed={active}
                    className={`rounded-chip border-2 px-3 py-1.5 text-sm font-medium transition-colors ${
                      active
                        ? 'border-primary bg-primary/10 text-primary-strong'
                        : 'border-gray-200 text-gray-600 dark:border-gray-700 dark:text-gray-300'
                    }`}
                  >
                    {simulation.name}
                  </button>
                )
              })}
            </div>
          )}
        </Card>

        {draft && summary && (
          <>
            {/* Ringkasan prediksi */}
            <Card className="bg-gradient-to-r from-primary/10 to-primary-container">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary-strong">
                  <GraduationCap className="h-6 w-6" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-gray-600 dark:text-gray-300">IPK Prediksi</p>
                  <p className="text-3xl font-bold text-text tabular-nums">{summary.ipk.toFixed(2)}</p>
                  <p className="mt-1 text-xs text-gray-600 dark:text-gray-300">
                    {summary.sksGraded} dari {summary.totalSks} SBS/SKS sudah punya huruf mutu
                  </p>
                  {summary.ipkFromRps !== null && (
                    <p className="text-xs text-gray-600 dark:text-gray-300">
                      Dari bobot RPS: <strong>{summary.ipkFromRps.toFixed(2)}</strong>
                    </p>
                  )}
                </div>
              </div>
            </Card>

            {/* Nama simulasi */}
            <Card>
              <Input
                label="Nama Simulasi"
                value={draft.name}
                onChange={(event) => patchDraft({ name: event.target.value })}
                placeholder="Contoh: Target Semester 5"
              />
            </Card>

            {/* Daftar mata kuliah */}
            <Card>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-label font-semibold text-text">Mata Kuliah</h2>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {draft.items.length} mata kuliah
                </span>
              </div>

              <div className="space-y-3">
                {draft.items.map((item, index) => {
                  const grade = effectiveGrade(item)
                  const rpsScore = predictedScoreFromAssessments(item)
                  const leftover = remainingWeight(item)
                  return (
                    <div
                      key={item.id}
                      className="rounded-card border border-gray-200 p-3 dark:border-gray-700"
                    >
                      <div className="mb-2 flex items-start justify-between gap-2">
                        <span className="w-6 h-6 flex-shrink-0 rounded-full bg-gray-100 dark:bg-gray-800 text-xs font-semibold text-gray-500 dark:text-gray-400 flex items-center justify-center">
                          {index + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          className="p-1 text-gray-400 transition-colors hover:text-danger"
                          aria-label={`Hapus ${item.name || 'mata kuliah'}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <Input
                          aria-label={`Nama mata kuliah ${index + 1}`}
                          value={item.name}
                          onChange={(event) => patchItem(item.id, { name: event.target.value })}
                          placeholder="Contoh: Basis Data"
                        />
                        <Input
                          type="number"
                          min={1}
                          max={12}
                          aria-label={`SKS mata kuliah ${index + 1}`}
                          value={item.sks}
                          onChange={(event) =>
                            patchItem(item.id, { sks: Math.max(1, Number(event.target.value) || 1) })
                          }
                        />
                      </div>

                      <div className="mt-2 grid grid-cols-2 gap-2">
                        <Select
                          label="Huruf mutu target"
                          options={[{ value: '', label: 'Belum dipilih' }, ...GRADE_OPTIONS]}
                          value={item.targetGrade ?? ''}
                          onChange={(event) =>
                            patchItem(item.id, { targetGrade: event.target.value as GradeLetter | '' })
                          }
                        />
                        <div className="flex flex-col justify-center">
                          <p className="text-xs text-gray-500 dark:text-gray-400">Prediksi mutu</p>
                          {grade ? (
                            <span
                              className={`mt-1 inline-flex w-fit rounded-chip px-2 py-1 text-sm font-bold ${gradeTone(grade)}`}
                            >
                              {grade}
                            </span>
                          ) : (
                            <span className="mt-1 text-sm text-gray-400 dark:text-gray-500">
                              Isi target atau bobot RPS
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Analisis bobot RPS */}
                      <div className="mt-3 rounded-lg bg-gray-50 p-2.5 dark:bg-gray-800/50">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-text">Bobot Penilaian (RPS)</p>
                          <div className="flex items-center gap-2">
                            {leftover > 0 && (
                              <span className="inline-flex items-center gap-1 text-xs text-warning-strong">
                                <TriangleAlert className="h-3 w-3" aria-hidden="true" />
                                Sisa {leftover}%
                              </span>
                            )}
                            <Button size="sm" variant="ghost" onClick={() => addAssessment(item.id)}>
                              <Plus className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                              Komponen
                            </Button>
                          </div>
                        </div>

                        {(item.assessments ?? []).length === 0 ? (
                          <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                            Belum ada komponen. Tambahkan mis. Tugas 30%, Kuis 20%, UTS 25%, UAS 25%.
                          </p>
                        ) : (
                          <div className="mt-2 space-y-2">
                            {(item.assessments ?? []).map((assessment, assessmentIndex) => (
                              <div
                                key={`${item.id}-assessment-${assessmentIndex}`}
                                className="grid grid-cols-[1fr_72px_72px_28px] items-center gap-2"
                              >
                                <input
                                  type="text"
                                  value={assessment.name}
                                  onChange={(event) =>
                                    patchAssessment(item.id, assessmentIndex, { name: event.target.value })
                                  }
                                  placeholder="Komponen"
                                  aria-label={`Nama komponen ${assessmentIndex + 1}`}
                                  className="input-field py-1.5 text-sm"
                                />
                                <input
                                  type="number"
                                  min={0}
                                  max={100}
                                  value={assessment.weight}
                                  onChange={(event) =>
                                    patchAssessment(item.id, assessmentIndex, {
                                      weight: Math.max(0, Number(event.target.value) || 0),
                                    })
                                  }
                                  aria-label={`Bobot (persen) komponen ${assessmentIndex + 1}`}
                                  className="input-field py-1.5 text-sm text-right"
                                />
                                <input
                                  type="number"
                                  min={0}
                                  max={100}
                                  value={assessment.score ?? ''}
                                  onChange={(event) =>
                                    patchAssessment(item.id, assessmentIndex, {
                                      score:
                                        event.target.value === ''
                                          ? undefined
                                          : Math.max(0, Math.min(100, Number(event.target.value))),
                                    })
                                  }
                                  placeholder="Nilai"
                                  aria-label={`Nilai komponen ${assessmentIndex + 1}`}
                                  className="input-field py-1.5 text-sm text-right"
                                />
                                <button
                                  type="button"
                                  onClick={() => removeAssessment(item.id, assessmentIndex)}
                                  className="text-gray-400 transition-colors hover:text-danger"
                                  aria-label={`Hapus komponen ${assessmentIndex + 1}`}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ))}
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 dark:text-gray-400">
                              <span>Bobot | Nilai</span>
                              {rpsScore !== null && (
                                <span className="font-medium text-primary-strong">
                                  Prediksi nilai akhir {rpsScore}
                                </span>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>

              <Button variant="ghost" size="sm" className="mt-3" onClick={addItem}>
                <Plus className="mr-1 h-4 w-4" aria-hidden="true" />
                Tambah Mata Kuliah
              </Button>
            </Card>

            <Card className="bg-primary/5">
              <p className="text-sm text-gray-600 dark:text-gray-300">
                Huruf mutu: A ≥85, AB ≥80, B ≥75, BC ≥70, C ≥60, D ≥50, E di bawah 50. Nilai akhir
                RPS dihitung dari Σ(bobot% × nilai) ÷ Σ(bobot). Simulasi ini hanya alat bantu
                perencanaan — ambil keputusan registrasi setelah diskusi dengan dosen pembina.
              </p>
            </Card>

            {/* Aksi simpan */}
            <div className="sticky bottom-0 border-t border-gray-100 bg-surface/95 px-4 pt-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] backdrop-blur-sm -mx-4 dark:border-gray-800">
              <div className="flex gap-2">
                {currentId ? (
                  <Button
                    variant="ghost"
                    className="flex-shrink-0"
                    aria-label="Hapus simulasi"
                    onClick={() => setConfirmDelete((prev) => !prev)}
                  >
                    <Trash2 className="h-4 w-4 text-danger-strong" />
                  </Button>
                ) : (
                  <Button variant="ghost" className="flex-shrink-0" onClick={() => navigate(-1)}>
                    Batal
                  </Button>
                )}
                <Button className="flex-1" loading={saving} onClick={() => void handleSave()}>
                  <Save className="mr-2 h-5 w-5" aria-hidden="true" />
                  {currentId ? 'Perbarui Simulasi' : 'Simpan Simulasi'}
                </Button>
              </div>

              {confirmDelete && (
                <div className="mt-3 rounded-card border border-danger/30 bg-danger/5 p-3">
                  <p className="text-sm text-text">
                    Hapus <span className="font-bold">{draft.name}</span>? Simulasi ini akan dibuang
                    dari perangkat ini.
                  </p>
                  <div className="mt-2 flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="flex-1"
                      onClick={() => setConfirmDelete(false)}
                    >
                      Batal
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      className="flex-1"
                      onClick={() => void handleDelete()}
                    >
                      Ya, Hapus
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {!draft && (
          <Card>
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <GraduationCap className="h-10 w-10 text-gray-400" aria-hidden="true" />
              <div>
                <p className="text-label font-semibold text-text">Mulai simulasi IPK</p>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Susun daftar mata kuliah beserta SKS dan huruf mutu target untuk melihat prediksi IPK.
                </p>
              </div>
              <Button onClick={handleNew}>
                <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
                Buat Simulasi
              </Button>
            </div>
          </Card>
        )}
      </div>
    </div>
  )
}

export default IpkSimulatorScreen