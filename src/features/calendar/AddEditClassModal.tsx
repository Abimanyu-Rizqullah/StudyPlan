import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Button, Input, Modal, Select, Toggle, useToast } from '../../components/ui'
import { cn } from '../../lib/utils'
import { isoToDateInput, localDateToISO } from '../../data/courseSchedule'
import { courseRepo } from '../../data/repositories'
import type { Course } from '../../types'

const dayNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']

type ColorToken = Extract<Course['colorToken'], 'blue' | 'indigo' | 'emerald'>

const colorOptions: { value: ColorToken; label: string; swatch: string; ring: string }[] = [
  { value: 'blue', label: 'Kelas', swatch: 'bg-primary', ring: 'ring-primary' },
  { value: 'indigo', label: 'Praktikum/Lab', swatch: 'bg-indigo-400', ring: 'ring-indigo-400' },
  { value: 'emerald', label: 'Seminar', swatch: 'bg-success', ring: 'ring-success' },
]

interface FormState {
  name: string
  code: string
  lecturer: string
  room: string
  dayOfWeek: string
  startTime: string
  endTime: string
  colorToken: ColorToken
  recurring: boolean
  startDate: string
  endDate: string
}

const emptyForm = (dayOfWeek: number): FormState => ({
  name: '',
  code: '',
  lecturer: '',
  room: '',
  dayOfWeek: String(dayOfWeek),
  startTime: '08:00',
  endTime: '10:00',
  colorToken: 'blue',
  recurring: true,
  startDate: '',
  endDate: '',
})

interface AddEditClassModalProps {
  isOpen: boolean
  /** Kelas yang diedit; null = mode tambah. */
  course: Course | null
  defaultDayOfWeek: number
  onClose: () => void
  /** Dipanggil setelah simpan/hapus agar kalender & agenda langsung terbarui. */
  onSaved: () => void
}

/** Bentuk form awal dari kelas yang diedit, atau form kosong untuk mode tambah. */
function initialForm(course: Course | null, defaultDayOfWeek: number): FormState {
  if (!course) return emptyForm(defaultDayOfWeek)
  return {
    name: course.name,
    code: course.code === '-' ? '' : course.code,
    lecturer: course.lecturer === 'Belum diisi' ? '' : course.lecturer,
    room: course.room === '-' ? '' : course.room,
    dayOfWeek: String(course.dayOfWeek),
    startTime: course.startTime,
    endTime: course.endTime,
    colorToken: (course.colorToken === 'red' ? 'blue' : course.colorToken) as ColorToken,
    recurring: course.recurring,
    startDate: isoToDateInput(course.startDate),
    endDate: isoToDateInput(course.endDate),
  }
}

/**
 * Modal tambah/edit kelas (F-03): menyimpan definisi kelas (bukan instans
 * berulang) ke `courses`; kemunculan mingguan dihitung on-the-fly saat query.
 */
export function AddEditClassModal({
  isOpen,
  course,
  defaultDayOfWeek,
  onClose,
  onSaved,
}: AddEditClassModalProps) {
  const toast = useToast()
  // Komponen di-remount (via `key`) setiap kali modal dibuka, sehingga form
  // selalu dimulai dari kondisi bersih tanpa efek reset.
  const [form, setForm] = useState<FormState>(() => initialForm(course, defaultDayOfWeek))
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const isEditMode = course !== null

  const validate = (): string => {
    if (!form.name.trim()) return 'Nama mata kuliah wajib diisi.'
    if (!/^\d{2}:\d{2}$/.test(form.startTime) || !/^\d{2}:\d{2}$/.test(form.endTime)) {
      return 'Format jam harus HH:MM.'
    }
    if (form.endTime <= form.startTime) return 'Jam selesai harus setelah jam mulai.'
    if (form.recurring && form.startDate && form.endDate && form.endDate < form.startDate) {
      return 'Sampai tanggal harus setelah tanggal mulai.'
    }
    if (!form.recurring && !form.startDate) {
      return 'Pilih tanggal kelas untuk jadwal yang tidak berulang.'
    }
    return ''
  }

  const handleSubmit = async () => {
    const error = validate()
    if (error) {
      setFormError(error)
      return
    }

    setSaving(true)
    try {
      const payload = {
        code: form.code.trim() || '-',
        name: form.name.trim(),
        lecturer: form.lecturer.trim() || 'Belum diisi',
        room: form.room.trim() || '-',
        colorToken: form.colorToken,
        dayOfWeek: Number(form.dayOfWeek),
        startTime: form.startTime,
        endTime: form.endTime,
        recurring: form.recurring,
        startDate: form.startDate ? localDateToISO(form.startDate) : undefined,
        endDate: form.recurring && form.endDate ? localDateToISO(form.endDate) : undefined,
      }

      if (course) {
        await courseRepo.update(course.id, payload)
        toast.success('Kelas diperbarui', `${payload.name} • ${dayNames[payload.dayOfWeek]}`)
      } else {
        await courseRepo.create({ ...payload, createdAt: new Date().toISOString() })
        toast.success('Mata kuliah ditambahkan', `${payload.name} • ${dayNames[payload.dayOfWeek]}`)
      }

      onSaved()
      onClose()
    } catch {
      setFormError('Gagal menyimpan mata kuliah. Coba lagi.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!course) return
    setDeleting(true)
    try {
      const snapshot = course
      await courseRepo.delete(snapshot.id)
      onSaved()
      onClose()
      toast.success('Kelas dihapus', `"${snapshot.name}" dihapus dari jadwal.`, {
        label: 'Undo',
        onClick: () => {
          void (async () => {
            await courseRepo.restore(snapshot)
            onSaved()
          })()
        },
      })
    } catch {
      setFormError('Gagal menghapus kelas. Coba lagi.')
    } finally {
      setDeleting(false)
      setConfirmDelete(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditMode ? 'Edit Mata Kuliah' : 'Tambah Mata Kuliah'}
      description={
        form.recurring
          ? 'Kelas berulang setiap minggu pada hari yang dipilih.'
          : 'Kelas hanya berlangsung sekali pada tanggal yang dipilih.'
      }
    >
      <div className="space-y-4">
        <Input
          label="Nama Mata Kuliah"
          value={form.name}
          onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
          placeholder="Contoh: Matematika Diskrit"
        />

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Kode (opsional)"
            value={form.code}
            onChange={(e) => setForm((prev) => ({ ...prev, code: e.target.value }))}
            placeholder="IF-101"
          />
          <Input
            label="Ruang (opsional)"
            value={form.room}
            onChange={(e) => setForm((prev) => ({ ...prev, room: e.target.value }))}
            placeholder="A-301"
          />
        </div>

        <Input
          label="Dosen (opsional)"
          value={form.lecturer}
          onChange={(e) => setForm((prev) => ({ ...prev, lecturer: e.target.value }))}
          placeholder="Nama dosen"
        />

        <Select
          label="Hari"
          options={dayNames.map((label, index) => ({ value: String(index), label }))}
          value={form.dayOfWeek}
          onChange={(e) => setForm((prev) => ({ ...prev, dayOfWeek: e.target.value }))}
        />

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Jam Mulai"
            type="time"
            value={form.startTime}
            onChange={(e) => setForm((prev) => ({ ...prev, startTime: e.target.value }))}
          />
          <Input
            label="Jam Selesai"
            type="time"
            value={form.endTime}
            onChange={(e) => setForm((prev) => ({ ...prev, endTime: e.target.value }))}
          />
        </div>

        {/* Pengulangan mingguan */}
        <Toggle
          label="Ulangi setiap minggu"
          description="Kelas muncul otomatis tiap minggu pada hari yang sama"
          checked={form.recurring}
          onChange={(checked) => setForm((prev) => ({ ...prev, recurring: checked }))}
        />

        <div className="grid grid-cols-2 gap-3">
          <Input
            label={form.recurring ? 'Tanggal mulai (opsional)' : 'Tanggal kelas'}
            type="date"
            value={form.startDate}
            onChange={(e) => {
              const value = e.target.value
              setForm((prev) => {
                // Samakan hari otomatis saat jadwal sekali berjalan.
                if (!prev.recurring && value) {
                  return { ...prev, startDate: value, dayOfWeek: String(new Date(`${value}T00:00:00`).getDay()) }
                }
                return { ...prev, startDate: value }
              })
            }}
          />
          {form.recurring && (
            <Input
              label="Sampai tanggal (opsional)"
              type="date"
              value={form.endDate}
              onChange={(e) => setForm((prev) => ({ ...prev, endDate: e.target.value }))}
            />
          )}
        </div>

        {/* Kategori warna / tipe */}
        <div>
          <p className="text-label font-medium text-text mb-1.5">Kategori</p>
          <div className="grid grid-cols-3 gap-2">
            {colorOptions.map((option) => {
              const active = form.colorToken === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, colorToken: option.value }))}
                  className={cn(
                    'flex flex-col items-center gap-1.5 px-2 py-2.5 rounded-btn border-2 transition-all duration-100',
                    'focus:outline-none focus:ring-2 focus:ring-primary/30',
                    active
                      ? cn('border-primary bg-primary/10', option.ring)
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600',
                  )}
                  aria-pressed={active}
                >
                  <span className={cn('w-4 h-4 rounded-full', option.swatch)} aria-hidden="true" />
                  <span className="text-xs font-medium text-text text-center leading-tight">{option.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        {formError && (
          <p className="text-sm text-danger-strong" role="alert">
            {formError}
          </p>
        )}

        {/* Konfirmasi hapus (mode edit) */}
        {confirmDelete && course && (
          <div className="rounded-card border border-danger/30 bg-danger/5 p-3 space-y-2">
            <p className="text-sm text-text">
              Hapus <span className="font-bold">{course.name}</span>? Kelas ini akan hilang dari kalender dan agenda.
            </p>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" className="flex-1" onClick={() => setConfirmDelete(false)}>
                Batal
              </Button>
              <Button variant="destructive" size="sm" className="flex-1" onClick={handleDelete} loading={deleting}>
                Ya, Hapus
              </Button>
            </div>
          </div>
        )}

        <div className="flex items-center gap-2 pt-2">
          {isEditMode && !confirmDelete && (
            <Button
              variant="ghost"
              size="sm"
              className="text-danger-strong"
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 className="w-4 h-4 mr-1" />
              Hapus
            </Button>
          )}
          <div className="flex gap-2 flex-1">
            <Button variant="ghost" className="flex-1" onClick={onClose}>
              Batal
            </Button>
            <Button className="flex-1" onClick={handleSubmit} loading={saving} disabled={saving || deleting}>
              {isEditMode ? 'Simpan Perubahan' : 'Simpan Kelas'}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  )
}