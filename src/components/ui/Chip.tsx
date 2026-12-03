import { forwardRef, type HTMLAttributes } from 'react'
import { cn } from '../../lib/utils'

interface ChipProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'primary' | 'success' | 'warning' | 'danger' | 'neutral'
  size?: 'sm' | 'md'
  removable?: boolean
  onRemove?: () => void
}

export const Chip = forwardRef<HTMLSpanElement, ChipProps>(
  ({ className, variant = 'primary', size = 'md', removable, onRemove, children, ...props }, ref) => {
    const variants = {
      primary: 'chip-primary',
      success: 'chip-success',
      warning: 'chip-warning',
      danger: 'chip-danger',
      neutral: 'chip-neutral',
    }

    const sizes = {
      sm: 'px-2 py-0.5 text-xs',
      md: 'px-3 py-1 text-sm',
    }

    return (
      <span
        ref={ref}
        className={cn(
          'inline-flex items-center gap-1.5 font-medium rounded-chip transition-colors',
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      >
        {children}
        {removable && (
          <button
            type="button"
            onClick={onRemove}
            className="ml-1 p-0.5 rounded-full hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
            aria-label="Hapus"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        )}
      </span>
    )
  }
)

Chip.displayName = 'Chip'