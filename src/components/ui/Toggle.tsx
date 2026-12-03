import { forwardRef, type InputHTMLAttributes, useId } from 'react'
import { cn } from '../../lib/utils'

type ToggleSize = 'sm' | 'md' | 'lg'

interface ToggleProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange' | 'size'> {
  label?: string
  description?: string
  size?: ToggleSize
  onChange?: (checked: boolean) => void
}

const trackSizes: Record<ToggleSize, string> = {
  sm: 'w-8 h-5',
  md: 'w-11 h-6',
  lg: 'w-14 h-7',
}

const thumbSizes: Record<ToggleSize, string> = {
  sm: 'w-4 h-4',
  md: 'w-5 h-5',
  lg: 'w-6 h-6',
}

/** Kelas translate literal agar terdeteksi Tailwind. */
const thumbChecked: Record<ToggleSize, string> = {
  sm: 'peer-checked:translate-x-3',
  md: 'peer-checked:translate-x-5',
  lg: 'peer-checked:translate-x-7',
}

export const Toggle = forwardRef<HTMLInputElement, ToggleProps>(
  ({ className, label, description, size = 'md', id: providedId, onChange, ...props }, ref) => {
    const generatedId = useId()
    const id = providedId || generatedId

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (onChange) {
        onChange(e.target.checked)
      }
    }

    return (
      <label className={cn('flex items-start gap-3 cursor-pointer', className)}>
        <div className="relative flex items-center">
          <input
            ref={ref}
            type="checkbox"
            id={id}
            className="peer absolute h-0 w-0 appearance-none opacity-0"
            onChange={handleChange}
            {...props}
          />
          <div
            className={cn(
              'relative rounded-full bg-gray-200 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-primary/30',
              'dark:bg-gray-700',
              'peer-checked:bg-primary',
              trackSizes[size],
            )}
          />
          <div
            className={cn(
              'absolute left-0.5 top-0.5 rounded-full bg-white shadow-sm transition-transform duration-200',
              thumbSizes[size],
              thumbChecked[size],
            )}
          />
        </div>
        {(label || description) && (
          <div className="flex-1 min-w-0 mt-0.5">
            {label && (
              <span className="block text-label font-medium text-text">{label}</span>
            )}
            {description && (
              <span className="block text-metadata text-gray-500 dark:text-gray-400">{description}</span>
            )}
          </div>
        )}
      </label>
    )
  }
)

Toggle.displayName = 'Toggle'
