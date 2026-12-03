import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { cn } from '../../lib/utils'
import { Plus } from 'lucide-react'
import { Button } from '../ui'

interface FABProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon?: React.ReactNode
  position?: 'bottom-right' | 'bottom-center'
}

export const FAB = forwardRef<HTMLButtonElement, FABProps>(
  ({ className, icon, position = 'bottom-right', children, onClick, ...props }, ref) => {
    const positions = {
      'bottom-right': 'fixed bottom-20 right-[max(1rem,calc(50vw-240px+1rem))] z-40',
      'bottom-center': 'fixed bottom-20 left-1/2 -translate-x-1/2 z-40',
    }

    return (
      <Button
        ref={ref}
        variant="primary"
        size="lg"
        className={cn(
          'w-14 h-14 rounded-full p-0 flex items-center justify-center shadow-[0_4px_16px_rgba(37,99,235,0.4)]',
          positions[position],
          className
        )}
        onClick={onClick}
        {...props}
      >
        {icon || <Plus size={24} />}
        {children}
      </Button>
    )
  }
)

FAB.displayName = 'FAB'