import { type ReactNode } from 'react'

/**
 * Menerapkan safe-area atas/kiri/kanan pada shell.
 * Inset bawah ditangani BottomNav agar tidak terhitung dua kali.
 */
export function SafeAreaProvider({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
      }}
    >
      {children}
    </div>
  )
}
