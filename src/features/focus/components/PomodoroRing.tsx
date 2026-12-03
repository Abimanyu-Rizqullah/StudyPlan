import { COPY } from '../../../constants/copy'

interface PomodoroRingProps {
  /** Sisa waktu blok aktif dalam ms. */
  remainingMs: number
  /** Total durasi blok aktif dalam ms. */
  totalMs: number
  /** Sesi pomodoro aktif (1-based). */
  sessionIndex: number
  totalCycles: number
}

function formatClock(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000))
  const minutes = Math.floor(totalSec / 60)
  const seconds = totalSec % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

/**
 * Lingkaran progres pomodoro (SVG) + sisa waktu, label "SISA",
 * chip "100% Fokus", dan penanda "Sesi Pomodoro n dari m".
 */
export function PomodoroRing({ remainingMs, totalMs, sessionIndex, totalCycles }: PomodoroRingProps) {
  const radius = 110
  const circumference = 2 * Math.PI * radius
  const progress = totalMs > 0 ? Math.min(100, Math.max(0, ((totalMs - remainingMs) / totalMs) * 100)) : 0

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-64 h-64">
        <svg className="w-full h-full transform -rotate-90" viewBox="0 0 256 256" aria-hidden="true">
          <circle cx="128" cy="128" r={radius} fill="none" stroke="currentColor" strokeWidth="8" className="text-gray-100 dark:text-gray-800" />
          <circle
            cx="128"
            cy="128"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="8"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - progress / 100)}
            strokeLinecap="round"
            className="text-primary transition-all duration-1000 ease-linear"
            style={{ filter: 'drop-shadow(0 4px 12px rgba(37,99,235,0.4))' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider">{COPY.focus.remaining}</span>
          <span className="text-5xl font-bold text-text tabular-nums" data-testid="focus-remaining">
            {formatClock(remainingMs)}
          </span>
          <span className="text-sm text-primary font-medium mt-2">⚡ {COPY.focus.fullFocus}</span>
        </div>
      </div>
      <p className="mt-3 text-sm font-medium text-gray-500 dark:text-gray-400">
        {COPY.focus.sessionOf
          .replace('{current}', String(sessionIndex))
          .replace('{total}', String(totalCycles))}
      </p>
    </div>
  )
}

export default PomodoroRing