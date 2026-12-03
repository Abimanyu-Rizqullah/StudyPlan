import { startOfDay } from 'date-fns'
import type { Course } from '../types'

/**
 * Cek apakah sebuah definisi kelas menghasilkan kemunculan pada tanggal lokal
 * (zona waktu perangkat, di Indonesia = Asia/Jakarta).
 *
 * Recurrence dihitung on-the-fly: apps hanya menyimpan SATU baris definisi
 * (`courses`) dan tidak pernah menulis baris duplikat per minggu.
 * - Kelas berulang (`recurring: true`): muncul setiap minggu pada `dayOfWeek`
 *   selama masih berada dalam rentang `startDate`–`endDate` (opsional).
 * - Kelas tidak berulang: hanya muncul pada tanggal spesifik `startDate`.
 */
export function courseOccursOn(course: Course, date: Date): boolean {
  const day = startOfDay(date)
  const start = course.startDate ? startOfDay(new Date(course.startDate)) : null
  const end = course.endDate ? startOfDay(new Date(course.endDate)) : null

  if (course.recurring) {
    if (course.dayOfWeek !== date.getDay()) return false
    if (start && day.getTime() < start.getTime()) return false
    if (end && day.getTime() > end.getTime()) return false
    return true
  }

  return start !== null && start.getTime() === day.getTime()
}

/** Simpan tanggal (input `yyyy-MM-dd`) sebagai ISO string tengah malam lokal. */
export function localDateToISO(dateInput: string): string {
  return new Date(`${dateInput}T00:00:00`).toISOString()
}

/** Ambil bagian `yyyy-MM-dd` dari sebuah ISO string / date lokal. */
export function isoToDateInput(iso?: string): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}