import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ScreenHeader } from '@/components/layout'
import { Button } from '@/components/ui'
import { ROUTES } from '@/constants/routes'
import { Sparkles } from 'lucide-react'

interface PlaceholderScreenProps {
  title: string
  subtitle?: string
  description?: string
  backPath?: string
  children?: ReactNode
}

/**
 * Halaman sementara untuk rute yang sudah ditautkan tetapi fiturnya
 * dijadwalkan pada fase berikutnya. Menjaga agar tidak ada link 404.
 */
export function PlaceholderScreen({
  title,
  subtitle,
  description = 'Halaman ini akan tersedia di iterasi berikutnya.',
  backPath = ROUTES.home,
  children,
}: PlaceholderScreenProps) {
  return (
    <div className="flex min-h-screen flex-col">
      <ScreenHeader title={title} subtitle={subtitle} showBack backPath={backPath} />

      <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
          <Sparkles className="h-8 w-8 text-primary" aria-hidden="true" />
        </div>
        <p className="max-w-xs text-label leading-relaxed text-gray-600 dark:text-gray-300">
          {description}
        </p>

        {children && <div className="mt-6 w-full max-w-sm text-left">{children}</div>}

        <Link to={backPath} className="mt-8 w-full max-w-sm">
          <Button className="w-full" variant="secondary">
            Kembali
          </Button>
        </Link>
      </div>
    </div>
  )
}
