import {
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from 'date-fns'
import { id as localeId } from 'date-fns/locale'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '../../components/ui'
import { coursesOnDate, dateKey, tasksOnDate } from './agenda'
import type { Course, Task } from '../../types'

const weekDays = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']

interface MonthCalendarCardProps {
  currentMonth: Date
  selectedDate: Date
  courses: Course[]
  tasks: Task[]
  onPrevMonth: () => void
  onNextMonth: () => void
  onToday: () => void
  onSelectDate: (date: Date) => void
}

/**
 * Kartu kalender bulanan (F-03): pemilih bulan & tahun, tombol "Hari ini",
 * navigasi bulan, baris nama hari Sen–Min, matriks 7×5–6 dengan
 * dot biru = ada kelas dan dot oranye = ada tenggat tugas (bisa berpasangan).
 */
export function MonthCalendarCard({
  currentMonth,
  selectedDate,
  courses,
  tasks,
  onPrevMonth,
  onNextMonth,
  onToday,
  onSelectDate,
}: MonthCalendarCardProps) {
  const monthStart = startOfMonth(currentMonth)
  const days = eachDayOfInterval({
    start: startOfWeek(monthStart, { weekStartsOn: 1 }),
    end: endOfWeek(endOfMonth(currentMonth), { weekStartsOn: 1 }),
  })
  const monthLabel = format(currentMonth, 'MMMM yyyy', { locale: localeId })

  return (
    <div className="bg-surface rounded-card-lg shadow-card p-4">
      {/* Header pemilih bulan + tahun */}
      <div className="flex items-center justify-between mb-3">
        <Button variant="ghost" size="icon" onClick={onPrevMonth} aria-label="Bulan sebelumnya">
          <ChevronLeft size={20} />
        </Button>
        <div className="flex items-center gap-2 min-w-0">
          <CalendarDays className="w-5 h-5 text-primary flex-shrink-0" aria-hidden="true" />
          <h2 className="text-heading font-bold text-text truncate capitalize" data-testid="month-label">
            {monthLabel}
          </h2>
        </div>
        <Button variant="ghost" size="icon" onClick={onNextMonth} aria-label="Bulan berikutnya">
          <ChevronRight size={20} />
        </Button>
      </div>

      <div className="flex justify-center mb-3">
        <Button variant="secondary" size="sm" onClick={onToday}>
          Hari ini
        </Button>
      </div>

      {/* Baris nama hari */}
      <div className="grid grid-cols-7 gap-1 mb-1">
        {weekDays.map((day) => (
          <div key={day} className="text-center text-sm font-medium text-gray-500 dark:text-gray-400 py-2">
            {day}
          </div>
        ))}
      </div>

      {/* Grid tanggal 7x5–6 */}
      <div key={monthLabel} className="grid grid-cols-7 gap-1 animate-fade-in">
        {days.map((day) => {
          const isCurrentMonth = isSameMonth(day, currentMonth)
          const isToday = isSameDay(day, new Date())
          const isSelected = isSameDay(day, selectedDate)
          const hasClass = coursesOnDate(courses, day).length > 0
          const hasDeadline = tasksOnDate(tasks, day).length > 0

          return (
            <button
              key={dateKey(day)}
              type="button"
              onClick={() => onSelectDate(day)}
              className={`
                relative aspect-square min-h-11 rounded-xl flex items-center justify-center
                text-sm transition-all duration-100 active:scale-95
                focus:outline-none focus:ring-2 focus:ring-primary/30
                ${isSelected
                  ? 'bg-primary text-white dark:text-slate-950 font-bold shadow-soft'
                  : isToday
                    ? 'bg-primary/10 text-primary-strong font-bold'
                    : isCurrentMonth
                      ? 'text-text'
                      : 'text-gray-400 dark:text-gray-600'}
                ${!isSelected && isCurrentMonth ? 'hover:bg-gray-100 dark:hover:bg-gray-800' : ''}
              `}
              aria-label={format(day, 'EEEE, d MMMM yyyy', { locale: localeId })}
              aria-current={isToday ? 'date' : undefined}
              aria-pressed={isSelected}
            >
              <span>{day.getDate()}</span>
              {(hasClass || hasDeadline) && (
                <span className="absolute bottom-1 left-1/2 -translate-x-1/2 flex gap-0.5" aria-hidden="true">
                  {hasClass && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-white dark:bg-slate-950' : 'bg-primary'}`}
                    />
                  )}
                  {hasDeadline && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-white dark:bg-slate-950' : 'bg-warning'}`}
                    />
                  )}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}