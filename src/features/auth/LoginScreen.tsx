import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button, Input } from '@/components/ui'
import { useAuthStore } from '@/state'
import { ROUTES } from '@/constants/routes'
import { GoogleSignInError, isGoogleConfigured, signInWithGoogle } from '@/lib/googleAuth'
import { Mail, Lock, Eye, EyeOff } from 'lucide-react'

export function LoginScreen() {
  const navigate = useNavigate()
  const { login, loginWithGoogle } = useAuthStore()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(true)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [googleError, setGoogleError] = useState('')
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    const result = await login(email, password, rememberMe)
    if (result.success) {
      navigate(ROUTES.home, { replace: true })
    } else {
      setError(result.error || 'Login gagal')
    }
    setLoading(false)
  }

  const handleGoogleLogin = async () => {
    setError('')
    setGoogleError('')

    if (!isGoogleConfigured) {
      setGoogleError(
        'Google Sign-In belum dikonfigurasi (VITE_GOOGLE_CLIENT_ID kosong). Gunakan mode lokal di bawah.',
      )
      return
    }

    setGoogleLoading(true)
    try {
      const profile = await signInWithGoogle()
      const result = await loginWithGoogle(profile)
      if (result.success) {
        navigate(ROUTES.home, { replace: true })
      } else {
        setGoogleError(result.error || 'Gagal masuk dengan Google.')
      }
    } catch (err) {
      const message =
        err instanceof GoogleSignInError
          ? err.message
          : 'Gagal masuk dengan Google. Coba lagi atau gunakan mode lokal.'
      setGoogleError(message)
    } finally {
      setGoogleLoading(false)
    }
  }

  const handleLocalGoogleFallback = async () => {
    setGoogleError('')
    setGoogleLoading(true)
    try {
      // Mode lokal: akun tersimpan di perangkat, tanpa server maupun Google.
      const localEmail = email.trim() ? email.trim().toLowerCase() : 'demo@studyplan.local'
      const localName = email.trim() ? email.trim().split('@')[0] : 'Mahasiswa Demo'
      const result = await loginWithGoogle({ name: localName, email: localEmail })
      if (result.success) {
        navigate(ROUTES.home, { replace: true })
      } else {
        setError(result.error || 'Gagal masuk dengan mode lokal.')
      }
    } finally {
      setGoogleLoading(false)
    }
  }

  return (
    <main className="min-h-screen flex flex-col px-6 py-8">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center">
        {/* Brand anchor */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-white shadow-soft">
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" strokeLinecap="round" />
              <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" strokeLinejoin="round" />
            </svg>
          </div>
          <p className="text-subheading font-bold tracking-tight text-text">StudyPlan</p>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Kelola kehidupan kampusmu dengan mudah
          </p>
        </div>

        <div className="mb-6">
          <h1 className="text-heading font-bold text-text">Selamat Datang Kembali</h1>
          <p className="mt-2 text-label text-gray-500 dark:text-gray-400">
            Masukkan kredensial mahasiswamu untuk melanjutkan
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <Input
            label="Email Kampus"
            type="email"
            placeholder="mahasiswa@universitas.edu"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            leftIcon={<Mail size={20} />}
            required
            autoComplete="email"
            inputMode="email"
          />

          <div className="relative">
            <Input
              label="Kata Sandi"
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="pr-11"
              leftIcon={<Lock size={20} />}
              rightIcon={
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="pointer-events-auto absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-gray-500 transition-colors hover:text-text dark:text-gray-400"
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                >
                  {showPassword ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
                </button>
              }
              required
              autoComplete="current-password"
            />
          </div>

          <div className="flex items-center justify-between">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary/20"
              />
              <span className="text-sm text-gray-600 dark:text-gray-300">Ingat saya</span>
            </label>
            <Link to={ROUTES.forgotPassword} className="text-sm text-primary hover:underline">
              Lupa Kata Sandi?
            </Link>
          </div>

          {error && (
            <div className="rounded-xl bg-danger/10 px-4 py-3 text-sm text-danger-strong" role="alert">
              {error}
            </div>
          )}

          <Button type="submit" className="w-full" size="lg" loading={loading}>
            Masuk
          </Button>
        </form>

        {/* Divider */}
        <div className="my-6 flex items-center gap-4">
          <div className="h-px flex-1 bg-gray-200 dark:bg-gray-700" />
          <span className="text-sm text-gray-500 dark:text-gray-400">atau</span>
          <div className="h-px flex-1 bg-gray-200 dark:bg-gray-700" />
        </div>

        {/* Google Sign In */}
        <Button
          type="button"
          variant="outline"
          className="w-full"
          size="lg"
          onClick={handleGoogleLogin}
          loading={googleLoading}
        >
          <svg className="mr-2 h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
          Lanjutkan dengan Google
        </Button>

        {googleError && (
          <div className="mt-3 space-y-3 rounded-xl bg-warning/10 px-4 py-3" role="alert">
            <p className="text-sm text-gray-700 dark:text-gray-200">{googleError}</p>
            <Button
              type="button"
              variant="secondary"
              className="w-full"
              onClick={handleLocalGoogleFallback}
            >
              Masuk dengan mode lokal
            </Button>
          </div>
        )}

        {/* Register link */}
        <p className="mt-6 text-center text-label text-gray-500 dark:text-gray-400">
          Belum punya akun?{' '}
          <Link to={ROUTES.register} className="font-medium text-primary hover:underline">
            Daftar
          </Link>
        </p>
      </div>
    </main>
  )
}
