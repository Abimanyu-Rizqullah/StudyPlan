/**
 * Deteksi bentrok alarm dengan jadwal kuliah (PRD §6.1 — Silent/DND).
 *
 * Web tidak dapat melewati mode DND perangkat, sehingga saat alarm jatuh pada
 * jam kuliah pengguna diberi perilaku "getar saja" (tanpa suara) alih-alih
 * alarm berbunyi di tengah kelas.
 */

import { courseOccursOn } from '../data/courseSchedule'
import type { Course } from '../types'

/** "HH:mm" → menit sejak tengah malam. */
function toMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number)
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return 0
  return hours * 60 + minutes
}

/** True bila `date` (termasuk komponen tanggal) jatuh di dalam salah satu kelas. */
export function hasClassAt(courses: Course[], date: Date): boolean {
  const minutesOfDay = date.getHours() * 60 + date.getMinutes()
  return courses.some((course) => {
    if (!courseOccursOn(course, date)) return false
    const start = toMinutes(course.startTime)
    const end = toMinutes(course.endTime)
    return minutesOfDay >= start && minutesOfDay < end
  })
}

/** Kelas yang bentrok pada waktu tertentu (untuk pesan pada layar alarm). */
export function findClassAt(courses: Course[], date: Date): Course | null {
  const minutesOfDay = date.getHours() * 60 + date.getMinutes()
  return (
    courses.find((course) => {
      if (!courseOccursOn(course, date)) return false
      return minutesOfDay >= toMinutes(course.startTime) && minutesOfDay < toMinutes(course.endTime)
    }) ?? null
  )
}