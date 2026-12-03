import { Modal } from '../../../components/ui'
import { COPY } from '../../../constants/copy'
import { AlertTriangle } from 'lucide-react'

interface ExitFocusDialogProps {
  isOpen: boolean
  onContinue: () => void
  onExit: () => void
}

/**
 * Dialog konfirmasi keluar dari Focus Mode (F-06). Keluar lebih awal
 * mengakhiri sesi dengan status `incomplete` (tanpa XP/streak).
 */
export function ExitFocusDialog({ isOpen, onContinue, onExit }: ExitFocusDialogProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onContinue}
      title={COPY.focus.exitTitle}
      description={COPY.focus.exitDescription}
      size="md"
    >
      <div className="flex flex-col items-center text-center gap-4">
        <div className="w-16 h-16 rounded-full bg-warning/10 flex items-center justify-center">
          <AlertTriangle className="w-8 h-8 text-warning-strong" aria-hidden="true" />
        </div>
        <p className="text-sm text-gray-500 dark:text-gray-400">{COPY.focus.exitDescription}</p>
        <div className="flex gap-3 w-full">
          <button
            type="button"
            onClick={onContinue}
            className="flex-1 px-4 py-3 rounded-btn border-2 border-primary text-primary font-semibold text-sm
              hover:bg-primary/5 transition-colors focus:outline-none focus:ring-2 focus:ring-primary/30"
          >
            {COPY.focus.exitContinue}
          </button>
          <button
            type="button"
            onClick={onExit}
            className="flex-1 px-4 py-3 rounded-btn bg-danger-solid text-white font-semibold text-sm
              hover:bg-danger-solid/90 transition-colors focus:outline-none focus:ring-2 focus:ring-danger/30"
          >
            {COPY.focus.exitConfirm}
          </button>
        </div>
      </div>
    </Modal>
  )
}

export default ExitFocusDialog