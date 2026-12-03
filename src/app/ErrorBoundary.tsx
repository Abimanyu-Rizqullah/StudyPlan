import { Component, type ErrorInfo, type ReactNode } from 'react'

interface AppErrorBoundaryProps {
  children: ReactNode
}

interface AppErrorBoundaryState {
  error: Error | null
}

/**
 * Menangkap error render yang tidak terduga agar aplikasi tidak menampilkan
 * layar kosong. Error database yang terduga sudah ditangani di masing-masing
 * layar lewat komponen LoadError.
 */
export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[StudyPlan] Kesalahan UI tidak tertangani.', error, info.componentStack)
  }

  render(): ReactNode {
    if (!this.state.error) return this.props.children

    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-[var(--color-bg)] p-6 text-center text-[var(--color-text)]">
        <h1 className="text-heading font-bold text-text">Terjadi kesalahan</h1>
        <p className="max-w-sm text-sm text-gray-500 dark:text-gray-400">
          Muat ulang halaman. Jika masalah berulang, buka Bantuan → Reset Data Lokal.
        </p>
        <button type="button" className="btn-primary" onClick={() => window.location.reload()}>
          Muat ulang
        </button>
      </div>
    )
  }
}
