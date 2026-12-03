import { type HTMLAttributes } from 'react'
import { cn } from '../../lib/utils'

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'primary' | 'success' | 'warning' | 'danger' | 'neutral'
  size?: 'sm' | 'md'
  /** Tampilkan titik indikator sebelum teks. */
  dot?: boolean
}

const variants: Record<NonNullable<BadgeProps['variant']>, { box: string; dot: string }> = {
  primary: { box: 'bg-primary/10 text-primary-strong', dot: 'bg-primary' },
  success: { box: 'bg-success/10 text-success-strong', dot: 'bg-success' },
  warning: { box: 'bg-warning/10 text-warning-strong', dot: 'bg-warning' },
  danger: { box: 'bg-danger/10 text-danger-strong', dot: 'bg-danger' },
  neutral: { box: 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300', dot: 'bg-gray-500' },
}

const sizes = {
  sm: 'px-2 py-0.5 text-xs',
  md: 'px-2.5 py-1 text-sm',
}

/** Label status kecil (mis. prioritas tugas). Berbeda dari Chip yang bisa removable. */
export function Badge({ variant = 'neutral', size = 'sm', dot = false, className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-chip font-medium whitespace-nowrap',
        variants[variant].box,
        sizes[size],
        className,
      )}
      {...props}
    >
      {dot && <span className={cn('h-1.5 w-1.5 rounded-full', variants[variant].dot)} aria-hidden="true" />}
      {children}
    </span>
  )
}
