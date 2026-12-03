/**
 * Pengambilan data Google Classroom (F-08).
 *
 * Dipakai hanya bila `VITE_GOOGLE_CLIENT_ID` terisi dan pengguna memberi izin
 * via popup GIS. Semua permintaan REST memakai token akses yang hanya hidup di
 * memori — tidak ada kunci API di bundel dan tidak ada token yang disimpan.
 */

import type { ExternalCourse, ExternalSnapshot, ExternalTaskWork } from './types'

const API_BASE = 'https://classroom.googleapis.com/v1'

interface GoogleCourse {
  id: string
  name?: string
  section?: string
  room?: string
  descriptionHeading?: string
  enrollmentCode?: string
  alternateLink?: string
  courseState?: string
}

interface GoogleCourseWork {
  id: string
  courseId: string
  title?: string
  description?: string
  dueDate?: { year?: number; month?: number; day?: number }
  dueTime?: { hours?: number; minutes?: number }
  workType?: string
  state?: string
}

/** Normalisasi hari: Classroom tidak menyediakan jadwal, jadi kelas dibuat sebagai entri mingguan generik. */
function defaultDayOfWeek(): number {
  return 1 // Senin — jadwal detail diperbaiki pengguna lewat kalender.
}

function mapCourse(course: GoogleCourse): ExternalCourse | null {
  if (!course.id || !course.name) return null
  return {
    syncId: course.id,
    code: course.section?.slice(0, 12) || course.id.slice(0, 8).toUpperCase(),
    name: course.name,
    lecturer: course.descriptionHeading || 'Belum diisi',
    room: course.room || '-',
    dayOfWeek: defaultDayOfWeek(),
    startTime: '08:00',
    endTime: '10:00',
    recurring: true,
  }
}

function mapWork(work: GoogleCourseWork, courses: ExternalCourse[]): ExternalTaskWork | null {
  if (!work.id || !work.title) return null
  if (work.state && work.state !== 'PUBLISHED') return null

  let dueAt: string | undefined
  if (work.dueDate?.year && work.dueDate.month && work.dueDate.day) {
    const due = new Date(
      work.dueDate.year,
      work.dueDate.month - 1,
      work.dueDate.day,
      work.dueTime?.hours ?? 23,
      work.dueTime?.minutes ?? 59,
      0,
      0,
    )
    dueAt = due.toISOString()
  }

  const parent = courses.find((course) => course.syncId === work.courseId)

  return {
    syncId: work.id,
    title: work.title,
    courseSyncId: parent?.syncId,
    dueAt,
    priority: work.workType === 'EXAM' ? 'high' : 'medium',
    estimateMin: work.workType === 'EXAM' ? 120 : 60,
    description: work.description,
  }
}

async function fetchJson<T>(url: string, token: string): Promise<T> {
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!response.ok) {
    throw new Error(`Google API ${response.status} untuk ${url}`)
  }
  return (await response.json()) as T
}

/**
 * Tarik daftar kelas + coursework milik pengguna. Scope Classroom hanya
 * mengembalikan kelas tempat pengguna terdaftar sebagai siswa/guru.
 */
export async function fetchClassroomSnapshot(token: string): Promise<ExternalSnapshot> {
  const profile = await fetchJson<{ emailAddress?: string }>(
    'https://www.googleapis.com/oauth2/v3/userinfo',
    token,
  )

  const coursesResponse = await fetchJson<{ courses?: GoogleCourse[] }>(
    `${API_BASE}/courses?courseStates=ACTIVE&pageSize=50`,
    token,
  )
  const courses = (coursesResponse.courses ?? []).map(mapCourse).filter((c): c is ExternalCourse => c !== null)

  const works: ExternalTaskWork[] = []
  for (const course of courses) {
    const workResponse = await fetchJson<{ courseWork?: GoogleCourseWork[] }>(
      `${API_BASE}/courses/${course.syncId}/courseWork?pageSize=50`,
      token,
    )
    for (const work of workResponse.courseWork ?? []) {
      const mapped = mapWork(work, courses)
      if (mapped) works.push(mapped)
    }
  }

  return {
    mode: 'live',
    accountEmail: profile.emailAddress,
    courses,
    works,
    note: 'Data ditarik langsung dari Google Classroom.',
  }
}