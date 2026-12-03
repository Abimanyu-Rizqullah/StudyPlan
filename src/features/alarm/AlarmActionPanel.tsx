import { Button } from '../../components/ui'
import { COPY } from '../../constants/copy'
import { CheckCircle, RotateCcw, Zap } from 'lucide-react'

interface AlarmActionPanelProps {
  onStartFocus: () => void
  onSnooze: () => void
  onMarkDone: () => void
  onDismiss: () => void
  disabled?: boolean
}

/**
 * Panel 4 tindakan alarm (F-05): Mulai Focus Mode (aksi utama),
 * Tunda 15 Menit, Tandai Selesai, serta tautan Abaikan.
 */
export function AlarmActionPanel({
  onStartFocus,
  onSnooze,
  onMarkDone,
  onDismiss,
  disabled = false,
}: AlarmActionPanelProps) {
  return (
    <div className="w-full max-w-md mx-auto space-y-3">
      <Button onClick={onStartFocus} className="w-full" size="lg" variant="primary" disabled={disabled}>
        <Zap className="w-5 h-5 mr-2" aria-hidden="true" />
        {COPY.alarm.start}
      </Button>

      <div className="grid grid-cols-2 gap-3">
        <Button variant="secondary" onClick={onSnooze} disabled={disabled}>
          <RotateCcw className="w-5 h-5 mr-2" aria-hidden="true" />
          {COPY.alarm.snooze}
        </Button>
        <Button variant="secondary" onClick={onMarkDone} disabled={disabled}>
          <CheckCircle className="w-5 h-5 mr-2" aria-hidden="true" />
          {COPY.alarm.markDone}
        </Button>
      </div>

      <Button variant="ghost" onClick={onDismiss} className="w-full" disabled={disabled}>
        {COPY.alarm.dismiss}
      </Button>
    </div>
  )
}

export default AlarmActionPanel