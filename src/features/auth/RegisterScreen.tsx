import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button, Input } from '@/components/ui'
import { useAuthStore } from '@/state'
import { ROUTES } from '@/constants/routes'
import { Mail, Lock, User, Eye, EyeOff } from 'lucide-react'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type FieldName = 'name' | 'email' | 'password' | 'confirmPassword'

export function RegisterScreen() {
  const navigate = useNavigate()
  const { register } = useAuthStore()
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [touched, setTouched] = useState<Record<FieldName, boolean>>({
    name: false,
    email: false,
    password: false,
    confirmPassword: false,
  })
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }))
    setError('')
  }

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    setTouched((prev) => ({ ...prev, [e.target.name]: true }))
  }

  const validationErrors: Record<FieldName, string> = {
    name: formData.name.trim().length < 2 ? 'Nama minimal 2 karakter.' : '',
    email: !EMAIL_PATTERN.test(formData.email.trim()) ? 'Format email tidak valid.' : '',
    password:
      formData.password.length < 8 ? 'Kata sandi minimal 8 karakter.' : '',
    confirmPassword:
      formData.confirmPassword !== formData.password
        ? 'Konfirmasi kata sandi tidak cocok.'
        : '',
  }

  const isFormValid = Object.values(validationErrors).every((message) => message === '')
  const fieldError = (field: FieldName) => (touched[field] ? validationErrors[field] : '')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!isFormValid) {
      setTouched({ name: true, email: true, password: true, confirmPassword: true })
      return
    }

    setLoading(true)
    const result = await register({
      name: formData.name,
      email: formData.email,
      password: formData.password,
    })

    if (result.success) {
      // Onboarding guard akan mengarahkan ke /onboarding bila belum selesai.
      navigate(ROUTES.home, { replace: true })
    } else {
      setError(result.error || 'Registrasi gagal')
    }
    setLoading(false)
  }

  return (
    <main className="min-h-screen flex flex-col px-6 py-8">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center">
        {/* Brand */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
            <User className="h-7 w-7 text-primary" aria-hidden="true" />
          </div>
          <h1 className="text-heading font-bold text-text">Buat Akun Baru</h1>
          <p className="mt-2 text-label text-gray-500 dark:text-gray-400">
            Daftar untuk memulai perencanaan akademikmu
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <Input
            label="Nama Lengkap"
            name="name"
            type="text"
            placeholder="Nama lengkap"
            value={formData.name}
            onChange={handleChange}
            onBlur={handleBlur}
            leftIcon={<User size={20} />}
            error={fieldError('name')}
            autoComplete="name"
          />

          <Input
            label="Email Kampus"
            name="email"
            type="email"
            placeholder="mahasiswa@universitas.edu"
            value={formData.email}
            onChange={handleChange}
            onBlur={handleBlur}
            leftIcon={<Mail size={20} />}
            error={fieldError('email')}
            inputMode="email"
            autoComplete="email"
          />

          <div className="relative">
            <Input
              label="Kata Sandi"
              name="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Minimal 8 karakter"
              value={formData.password}
              onChange={handleChange}
              onBlur={handleBlur}
              leftIcon={<Lock size={20} />}
              error={fieldError('password')}
              helperText="Gunakan minimal 8 karakter."
              className="pr-11"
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
              autoComplete="new-password"
            />
          </div>

          <Input
            label="Konfirmasi Kata Sandi"
            name="confirmPassword"
            type={showPassword ? 'text' : 'password'}
            placeholder="Ulangi kata sandi"
            value={formData.confirmPassword}
            onChange={handleChange}
            onBlur={handleBlur}
            leftIcon={<Lock size={20} />}
            error={fieldError('confirmPassword')}
            autoComplete="new-password"
          />

          {error && (
            <div className="rounded-xl bg-danger/10 px-4 py-3 text-sm text-danger-strong" role="alert">
              {error}
            </div>
          )}

          <Button type="submit" className="w-full" size="lg" loading={loading} disabled={!isFormValid}>
            Daftar
          </Button>
        </form>

        {/* Login link */}
        <p className="mt-6 text-center text-label text-gray-500 dark:text-gray-400">
          Sudah punya akun?{' '}
          <Link to={ROUTES.login} className="font-medium text-primary hover:underline">
            Masuk
          </Link>
        </p>
      </div>
    </main>
  )
}
