import { type ReactNode, useId } from 'react'
import { cn } from '../../lib/utils'

interface SegmentedControlOption {
  value: string
  label: string
  icon?: ReactNode
  count?: number
}

interface SegmentedControlProps {
  options: SegmentedControlOption[]
  value: string
  onChange: (value: string) => void
  className?: string
  fullWidth?: boolean
}

export function SegmentedControl({ options, value, onChange, className, fullWidth = true }: SegmentedControlProps) {
  const groupId = useId()

  return (
    <div
      role="radiogroup"
      aria-labelledby={groupId}
      className={cn(
        'flex bg-gray-100 dark:bg-gray-800 rounded-chip p-1 gap-1',
        fullWidth ? 'w-full' : 'inline-flex',
        className
      )}
    >
      {options.map((option) => (
        <button
          key={option.value}
          role="radio"
          aria-checked={value === option.value}
          aria-labelledby={`${groupId}-${option.value}`}
          onClick={() => onChange(option.value)}
          className={cn(
            'flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-[inherit]',
            'text-sm font-medium transition-all duration-200',
            'focus:outline-none focus:ring-2 focus:ring-primary/20 focus:ring-offset-2 focus:ring-offset-surface',
            value === option.value
              ? 'bg-white dark:bg-gray-900 text-primary shadow-soft'
              : 'text-gray-600 dark:text-gray-300 hover:text-text'
          )}
          id={`${groupId}-${option.value}`}
        >
          {option.icon && <span aria-hidden="true">{option.icon}</span>}
          <span>{option.label}</span>
          {option.count !== undefined && (
            <span className={cn(
              'px-1.5 py-0.5 rounded-full text-xs font-semibold',
              value === option.value
                ? 'bg-primary/20 text-primary-strong'
                : 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
            )}>
              {option.count}
            </span>
          )}
        </button>
      ))}
    </div>
  )
}