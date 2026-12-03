import { useMemo, useRef, useState } from 'react'
import { CalendarPlus, FileUp, TriangleAlert } from 'lucide-react'
import { Button, Card, Modal, useToast } from '../../components/ui'
import { courseRepo } from '../../data/repositories'
import { isoToDateInput, localDateToISO } from '../../data/courseSchedule'
import { parseIcs } from '../../lib/ics/parseIcs'
import type { Course } from '../../types'

/** Baris pratinjau impor: acara ICS yang sudah dipetakan ke bentu ruang kelas. */
interface ImportRow {
  uid: string
  summary: string
  room: string
  dayOfWeek: number
  startTime: string
  endTime: string
  recurring: boolean
  firstDateInput: string
  untilDateInput?: string
  /** Sudah ada di kalender (dedupe `syncId` atau judul+jam sama). */
  alreadyExists: boolean
}

const dayNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']

interface IcsImportModalProps {
  isOpen: boolean
  onClose: () => void
  /** Dipanggil setelah impor berhasil agar kalender segera terbarui. */
  onImported: () => void | Promise<void>
}

/**
 * Impor jadwal dari berkas `.ics` (F-14).
 *
 * Parser berjalan sepenuhnya lokal (offline-friendly): berkah dibaca di
 * perangkat, dipetakan ke definisi kelas berulang, lalu disimpan sebagai
 * `course` dengan `syncId` = UID acara sehingga impor ulang tidak menambah
 * data ganda.
 */
export function IcsImportModal({ isOpen, onClose, onImported }: IcsImportModalProps) {
  const toast = useToast()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [rows, setRows] = useState<ImportRow[] | null>(null)
  const [parseError, setParseError] = useState('')
  const [importing, setImporting] = useState(false)
  const [selected, setSelected] = useState<Record<string, boolean>>({})

  const newRows = useMemo(() => (rows ?? []).filter((row) => !row.alreadyExists), [rows])
  const selectedCount = newRows.filter((row) => selected[row.uid]).length
  const availableCount = newRows.length
  const duplicateCount = (rows ?? []).length - availableCount

  const reset = () => {
    setRows(null)
    setParseError('')
    setSelected({})
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleClose = () => {
    reset()
    onClose()
  }

  const handleFile = async (file: File) => {
    setParseError('')
    try {
      const text = await file.text()
      const events = parseIcs(text)

      if (events.length === 0) {
        setParseError('Tidak ada peristiwa (VEVENT) yang bisa dibaca dari berkas ini.')
        setRows(null)
        return
      }

      const existing = await courseRepo.getAll()
      const existingSyncIds = new Set(
        existing
          .filter((course) => course.syncId)
          .map((course) => `${course.syncId}`),
      )
      const existingFingerprints = new Set(
        existing.map((course) => `${course.name.toLowerCase()}|${course.dayOfWeek}|${course.startTime}`),
      )

      const mapped: ImportRow[] = events.map((event) => {
        const fingerprint = `${event.summary.toLowerCase()}|${event.dayOfWeek}|${event.startTime}`
        return {
          uid: event.uid,
          summary: event.summary,
          room: event.location,
          dayOfWeek: event.dayOfWeek,
          startTime: event.startTime,
          endTime: event.endTime,
          recurring: event.recurring,
          firstDateInput: isoToDateInput(event.startISO),
          untilDateInput: event.untilISO ? isoToDateInput(event.untilISO) : undefined,
          alreadyExists: existingSyncIds.has(event.uid) || existingFingerprints.has(fingerprint),
        }
      })

      setRows(mapped)
      setSelected(
        Object.fromEntries(
          mapped
            .filter((row) => !row.alreadyExists)
            .map((row) => [row.uid, true] as const),
        ),
      )
    } catch {
      setParseError('Berkas tidak dapat dibaca. Pastikan formatnya .ics yang valid.')
    }
  }

  const handleImport = async () => {
    if (!rows) return
    const chosen = rows.filter((row) => selected[row.uid])
    if (chosen.length === 0) return

    setImporting(true)
    try {
      const now = new Date().toISOString()
      for (const row of chosen) {
        const course: Omit<Course, 'id'> = {
          code: '-',
          name: row.summary,
          lecturer: 'Belum diisi',
          room: row.room,
          colorToken: 'blue',
          dayOfWeek: row.dayOfWeek,
          startTime: row.startTime,
          endTime: row.endTime,
          recurring: row.recurring,
          // Kelas berulang mulai dari tanggal acara pertama; sekali-jalan juga
          // memakai tanggal itu sebagai penanda kemunculan.
          startDate: localDateToISO(row.firstDateInput),
          endDate: row.recurring && row.untilDateInput ? localDateToISO(row.untilDateInput) : undefined,
          syncId: row.uid,
          source: 'ics',
          createdAt: now,
        }
        await courseRepo.create(course)
      }
      toast.success('Jadwal diimpor', `${chosen.length} kelas ditambahkan dari berkas .ics.`)
      await onImported()
      handleClose()
    } catch {
      toast.error('Impor gagal', 'Sebagian jadwal mungkin belum tersimpan. Coba lagi.')
    } finally {
      setImporting(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Impor Jadwal (.ics)"
      description="Impor jadwal kuliah dari ekspor kalender Google Calendar, Outlook, atau SIAKAD."
      size="lg"
    >
      <div className="space-y-4">
        <input
          ref={fileInputRef}
          type="file"
          accept=".ics,text/calendar"
          className="hidden"
          aria-label="Pilih berkas jadwal .ics"
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) void handleFile(file)
          }}
        />

        {!rows && (
          <div className="rounded-card border-2 border-dashed border-gray-200 p-6 text-center dark:border-gray-700">
            <FileUp className="mx-auto mb-3 h-8 w-8 text-gray-400" aria-hidden="true" />
            <p className="text-sm text-gray-600 dark:text-gray-300">
              Pilih berkas <span className="font-medium">.ics</span> dari perangkatmu. Parsing
              dilakukan sepenuhnya di perangkat ini, tanpa koneksi internet.
            </p>
            <Button className="mt-3" onClick={() => fileInputRef.current?.click()}>
              Pilih Berkas
            </Button>
          </div>
        )}

        {parseError && (
          <div
            className="flex items-start gap-2 rounded-card bg-danger/10 p-3 text-sm text-danger-strong"
            role="alert"
          >
            <TriangleAlert className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden="true" />
            <span>{parseError}</span>
          </div>
        )}

        {rows && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {availableCount} kelas baru siap diimpor
                {duplicateCount > 0 && ` · ${duplicateCount} sudah ada (dilewati)`}
              </p>
              <Button variant="ghost" size="sm" onClick={reset}>
                Ganti Berkas
              </Button>
            </div>

            <div className="max-h-72 space-y-2 overflow-y-auto">
              {rows.map((row) => (
                <label
                  key={`${row.uid}-${row.startTime}`}
                  className={`flex items-start gap-3 rounded-card border p-3 transition-colors ${
                    row.alreadyExists
                      ? 'border-gray-200 opacity-60 dark:border-gray-700'
                      : 'cursor-pointer border-gray-200 hover:border-primary/40 dark:border-gray-700'
                  }`}
                >
                  <input
                    type="checkbox"
                    className="mt-1 h-4 w-4"
                    checked={row.alreadyExists ? false : (selected[row.uid] ?? false)}
                    disabled={row.alreadyExists}
                    onChange={(event) =>
                      setSelected((prev) => ({ ...prev, [row.uid]: event.target.checked }))
                    }
                    aria-label={`Impor ${row.summary}`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-medium text-text">{row.summary}</h3>
                      {row.alreadyExists && (
                        <span className="rounded-chip bg-gray-100 px-2 py-0.5 text-xs text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                          Sudah ada
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {dayNames[row.dayOfWeek]} • {row.startTime}–{row.endTime}
                      {row.recurring ? ' • berulang mingguan' : ' • sekali jadwal'}
                    </p>
                    {row.room && row.room !== '-' && (
                      <p className="text-xs text-gray-400 dark:text-gray-500">{row.room}</p>
                    )}
                  </div>
                </label>
              ))}
            </div>

            <Card className="bg-primary/5">
              <div className="flex items-start gap-3">
                <CalendarPlus className="mt-0.5 h-5 w-5 flex-shrink-0 text-primary" aria-hidden="true" />
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  Kelas hasil impor ditandai sumber <span className="font-medium">.ics</span> dengan
                  kunci unik (UID). Mengimpor berkah yang sama lagi tidak akan membuat data ganda —
                  kamu bisa menambah mata kuliah baru langsung dari kalender bila perlu.
                </p>
              </div>
            </Card>
          </>
        )}

        <div className="flex gap-2 pt-1">
          <Button variant="ghost" className="flex-1" onClick={handleClose}>
            Batal
          </Button>
          <Button
            className="flex-1"
            onClick={() => void handleImport()}
            loading={importing}
            disabled={!rows || availableCount === 0 || selectedCount === 0}
          >
            Impor {selectedCount > 0 ? selectedCount : ''} Kelas
          </Button>
        </div>
      </div>
    </Modal>
  )
}

export default IcsImportModal