import { type HTMLAttributes } from 'react'
import { cn } from '../../lib/utils'

interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'text' | 'circle' | 'rect'
}

const variants = {
  text: 'h-4 w-full rounded',
  circle: 'h-10 w-10 rounded-full',
  rect: 'h-24 w-full rounded-card',
}

/** Placeholder saat data lokal masih dimuat. */
export function Skeleton({ variant = 'text', className, ...props }: SkeletonProps) {
  return (
    <div
      className={cn('animate-pulse bg-gray-200 dark:bg-gray-800', variants[variant], className)}
      aria-hidden="true"
      {...props}
    />
  )
}

/** Baris skeleton siap pakai untuk daftar tugas/jadwal. */
export function SkeletonRow({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center gap-3 rounded-card bg-surface p-3 shadow-soft', className)}>
      <Skeleton variant="circle" className="h-10 w-10" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-3 w-1/3" />
      </div>
    </div>
  )
}
