import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui'
import { useAuthStore, useSettingsStore } from '@/state'
import { ROUTES } from '@/constants/routes'
import { FocusIllustration, PlanningIllustration } from './illustrations'

const slides = [
  {
    id: 'planning',
    title: 'Rencanakan Semestermu dengan Mudah',
    description:
      'Kelola kehidupan kampusmu dengan mudah. Jangan pernah lagi melewatkan tenggat atau kelas.',
    Illustration: PlanningIllustration,
  },
  {
    id: 'focus',
    title: 'Tetap Fokus & Capai Lebih Banyak',
    description:
      'Pantau IPK, kelola tugas, dan gunakan Focus Mode untuk memblokir distraksi saat belajar.',
    Illustration: FocusIllustration,
  },
] as const

export function OnboardingScreen() {
  const navigate = useNavigate()
  const [currentSlide, setCurrentSlide] = useState(0)
  const [saving, setSaving] = useState(false)
  const { updateSettings } = useSettingsStore()
  const { isAuthenticated } = useAuthStore()

  const isLastSlide = currentSlide === slides.length - 1
  const slide = slides[currentSlide]
  const Illustration = slide.Illustration

  const finishOnboarding = async () => {
    setSaving(true)
    try {
      await updateSettings({ hasCompletedOnboarding: true })
      navigate(isAuthenticated ? ROUTES.home : ROUTES.login, { replace: true })
    } finally {
      setSaving(false)
    }
  }

  const handlePrimaryAction = () => {
    if (isLastSlide) {
      void finishOnboarding()
      return
    }
    setCurrentSlide((index) => index + 1)
  }

  return (
    <main className="min-h-screen flex flex-col bg-[var(--color-bg)] text-[var(--color-text)]">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-6 pb-6 pt-8">
        {/* Brand */}
        <div className="flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary text-white shadow-soft">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" strokeLinecap="round" />
              <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" strokeLinejoin="round" />
            </svg>
          </div>
          <span className="text-subheading font-bold tracking-tight text-text">StudyPlan</span>
        </div>

        <div key={slide.id} className="flex flex-1 flex-col justify-center animate-fade-in">
          {/* Illustration */}
          <div className="mx-auto mb-6 w-full max-w-[280px]">
            <Illustration className="h-auto w-full" />
          </div>

          {/* Copy */}
          <div className="text-center">
            <h1 className="text-[24px] font-bold leading-8 text-text">{slide.title}</h1>
            <p className="mx-auto mt-2.5 max-w-[300px] text-label leading-relaxed text-gray-600 dark:text-gray-300">
              {slide.description}
            </p>
          </div>

          {/* Dots */}
          <div className="mt-6 flex items-center justify-center gap-2" aria-hidden="true">
            {slides.map((item, index) => (
              <span
                key={item.id}
                className={`h-2 rounded-full transition-all duration-300 ${
                  index === currentSlide ? 'w-6 bg-primary' : 'w-2 bg-gray-300 dark:bg-gray-600'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="mt-6 space-y-4">
          <Button className="w-full" size="lg" onClick={handlePrimaryAction} loading={saving}>
            {isLastSlide ? 'Lanjut ke Masuk' : 'Mulai'}
          </Button>

          {!isAuthenticated && (
            <button
              type="button"
              onClick={() => void finishOnboarding()}
              className="block w-full text-center text-label font-medium text-primary transition-colors hover:text-primary/80"
            >
              Sudah punya akun? Masuk
            </button>
          )}

          <p className="text-center text-metadata leading-relaxed text-gray-500 dark:text-gray-400">
            Dengan melanjutkan, Anda menyetujui{' '}
            <Link to={ROUTES.terms} className="font-medium text-primary hover:underline">
              Ketentuan
            </Link>{' '}
            &amp;{' '}
            <Link to={ROUTES.privacy} className="font-medium text-primary hover:underline">
              Kebijakan Privasi
            </Link>{' '}
            kami
          </p>
        </div>
      </div>
    </main>
  )
}
