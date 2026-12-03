import { forwardRef, type HTMLAttributes } from 'react'
import { cn } from '../../lib/utils'

interface ProgressBarProps extends HTMLAttributes<HTMLDivElement> {
  value: number
  max?: number
  size?: 'sm' | 'md' | 'lg'
  variant?: 'primary' | 'success' | 'warning' | 'danger'
  showLabel?: boolean
}

export const ProgressBar = forwardRef<HTMLDivElement, ProgressBarProps>(
  (
    {
      className,
      value,
      max = 100,
      size = 'md',
      variant = 'primary',
      showLabel = false,
      children,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledBy,
      ...props
    },
    ref,
  ) => {
    const percentage = Math.min(Math.max((value / max) * 100, 0), 100)

    const sizes = {
      sm: 'h-1.5',
      md: 'h-2.5',
      lg: 'h-4',
    }

    const variants = {
      primary: 'bg-primary',
      success: 'bg-success',
      warning: 'bg-warning',
      danger: 'bg-danger',
    }

    return (
      <div ref={ref} className={cn('w-full', className)} {...props}>
        <div className={cn('relative w-full bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden', sizes[size])}>
          <div
            className={cn(
              'h-full rounded-full transition-all duration-300 ease-out',
              variants[variant]
            )}
            style={{ width: `${percentage}%` }}
            role="progressbar"
            aria-label={ariaLabelledBy ? undefined : ariaLabel ?? 'Progres'}
            aria-labelledby={ariaLabelledBy}
            aria-valuenow={value}
            aria-valuemin={0}
            aria-valuemax={max}
          />
        </div>
        {showLabel && (
          <div className="flex justify-between mt-1 text-metadata text-gray-500 dark:text-gray-400">
            <span>{value}</span>
            <span>{max}</span>
          </div>
        )}
        {children}
      </div>
    )
  }
)

ProgressBar.displayName = 'ProgressBar'