import { Play, Target } from 'lucide-react'
import { Button, Card, Select } from '../../../components/ui'
import type { Task } from '../../../types'

interface FocusQuickStartProps {
  tasks: Task[]
  selectedTaskId: string
  onSelectTask: (taskId: string) => void
  onStart: () => void
}

/** Titik masuk cepat dari hub Fokus ke sesi fokus dengan pemilih tugas. */
export function FocusQuickStart({
  tasks,
  selectedTaskId,
  onSelectTask,
  onStart,
}: FocusQuickStartProps) {
  const hasTasks = tasks.length > 0

  return (
    <Card className="relative overflow-hidden bg-gradient-to-br from-primary to-primary/80 p-5 text-white dark:text-slate-950">
      <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-white/15 blur-2xl" />

      <div className="relative z-10">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-medium opacity-80">Masuk cepat</p>
            <h2 className="mt-0.5 text-heading font-bold">Mulai Sesi Fokus</h2>
            <p className="mt-1 text-sm opacity-80">
              Pilih tugas, lalu mulai blok fokus pertamamu hari ini.
            </p>
          </div>
          <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-white/15">
            <Target className="h-6 w-6" aria-hidden="true" />
          </div>
        </div>

        {hasTasks ? (
          <div className="mt-4 text-text">
            <Select
              aria-label="Pilih tugas untuk sesi fokus"
              label="Pilih tugas"
              value={selectedTaskId}
              onChange={(event) => onSelectTask(event.target.value)}
              options={tasks.map((task) => ({ value: task.id, label: task.title }))}
              placeholder="Pilih tugas"
              className="bg-white/95 dark:bg-gray-900/95"
            />
          </div>
        ) : (
          <p className="mt-4 rounded-xl bg-white/15 px-3 py-2 text-sm font-medium">
            Belum ada tugas aktif. Tambahkan tugas terlebih dahulu agar sesi fokus bisa dimulai.
          </p>
        )}

        <Button
          className="mt-4 w-full bg-white text-primary-strong hover:bg-white/90 dark:bg-slate-950 dark:text-white dark:hover:bg-slate-900"
          onClick={onStart}
          disabled={!hasTasks}
        >
          <Play className="mr-2 h-4 w-4" aria-hidden="true" />
          Mulai Sesi Fokus
        </Button>
      </div>
    </Card>
  )
}
