import { useUIStore } from '../../state'
import { cn } from '../../lib/utils'
import { X, CheckCircle, AlertCircle, Info } from 'lucide-react'

interface Toast {
  id: string
  type: 'success' | 'error' | 'info' | 'warning'
  title: string
  message?: string
  action?: { label: string; onClick: () => void }
  duration?: number
}

const toastIcons = {
  success: <CheckCircle className="text-success-strong" size={20} />,
  error: <AlertCircle className="text-danger-strong" size={20} />,
  warning: <AlertCircle className="text-warning-strong" size={20} />,
  info: <Info className="text-primary-strong" size={20} />,
}

export function ToastContainer() {
  const { toasts, hideToast } = useUIStore()

  if (toasts.length === 0) return null

  return (
    <div className="fixed bottom-20 left-4 right-4 z-50 flex flex-col gap-2 md:bottom-4 md:right-4 md:left-auto md:w-80">
      {toasts.map((toast: Toast) => (
        <div
          key={toast.id}
          className={cn(
            'flex items-start gap-3 p-4 bg-surface rounded-card-lg shadow-[0_8px_24px_rgba(26,27,38,0.15)] animate-slide-up',
            'border-l-4',
            {
              'border-l-success': toast.type === 'success',
              'border-l-danger': toast.type === 'error',
              'border-l-warning': toast.type === 'warning',
              'border-l-primary': toast.type === 'info',
            }
          )}
          role="alert"
        >
          <div className="flex-shrink-0 mt-0.5">{toastIcons[toast.type]}</div>
          <div className="flex-1 min-w-0">
            <p className="text-label font-semibold text-text">{toast.title}</p>
            {toast.message && (
              <p className="text-metadata text-gray-500 dark:text-gray-400 mt-0.5">
                {toast.message}
              </p>
            )}
            {(() => {
              if (!toast.action) return null
              const { label, onClick } = toast.action
              return (
                <button
                  onClick={() => {
                    onClick()
                    hideToast(toast.id)
                  }}
                  className="mt-2 text-sm font-medium text-primary hover:underline"
                >
                  {label}
                </button>
              )
            })()}
          </div>
          <button
            onClick={() => hideToast(toast.id)}
            className="flex-shrink-0 text-gray-400 hover:text-text transition-colors"
            aria-label="Tutup"
          >
            <X size={18} />
          </button>
        </div>
      ))}
    </div>
  )
}

export function useToast() {
  const { showToast, hideToast } = useUIStore()

  return {
    success: (title: string, message?: string, action?: { label: string; onClick: () => void }) =>
      showToast({ type: 'success', title, message, action }),
    error: (title: string, message?: string, action?: { label: string; onClick: () => void }) =>
      showToast({ type: 'error', title, message, action }),
    warning: (title: string, message?: string, action?: { label: string; onClick: () => void }) =>
      showToast({ type: 'warning', title, message, action }),
    info: (title: string, message?: string, action?: { label: string; onClick: () => void }) =>
      showToast({ type: 'info', title, message, action }),
    hide: hideToast,
  }
}