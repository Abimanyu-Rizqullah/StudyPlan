/**
 * Mode simulasi terstruktur (F-08).
 *
 * Dipakai bila `VITE_GOOGLE_CLIENT_ID` belum dikonfigurasi, pengguna offline,
 * atau popup Google gagal dibuka. Datanya deterministik (tidak acak) supaya
 * perilaku sync, dedupe, dan dialog konflik bisa diuji konsisten tanpa
 * jaringan. Semua teks ditandai jelas sebagai simulasi agar tidak menipu.
 */

import type { ExternalSnapshot, ExternalCourse, ExternalTaskWork } from './types'

/** Offset hari dari "hari ini" untuk tenggat simulasi. */
function dueInDays(days: number, hour = 23): string {
  const date = new Date()
  date.setDate(date.getDate() + days)
  date.setHours(hour, 30, 0, 0)
  return date.toISOString()
}

const SIMULATED_COURSES: ExternalCourse[] = [
  {
    syncId: 'sim-course-pemweb',
    code: 'PEMWEB',
    name: 'Pemrograman Web',
    lecturer: 'Dr. Andi Prasetyo',
    room: 'Lab 3',
    dayOfWeek: 2,
    startTime: '08:00',
    endTime: '10:00',
    recurring: true,
  },
  {
    syncId: 'sim-course-strukdat',
    code: 'STRUKDAT',
    name: 'Struktur Data',
    lecturer: 'Siti Rahayu, M.Kom.',
    room: 'R-201',
    dayOfWeek: 3,
    startTime: '13:00',
    endTime: '15:00',
    recurring: true,
  },
  {
    syncId: 'sim-course-matdis',
    code: 'MATDIS',
    name: 'Matematika Diskrit',
    lecturer: 'Budi Santoso, M.Sc.',
    room: 'A-105',
    dayOfWeek: 4,
    startTime: '10:00',
    endTime: '12:00',
    recurring: true,
  },
]

const SIMULATED_WORKS: ExternalTaskWork[] = [
  {
    syncId: 'sim-work-laporan1',
    title: 'Laporan Praktikum 1 — HTML Dasar',
    courseSyncId: 'sim-course-pemweb',
    dueAt: dueInDays(3),
    priority: 'high',
    estimateMin: 90,
    description: 'Buat halaman profil sederhana sesuai spesifikasi.',
  },
  {
    syncId: 'sim-work-kuis-strukdat',
    title: 'Kuis Linked List',
    courseSyncId: 'sim-course-strukdat',
    dueAt: dueInDays(1, 8),
    priority: 'medium',
    estimateMin: 45,
  },
  {
    syncId: 'sim-work-tugas-matdis',
    title: 'Tugas Himpunan & Relasi',
    courseSyncId: 'sim-course-matdis',
    dueAt: dueInDays(6),
    priority: 'medium',
    estimateMin: 120,
  },
  {
    syncId: 'sim-work-utm-pemweb',
    title: 'Ujian Tengah Semester — Pemrograman Web',
    courseSyncId: 'sim-course-pemweb',
    dueAt: dueInDays(9),
    priority: 'high',
    estimateMin: 180,
  },
]

/** Snapshot simulasi; identitas akun ditandai eksplisit. */
export function buildSimulatedSnapshot(accountEmail = 'mahasiswa@kampus.ac.id'): ExternalSnapshot {
  return {
    mode: 'simulation',
    accountEmail,
    courses: SIMULATED_COURSES.map((course) => ({ ...course })),
    works: SIMULATED_WORKS.map((work) => ({ ...work })),
    note: 'Mode simulasi (offline / belum dikonfigurasi). Data contoh dipakai agar alur sinkronisasi & penanganan konflik dapat diuji tanpa Google API.',
  }
}