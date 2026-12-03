import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Button, Card, EmptyState, LoadError, Skeleton, SkeletonRow } from '../../components/ui'
import { ScreenHeader } from '../../components/layout'
import { Calendar as CalendarIcon, FileUp, GraduationCap, ChevronRight, Plus } from 'lucide-react'
import { addMonths, format, isSameMonth, subMonths } from 'date-fns'
import { id as localeId } from 'date-fns/locale'
import { AddEditClassModal } from './AddEditClassModal'
import { LegendRow } from './LegendRow'
import { MonthCalendarCard } from './MonthCalendarCard'
import { ScheduleCard } from './ScheduleCard'
import { SyncPill } from './SyncPill'
import { IcsImportModal } from './IcsImportModal'
import { OverloadBanner } from './OverloadBanner'
import { WorkPlanSection } from './WorkPlanSection'
import { buildAgenda } from './agenda'
import { courseRepo, taskRepo } from '../../data/repositories'
import { useGoogleSyncStore, useSettingsStore } from '../../state'
import { ROUTES } from '../../constants/routes'
import { findAvailableGaps } from '../../lib/scheduling/gapFinder'
import type { Course, Task } from '../../types'

/**
 * F-03 — Kalender & Jadwal Perkuliahan: kalender bulanan dengan dot indikator,
 * agenda harian (kelas berulang + tenggat tugas), modal tambah/edit kelas,
 * pill sinkronisasi Google Classroom (status UI saja), serta seksi
 * "Rencana Pengerjaan" & banner beban terlalu padat (Fase 6 / F-07 + F-09 UI).
 */
export function CalendarScreen() {
  const [currentMonth, setCurrentMonth] = useState(() => new Date())
  const [selectedDate, setSelectedDate] = useState(() => new Date())
  const [courses, setCourses] = useState<Course[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingCourse, setEditingCourse] = useState<Course | null>(null)
  const [importOpen, setImportOpen] = useState(false)
  const { settings } = useSettingsStore()
  const syncStatus = useGoogleSyncStore((state) => state.status)
  const runSync = useGoogleSyncStore((state) => state.runSync)
  const resetSync = useGoogleSyncStore((state) => state.reset)
  const syncing = syncStatus === 'loading' || syncStatus === 'applying'

  const handleSync = () => {
    resetSync()
    void runSync()
  }

  // Preferensi penjadwalan dari settings (default 4 jam & 07.00–22.00).
  const scheduleOptions = useMemo(
    () => ({
      workloadThresholdHours: settings?.workloadThresholdHours ?? 4,
      activeStartHour: settings?.activeHoursStart ?? 7,
      activeEndHour: settings?.activeHoursEnd ?? 22,
    }),
    [settings?.workloadThresholdHours, settings?.activeHoursStart, settings?.activeHoursEnd],
  )

  // Mesin rekomendasi: komputasi murni, di-memo agar tidak jalan tiap render.
  const plan = useMemo(
    () => findAvailableGaps(courses, tasks, scheduleOptions),
    [courses, tasks, scheduleOptions],
  )

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      setLoading(true)
      setLoadFailed(false)
      try {
        const [allCourses, allTasks] = await Promise.all([courseRepo.getAll(), taskRepo.getAll()])
        if (cancelled) return
        setCourses(allCourses)
        setTasks(allTasks)
      } catch (error) {
        if (cancelled) return
        console.error('[StudyPlan] Gagal memuat kalender.', error)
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

  // Skeleton konsisten dengan layar Tugas selama data lokal dimuat.
  if (loading) {
    return (
      <div className="flex flex-col min-h-full">
        <ScreenHeader title="Jadwal & Kalender" subtitle="Memuat jadwal..." />
        <div className="screen-scroll">
          <Card>
            <Skeleton className="h-48 w-full rounded-card" />
          </Card>
          <div className="space-y-3" aria-hidden="true">
            <SkeletonRow />
            <SkeletonRow />
            <SkeletonRow />
          </div>
          <p className="sr-only" role="status">
            Memuat kalender dan jadwal kuliah…
          </p>
        </div>
      </div>
    )
  }

  // Muat ulang data setiap kelas disimpan/dihapus supaya matriks bulan,
  // dot indikator, dan agenda diperbarui real-time.
  const refresh = async () => {
    const [allCourses, allTasks] = await Promise.all([courseRepo.getAll(), taskRepo.getAll()])
    setCourses(allCourses)
    setTasks(allTasks)
  }

  if (loadFailed) {
    return (
      <div className="flex flex-col min-h-full">
        <ScreenHeader title="Jadwal & Kalender" subtitle="Gagal memuat jadwal" />
        <div className="screen-scroll">
          <LoadError onRetry={() => setReloadKey((key) => key + 1)} />
        </div>
      </div>
    )
  }

  const agenda = buildAgenda(courses, tasks, selectedDate)
  const selectedLabel = format(selectedDate, 'EEEE, d MMMM yyyy', { locale: localeId })

  const goToToday = () => {
    const today = new Date()
    setCurrentMonth(today)
    setSelectedDate(today)
  }

  const handleSelectDate = (date: Date) => {
    setSelectedDate(date)
    // Ketuk tanggal dari bulan lain (leading/trailing) ikut menggeser tampilan.
    if (!isSameMonth(date, currentMonth)) setCurrentMonth(date)
  }

  const openAddClass = () => {
    setEditingCourse(null)
    setModalOpen(true)
  }

  const openEditClass = (course: Course) => {
    setEditingCourse(course)
    setModalOpen(true)
  }

  const closeModal = () => {
    setModalOpen(false)
    setEditingCourse(null)
  }

  return (
    <div className="flex flex-col min-h-full">
      <ScreenHeader title="Jadwal & Kalender" subtitle="Kelola kuliah, praktikum & tenggat" />

      <div className="screen-scroll">
        <MonthCalendarCard
          currentMonth={currentMonth}
          selectedDate={selectedDate}
          courses={courses}
          tasks={tasks}
          onPrevMonth={() => setCurrentMonth((month) => subMonths(month, 1))}
          onNextMonth={() => setCurrentMonth((month) => addMonths(month, 1))}
          onToday={goToToday}
          onSelectDate={handleSelectDate}
        />

        <LegendRow />

        <SyncPill
          connected
          syncing={syncing}
          lastSyncedAt={settings?.lastGoogleSyncAt}
          onSync={handleSync}
        />

        {/* Banner peringatan beban terlalu padat (F-09 UI) */}
        <OverloadBanner
          overloadedDays={plan.overloadedDays}
          courses={courses}
          tasks={tasks}
          options={scheduleOptions}
          onApplied={refresh}
        />

        <div className="flex gap-2">
          <Button className="flex-1" onClick={openAddClass}>
            <Plus className="w-4 h-4 mr-1" />
            Tambah Kelas
          </Button>
          <Button
            variant="secondary"
            className="flex-1"
            aria-label="Impor jadwal dari berkas .ics"
            onClick={() => setImportOpen(true)}
          >
            <FileUp className="w-4 h-4 mr-1" />
            Impor .ics
          </Button>
        </div>

        {/* Pintasan ke Simulator IPK & analisis bobot RPS (F-16). */}
        <Link
          to={ROUTES.ipkSimulator}
          className="block rounded-card-lg bg-surface p-4 shadow-card transition-all duration-100 active:scale-[0.98]"
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center flex-shrink-0">
              <GraduationCap className="w-5 h-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-label font-semibold text-text truncate">Simulator IPK & Bobot RPS</p>
              <p className="text-metadata text-gray-500 dark:text-gray-400 truncate">
                Hitung prediksi IPK dari SKS dan bobot penilaian
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-400 flex-shrink-0" aria-hidden="true" />
          </div>
        </Link>

        {/* Agenda harian untuk selectedDate */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <CalendarIcon className="w-5 h-5 text-primary flex-shrink-0" aria-hidden="true" />
            <h2 className="text-heading font-bold text-text truncate">Agenda · {selectedLabel}</h2>
            <Badge variant="primary" size="sm">
              {agenda.length} kegiatan
            </Badge>
          </div>

          {agenda.length === 0 ? (
            <Card>
              <EmptyState
                icon={<CalendarIcon className="w-8 h-8" />}
                title="Belum ada agenda"
                description="Tambahkan kelas atau tugas untuk tanggal ini agar rencanamu rapi."
                action={{ label: 'Tambah Kelas', onClick: openAddClass }}
              />
            </Card>
          ) : (
            <div className="space-y-3">
              {agenda.map((item) => (
                <ScheduleCard
                  key={item.kind === 'class' ? `class-${item.course.id}` : `task-${item.task.id}`}
                  item={item}
                  onEditClass={openEditClass}
                />
              ))}
            </div>
          )}
        </div>

        {/* Rekomendasi waktu pengerjaan (Fase 6 / F-07 UI) */}
        <WorkPlanSection
          blocks={plan.blocks}
          unplannedTaskIds={plan.unplannedTaskIds}
          courses={courses}
          tasks={tasks}
          onSaved={refresh}
        />
      </div>

      <AddEditClassModal
        // Remount saat modal dibuka agar form selalu dimulai dari kondisi bersih
        // (tanpa efek reset yang memicu render berantai).
        key={modalOpen ? (editingCourse?.id ?? 'new') : 'closed'}
        isOpen={modalOpen}
        course={editingCourse}
        defaultDayOfWeek={selectedDate.getDay()}
        onClose={closeModal}
        onSaved={refresh}
      />

      {/* Impor jadwal dari berkas kalender .ics (F-14). */}
      <IcsImportModal
        isOpen={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={refresh}
      />
    </div>
  )
}