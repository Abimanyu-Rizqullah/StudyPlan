import { format, isSameDay } from 'date-fns'
import type { Course, Task } from '../../types'
import { courseOccursOn } from '../../data/courseSchedule'

export type AgendaItem =
  | { kind: 'class'; time: string; course: Course }
  | { kind: 'task'; time: string; task: Task }

/** Semua kelas yang berlangsung pada tanggal tertentu (termasuk yang berulang mingguan). */
export function coursesOnDate(courses: Course[], date: Date): Course[] {
  return courses.filter((course) => courseOccursOn(course, date))
}

/** Semua tugas yang tenggatnya jatuh pada tanggal tertentu (bandingkan tanggal lokal). */
export function tasksOnDate(tasks: Task[], date: Date): Task[] {
  return tasks.filter((task) => task.deadline && isSameDay(new Date(task.deadline), date))
}

/**
 * Agenda satu tanggal: jadwal kelas + tugas dengan tenggat di tanggal yang sama,
 * digabung dan diurutkan berdasarkan waktu (HH:mm, jam lokal).
 */
export function buildAgenda(courses: Course[], tasks: Task[], date: Date): AgendaItem[] {
  const classItems: AgendaItem[] = coursesOnDate(courses, date).map((course) => ({
    kind: 'class',
    time: course.startTime,
    course,
  }))

  const taskItems: AgendaItem[] = tasksOnDate(tasks, date).map((task) => ({
    kind: 'task',
    time: format(new Date(task.deadline), 'HH:mm'),
    task,
  }))

  return [...classItems, ...taskItems].sort((a, b) => a.time.localeCompare(b.time))
}

/** Kunci stabil per tanggal lokal (untuk key list & penanda hari). */
export function dateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}