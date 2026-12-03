import { type ReactNode, forwardRef } from 'react'
import { cn } from '../../lib/utils'
import { ChevronLeft } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../ui'

interface ScreenHeaderProps {
  title: string
  subtitle?: string
  showBack?: boolean
  backPath?: string
  actions?: ReactNode
  className?: string
}

export const ScreenHeader = forwardRef<HTMLDivElement, ScreenHeaderProps>(
  ({ title, subtitle, showBack = false, backPath, actions, className }, ref) => {
    const navigate = useNavigate()

    const handleBack = () => {
      if (backPath) {
        navigate(backPath)
      } else {
        navigate(-1)
      }
    }

    return (
      <header
        ref={ref}
        className={cn(
          'sticky top-0 z-30 bg-surface/95 backdrop-blur-sm border-b border-gray-100 dark:border-gray-800',
          // Safe-area atas sudah ditangani SafeAreaProvider di level shell.
          // Jangan pakai utilitas `safe-top` di sini: `padding-top: env(...)` akan
          // menimpa padding dari `py-*` dan membuat header tampak mepet ke atas.
          'px-4 pt-4 pb-4',
          className
        )}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            {showBack && (
              <Button
                variant="ghost"
                size="icon"
                onClick={handleBack}
                aria-label="Kembali"
                className="-ml-2"
              >
                <ChevronLeft size={24} />
              </Button>
            )}
            <div className="flex-1 min-w-0 space-y-1">
              <h1 className="text-heading font-bold text-text truncate">{title}</h1>
              {subtitle && (
                <p className="text-metadata text-gray-500 dark:text-gray-400 truncate">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          {actions && (
            <div className="flex items-center gap-2 flex-shrink-0">
              {actions}
            </div>
          )}
        </div>
      </header>
    )
  }
)

ScreenHeader.displayName = 'ScreenHeader'