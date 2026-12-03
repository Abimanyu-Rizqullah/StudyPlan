/**
 * Asisten AI Auto Task Breakdown (F-15).
 *
 * Aturan keamanan dari plan: kunci API TIDAK boleh ada di klien. Semua
 * permintaan model LLM dilewatkan ke backend proxy yang URL-nya dibaca dari
 * `VITE_AI_PROXY_URL`. Bila proxy belum dikonfigurasi, pengguna offline, atau
 * kuota/panggilan gagal, aplikasi otomatis memakai pemecahan berbasis aturan
 * lokal sehingga fitur tetap berguna tanpa jaringan.
 */

export interface BreakdownInput {
  title: string
  /** Estimasi total tugas (menit) — dipakai membagi durasi tiap langkah. */
  estimateMin: number
  priority?: 'low' | 'medium' | 'high'
}

export interface BreakdownStep {
  /** Judul langkah dari AI/aturan lokal. */
  title: string
  /** Estimasi menit untuk langkah ini. */
  minutes: number
}

export type BreakdownSource = 'ai' | 'local'

export interface BreakdownResult {
  source: BreakdownSource
  steps: BreakdownStep[]
  /** Penjelasan asal langkah (Bahasa Indonesia) untuk ditampilkan di UI. */
  note: string
}

const RATE_LIMIT_KEY = 'studyplan:ai-breakdown:ratelimit'
const MAX_CALLS_PER_WINDOW = 5
const RATE_WINDOW_MS = 60_000
const REQUEST_TIMEOUT_MS = 10_000

const PROXY_URL = (import.meta.env.VITE_AI_PROXY_URL as string | undefined)?.trim() ?? ''

/** Proxy AI dikonfigurasi (punya URL backend) — tanpa ini hanya mode lokal. */
export function isAiProxyConfigured(): boolean {
  return PROXY_URL.length > 0
}

interface RateLimitState {
  timestamps: number[]
}

function readRateLimit(): number[] {
  try {
    const raw = localStorage.getItem(RATE_LIMIT_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as RateLimitState
    if (!parsed || !Array.isArray(parsed.timestamps)) return []
    return parsed.timestamps.filter((value) => typeof value === 'number')
  } catch {
    return []
  }
}

function writeRateLimit(timestamps: number[]): void {
  try {
    localStorage.setItem(RATE_LIMIT_KEY, JSON.stringify({ timestamps } satisfies RateLimitState))
  } catch {
    // storage penuh / mode privat — rate limit dilewati, tidak fatal.
  }
}

/** Sisa kuota panggilan AI dalam menit berjalan (maks 5/menit). */
export function remainingAiQuota(now: number = Date.now()): number {
  const active = readRateLimit().filter((stamp) => now - stamp < RATE_WINDOW_MS)
  return Math.max(0, MAX_CALLS_PER_WINDOW - active.length)
}

function consumeQuota(): void {
  const now = Date.now()
  const active = readRateLimit().filter((stamp) => now - stamp < RATE_WINDOW_MS)
  active.push(now)
  writeRateLimit(active)
}

/* ---------- Pemecahan aturan lokal (fallback offline) ---------- */

interface LocalRule {
  match: RegExp
  steps: string[]
}

/** Rekues pola kerja akademik yang paling sering muncul di tugas mahasiswa. */
const LOCAL_RULES: LocalRule[] = [
  {
    match: /laporan|makalah|paper|essay|skripsi/i,
    steps: [
      'Cari & baca referensi',
      'Susun kerangka dokumen',
      'Tulis bagian utama',
      'Revisi & periksa format',
    ],
  },
  {
    match: /presentasi|slide|ppt|demos/i,
    steps: [
      'Tentukan alur & poin utama',
      'Buat slide ringkasan',
      'Siapkan catatan pembicara',
      'Latihan presentasi',
    ],
  },
  {
    match: /praktikum|lab|jaringan|program|kode|coding/i,
    steps: [
      'Pahami soal & spesifikasi',
      'Buat rancangan/kerangka kode',
      'Implementasi & uji coba',
      'Perbaiki bug & dokumentasikan',
    ],
  },
  {
    match: /project|proyek|aplikasi|sistem|desain/i,
    steps: [
      'Tentukan scope & kebutuhan',
      'Rancang struktur/solusi',
      'Bangun bagian inti',
      'Uji & rapikan hasil',
    ],
  },
  {
    match: /ujian|uts|uas|kuis|exam/i,
    steps: [
      'Petakan materi & bobot',
      'Pelajari bagian bobot besar',
      'Kerjakan latihan soal',
      'Review kesalahan akhir',
    ],
  },
]

const GENERIC_STEPS = [
  'Pahami bahan & arahan',
  'Kerjakan bagian inti',
  'Periksa hasil',
  'Rapikan & siap kumpul',
]

/** Bobot pembagian waktu per posisi langkah (total 1). */
const DISTRIBUTION = [0.25, 0.3, 0.3, 0.15]

function localBreakdown(input: BreakdownInput): BreakdownStep[] {
  const steps =
    LOCAL_RULES.find((rule) => rule.match.test(input.title))?.steps ?? GENERIC_STEPS
  const total = Math.max(20, Math.round(input.estimateMin) || 60)

  // Bagi beban sesuai bobot, bulatkan ke 5 menit, sisakan ke langkah terakhir.
  const minutes = steps.map((_step, index) =>
    Math.max(5, Math.round((total * (DISTRIBUTION[index] ?? 0.2)) / 5) * 5),
  )
  const allocated = minutes.reduce((sum, value) => sum + value, 0)
  minutes[minutes.length - 1] = Math.max(5, total - allocated + minutes[minutes.length - 1])

  return steps.map((title, index) => ({ title, minutes: minutes[index] }))
}

/* ---------- Pemanggilan proxy backend ---------- */

interface ProxyStepPayload {
  step_title?: unknown
  estimated_minutes?: unknown
  title?: unknown
  minutes?: unknown
}

/** Normalisasi bentuk respons yang berbeda-beda menjadi langkah terstruktur. */
function parseProxySteps(payload: unknown): BreakdownStep[] | null {
  const rawSteps = Array.isArray(payload)
    ? payload
    : Array.isArray((payload as { steps?: unknown })?.steps)
      ? ((payload as { steps: unknown[] }).steps)
      : Array.isArray((payload as { subtasks?: unknown })?.subtasks)
        ? ((payload as { subtasks: unknown[] }).subtasks)
        : null

  if (!rawSteps) return null

  const steps: BreakdownStep[] = []
  for (const entry of rawSteps) {
    const item = entry as ProxyStepPayload
    const title = item.step_title ?? item.title
    if (typeof title !== 'string' || !title.trim()) continue
    const rawMinutes = item.estimated_minutes ?? item.minutes
    const minutes = typeof rawMinutes === 'number' && rawMinutes > 0 ? Math.round(rawMinutes) : 15
    steps.push({ title: title.trim(), minutes: Math.max(5, Math.min(240, minutes)) })
  }
  return steps.length > 0 ? steps : null
}

/**
 * Pecah tugas menjadi langkah-langkah. Mengembalikan sumber langkah ('ai'
 * atau 'local') agar UI bisa memberi tahu pengguna mana yang dipakai.
 */
export async function requestBreakdown(input: BreakdownInput): Promise<BreakdownResult> {
  const title = input.title.trim()

  // Judul terlalu pendek → pemecahan lokal lebih berguna daripada panggilan AI.
  if (title.length < 3) {
    return {
      source: 'local',
      steps: localBreakdown(input),
      note: 'Judul terlalu singkat — memakai pemecahan aturan lokal.',
    }
  }

  if (!isAiProxyConfigured()) {
    return {
      source: 'local',
      steps: localBreakdown(input),
      note: 'Proxy AI belum dikonfigurasi (VITE_AI_PROXY_URL). Memakai pemecahan aturan lokal.',
    }
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      source: 'local',
      steps: localBreakdown(input),
      note: 'Mode offline — memakai pemecahan aturan lokal.',
    }
  }

  if (remainingAiQuota() <= 0) {
    return {
      source: 'local',
      steps: localBreakdown(input),
      note: 'Batas penggunaan AI (5 permintaan/menit) tercapai. Memakai pemecahan aturan lokal.',
    }
  }

  try {
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

    const response = await fetch(PROXY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title,
        estimateMin: Math.max(5, Math.round(input.estimateMin) || 60),
        priority: input.priority ?? 'medium',
        // Bahasa eksplisit agar jawaban tetap Bahasa Indonesia.
        language: 'id',
      }),
      signal: controller.signal,
    })
    window.clearTimeout(timeout)

    if (!response.ok) {
      // Kuota/limit proxy → jatuh ke mode lokal agar pengguna tetap bisa lanjut.
      if (response.status === 429) {
        return {
          source: 'local',
          steps: localBreakdown(input),
          note: 'Kuota AI di proxy habis (429). Memakai pemecahan aturan lokal.',
        }
      }
      return {
        source: 'local',
        steps: localBreakdown(input),
        note: `Proxy AI merespons ${response.status}. Memakai pemecahan aturan lokal.`,
      }
    }

    consumeQuota()
    const steps = parseProxySteps(await response.json())
    if (!steps) {
      return {
        source: 'local',
        steps: localBreakdown(input),
        note: 'Format jawaban proxy tidak sesuai. Memakai pemecahan aturan lokal.',
      }
    }

    return {
      source: 'ai',
      steps,
      note: `${steps.length} langkah dihasilkan AI lewat proxy backend.`,
    }
  } catch (error) {
    const aborted = error instanceof DOMException && error.name === 'AbortError'
    return {
      source: 'local',
      steps: localBreakdown(input),
      note: aborted
        ? 'Permintaan AI melewati batas waktu. Memakai pemecahan aturan lokal.'
        : 'Proxy AI tidak dapat dijangkau. Memakai pemecahan aturan lokal.',
    }
  }
}

export default requestBreakdown