import { Card, Chip } from '../../../components/ui'
import type { WeeklyStudyDay } from '../../../lib/gamification'

interface WeeklyStudyChartProps {
  days: WeeklyStudyDay[]
  targetHours: number
}

/**
 * Bar chart ringan (div + CSS) untuk jam belajar Sen–Min.
 * Memakai skala dinamis, garis benchmark target harian, dan tooltip nilai
 * yang muncul saat bar di-hover atau difokus dengan keyboard.
 */
export function WeeklyStudyChart({ days, targetHours }: WeeklyStudyChartProps) {
  const maxHours = Math.max(...days.map((day) => day.hours), 0)
  const chartMax = Math.max(targetHours * 1.25, maxHours * 1.1, 1)
  const targetBottom = Math.min((targetHours / chartMax) * 100, 96)
  const hasData = days.some((day) => day.hours > 0)
  const totalHours = Math.round(days.reduce((sum, day) => sum + day.hours, 0) * 10) / 10

  return (
    <Card>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-label font-semibold text-text">Jam Belajar Mingguan</h2>
          <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
            Total {totalHours} jam minggu ini
          </p>
        </div>
        <Chip variant="warning" size="sm">
          Target {targetHours} jam/hari
        </Chip>
      </div>

      {!hasData && (
        <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">
          Belum ada sesi fokus selesai. Mulai sesi pertamamu untuk melihat rekap di sini.
        </p>
      )}

      <div className="flex gap-2" role="img" aria-label={`Grafik jam belajar Senin sampai Minggu, total ${totalHours} jam`}>
        <div className="flex h-40 w-7 flex-col justify-between pb-6 text-right text-[10px] text-gray-400 dark:text-gray-500">
          <span>{Math.round(chartMax)}j</span>
          <span>{Math.round(chartMax / 2)}j</span>
          <span>0j</span>
        </div>

        <div className="relative h-40 flex-1">
          <div className="pointer-events-none absolute inset-x-0 bottom-6 top-0 flex flex-col justify-between">
            <div className="border-t border-dashed border-gray-200 dark:border-gray-700" />
            <div className="border-t border-dashed border-gray-200 dark:border-gray-700" />
            <div className="border-t border-gray-200 dark:border-gray-700" />
          </div>

          <div
            className="pointer-events-none absolute inset-x-0 z-10 border-t-2 border-dashed border-warning"
            style={{ bottom: `calc(1.5rem + ${targetBottom * 0.72}%)` }}
          >
            <span className="absolute -top-4 right-0 rounded bg-warning/10 px-1.5 py-0.5 text-[10px] font-semibold text-warning-strong">
              Target {targetHours} jam
            </span>
          </div>

          <div className="absolute inset-0 flex items-end justify-between gap-1">
            {days.map((day) => {
              const heightPercent = (day.hours / chartMax) * 100
              return (
                <div
                  key={day.dateKey}
                  className="group relative flex h-full flex-1 flex-col items-center justify-end"
                  tabIndex={0}
                  aria-label={`${day.day}: ${day.hours} jam`}
                >
                  <div
                    className={`w-full max-w-[1.75rem] rounded-t-md transition-all duration-500 ${
                      day.isToday ? 'bg-primary' : day.hours >= targetHours ? 'bg-success' : 'bg-primary/55'
                    }`}
                    style={{ height: `${Math.max(heightPercent, day.hours > 0 ? 3 : 0) * 0.72}%` }}
                  />

                  <div className="pointer-events-none absolute bottom-full z-20 mb-1 hidden whitespace-nowrap rounded-md bg-gray-900 px-2 py-1 text-[10px] font-semibold text-white shadow-lg group-hover:block group-focus:block dark:bg-gray-100 dark:text-gray-900">
                    {day.day}: {day.hours} jam
                  </div>

                  <span
                    className={`mt-1.5 text-xs font-medium ${
                      day.isToday ? 'text-primary-strong' : 'text-gray-500 dark:text-gray-400'
                    }`}
                  >
                    {day.day}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-center gap-4 text-xs text-gray-500 dark:text-gray-400">
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-primary" aria-hidden="true" />
          Aktual
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-0 w-4 border-t-2 border-dashed border-warning" aria-hidden="true" />
          Target {targetHours} jam
        </span>
      </div>
    </Card>
  )
}
