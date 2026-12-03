import { createContext, useContext, useEffect, type ReactNode } from 'react'
import { useSettingsStore } from './settingsStore'

interface ThemeContextType {
  theme: 'light' | 'dark' | 'system'
  effectiveTheme: 'light' | 'dark'
  setTheme: (theme: 'light' | 'dark' | 'system') => void
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextType | null>(null)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { settings, loadSettings, setTheme, toggleTheme, effectiveTheme } = useSettingsStore()

  useEffect(() => {
    loadSettings()
  }, [loadSettings])

  useEffect(() => {
    if (settings) {
      document.documentElement.classList.toggle('dark', effectiveTheme === 'dark')
    }
  }, [settings, effectiveTheme])

  return (
    <ThemeContext.Provider value={{
      theme: settings?.theme ?? 'system',
      effectiveTheme,
      setTheme,
      toggleTheme,
    }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }
  return context
}