import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { cn } from '../../lib/utils'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'destructive' | 'outline'
  size?: 'sm' | 'md' | 'lg' | 'icon'
  loading?: boolean
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', loading, disabled, children, ...props }, ref) => {
    const baseStyles = 'inline-flex items-center justify-center font-semibold transition-all duration-100 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-primary/20'
    
    const variants = {
      primary: 'bg-primary text-white dark:text-slate-950 hover:bg-primary/90',
      secondary: 'bg-primary-container text-primary-strong hover:bg-primary-container/80',
      ghost: 'text-primary hover:bg-primary/10',
      destructive: 'bg-danger-solid text-white hover:bg-danger-solid/90',
      outline: 'border-2 border-primary text-primary hover:bg-primary/5',
    }

    // Gunakan kelas font-size standar (bukan `text-label`) agar tailwind-merge
    // tidak salah menganggapnya sebagai warna teks dan membuang `text-white`.
    const sizes = {
      sm: 'px-3 py-1.5 text-sm rounded-btn',
      md: 'px-6 py-3 text-sm rounded-btn',
      lg: 'px-8 py-4 text-base rounded-btn-lg',
      icon: 'p-2 rounded-full',
    }

    return (
      <button
        ref={ref}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        disabled={disabled || loading}
        {...props}
      >
        {loading && (
          <svg className="animate-spin -ml-1 mr-2 h-4 w-4" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
        )}
        {children}
      </button>
    )
  }
)

Button.displayName = 'Button'