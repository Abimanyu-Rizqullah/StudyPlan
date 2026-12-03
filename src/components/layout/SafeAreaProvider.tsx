import { type ReactNode } from 'react'

/**
 * Menerapkan safe-area atas/kiri/kanan pada shell.
 * Inset bawah ditangani BottomNav agar tidak terhitung dua kali.
 *
 * Tinggi dikunci `h-dvh` + `box-sizing: border-box` (preflight Tailwind) agar
 * padding inset berada DI DALAM satu viewport. Tanpa itu inset akan menambah
 * tinggi di luar viewport dan dokumen jadi scrollable lagi.
 */
export function SafeAreaProvider({ children }: { children: ReactNode }) {
  return (
    <div
      className="h-dvh"
      style={{
        boxSizing: 'border-box',
        paddingTop: 'env(safe-area-inset-top)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
      }}
    >
      {children}
    </div>
  )
}
