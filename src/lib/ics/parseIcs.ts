/**
 * Parser berkas kalender `.ics` (F-14).
 *
 * Dipakai untuk mengimpor jadwal kuliah dari ekspor kalender (Google
 * Calendar, Outlook, SIAKAD) ke aplikasi. Parser ini murni lokal — tidak ada
 * permintaan jaringan — sehingga tetap jalan saat offline.
 *
 * Bentuk yang dikenali: VEVENT dengan `SUMMARY`, `LOCATION`, `DTSTART`,
 * `DTEND`, dan `RRULE` (FREQ=WEEKLY;BYDAY=...;UNTIL=...). Line folding RFC
 * 5545 (baris lanjutan diawali spasi) ditangani sebelum parsing.
 */

/** Satu peristiwa kalender hasil parsing. */
export interface IcsEvent {
  /** UID acara — dipakai sebagai `syncId` agar impor ulang tidak menggandakan. */
  uid: string
  summary: string
  location: string
  /** Waktu mulai/akhir ISO (hari rapat untuk acara seharian penuh). */
  startISO: string
  endISO: string
  /** 0 = Minggu … 6 = Sabtu (berdasar waktu lokal acara pertama). */
  dayOfWeek: number
  /** "HH:mm" lokal. */
  startTime: string
  endTime: string
  /** Berulang mingguan (RRULE FREQ=WEEKLY). */
  recurring: boolean
  /** Tanggal akhir recurrences (ISO) bila RRULE UNTIL tersedia. */
  untilISO?: string
  /** Acara seharian penuh. */
  allDay: boolean
}

/** Gabungan kolom & nilai dari sebuah properti ICS. */
interface IcsProperty {
  name: string
  params: Record<string, string>
  value: string
}

/** Buka lipatan baris (RFC 5545 §3.1) dan buang komentar. */
function unfold(input: string): string[] {
  const rawLines = input.split(/\r\n|\n|\r/)
  const lines: string[] = []
  for (const line of rawLines) {
    if (!line) continue
    if (line.startsWith(' ')) {
      // Baris lanjutan: gabung ke baris sebelumnya tanpa spasi.
      const previous = lines[lines.length - 1]
      if (previous !== undefined) lines[lines.length - 1] = previous + line.slice(1)
      continue
    }
    lines.push(line)
  }
  return lines
}

/** Pisahkan `NAMA;PARAM=nilai;...:isi` menjadi komponen terstruktur. */
function parseProperty(line: string): IcsProperty | null {
  const colon = line.indexOf(':')
  if (colon < 0) return null

  const head = line.slice(0, colon)
  const value = line.slice(colon + 1).trim()
  const parts = head.split(';')
  const name = parts[0].trim().toUpperCase()
  if (!name) return null

  const params: Record<string, string> = {}
  for (const part of parts.slice(1)) {
    const eq = part.indexOf('=')
    if (eq < 0) continue
    const key = part.slice(0, eq).trim().toUpperCase()
    params[key] = part.slice(eq + 1).trim()
  }

  return { name, params, value }
}

const ICS_DATE = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/

/** Parsing nilai tanggal ICS → `Date` lokal (atau UTC bila akhiran Z). */
function parseIcsDate(value: string): { date: Date; allDay: boolean } | null {
  const match = ICS_DATE.exec(value.trim())
  if (!match) return null

  const [, year, month, day, hours, minutes, seconds, utc] = match
  const y = Number(year)
  const mo = Number(month)
  const d = Number(day)

  if (hours === undefined) return { date: new Date(y, mo - 1, d), allDay: true }
  const h = Number(hours)
  const mi = Number(minutes)
  const s = Number(seconds)

  if (utc) return { date: new Date(Date.UTC(y, mo - 1, d, h, mi, s)), allDay: false }
  // Waktu "floating" (tanpa Z) diperlakukan sebagai waktu lokal perangkat.
  return { date: new Date(y, mo - 1, d, h, mi, s), allDay: false }
}

function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

/** Format "HH:mm" lokal (skema jam yang dipakai entitas `Course`). */
function formatHM(date: Date): string {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`
}

/** Ambil parameter RRULE penting untuk mapping kelas berulang. */
function parseRRule(value: string): { freq: string; byDay: number[]; until?: string } | null {
  const params: Record<string, string> = {}
  for (const chunk of value.split(';')) {
    const [key, raw] = chunk.split('=')
    if (!key || raw === undefined) continue
    params[key.trim().toUpperCase()] = raw.trim()
  }

  const freq = params.FREQ ?? ''
  const byDayMap: Record<string, number> = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 }
  const byDay = (params.BYDAY ?? '')
    .split(',')
    .map((day) => byDayMap[day.trim().toUpperCase()])
    .filter((day): day is number => typeof day === 'number')

  return { freq, byDay, until: params.UNTIL }
}

/**
 * Parsing isi berkas `.ics` menjadi daftar peristiwa.
 * Peristiwa tanpa judul atau waktu mulai yang tidak bisa dibaca dilewati.
 */
export function parseIcs(input: string): IcsEvent[] {
  const lines = unfold(input)
  const events: IcsEvent[] = []

  let inEvent = false
  let uid = ''
  let summary = ''
  let location = ''
  let start: { date: Date; allDay: boolean } | null = null
  let endValue = ''
  let rrule = ''

  const flush = () => {
    if (!inEvent) return
    inEvent = false

    const title = summary || 'Kegiatan tanpa judul'
    if (!start) return

    const startISO = start.date.toISOString()
    let endISO = startISO
    if (endValue) {
      const parsedEnd = parseIcsDate(endValue)
      if (parsedEnd && parsedEnd.date.getTime() > start.date.getTime()) {
        endISO = parsedEnd.date.toISOString()
      }
    }

    const recurrence = rrule ? parseRRule(rrule) : null
    const byDay = recurrence?.byDay ?? []

    let untilISO: string | undefined
    if (recurrence?.until) {
      const untilDate = parseIcsDate(recurrence.until)
      if (untilDate) untilISO = untilDate.date.toISOString()
    }

    events.push({
      uid: uid || `${title}-${startISO}`,
      summary: title,
      location: location || '-',
      startISO,
      endISO,
      dayOfWeek: byDay.length > 0 ? byDay[0] : start.date.getDay(),
      startTime: formatHM(start.date),
      endTime: formatHM(new Date(endISO)),
      recurring: recurrence?.freq.toUpperCase() === 'WEEKLY',
      untilISO,
      allDay: start.allDay,
    })

    uid = ''
    summary = ''
    location = ''
    start = null
    endValue = ''
    rrule = ''
  }

  for (const line of lines) {
    const property = parseProperty(line)
    if (!property) continue

    switch (property.name) {
      case 'BEGIN':
        if (property.value.toUpperCase() === 'VEVENT') {
          inEvent = true
          uid = ''
          summary = ''
          location = ''
          start = null
          endValue = ''
          rrule = ''
        }
        break
      case 'END':
        if (property.value.toUpperCase() === 'VEVENT') flush()
        break
      case 'UID':
        if (inEvent) uid = property.value
        break
      case 'SUMMARY':
        if (inEvent) summary = property.value
        break
      case 'LOCATION':
        if (inEvent) location = property.value
        break
      case 'DTSTART':
        if (inEvent) start = parseIcsDate(property.value)
        break
      case 'DTEND':
        if (inEvent) endValue = property.value
        break
      case 'RRULE':
        if (inEvent) rrule = property.value
        break
      default:
        break
    }
  }

  return events
}

export default parseIcs