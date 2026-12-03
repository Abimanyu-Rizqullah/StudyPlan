import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Mail, MailCheck } from 'lucide-react'
import { Button, Input } from '@/components/ui'
import { ROUTES } from '@/constants/routes'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms))

export function ForgotPasswordScreen() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!EMAIL_PATTERN.test(email.trim())) {
      setError('Masukkan alamat email yang valid.')
      return
    }

    setLoading(true)
    // Simulasi pengiriman tautan reset (backend email belum tersedia).
    await wait(700)
    setLoading(false)
    setSent(true)
  }

  return (
    <main className="min-h-screen flex flex-col px-6 py-8">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center">
        <Link
          to={ROUTES.login}
          className="-ml-2 mb-8 inline-flex w-fit items-center gap-2 rounded-full p-2 text-primary transition-colors hover:bg-primary/10"
        >
          <ArrowLeft size={20} aria-hidden="true" />
          <span className="text-label font-medium">Kembali ke Masuk</span>
        </Link>

        {sent ? (
          <div className="text-center">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-success/10">
              <MailCheck className="h-8 w-8 text-success" aria-hidden="true" />
            </div>
            <h1 className="text-heading font-bold text-text">Periksa Email Anda</h1>
            <p className="mt-3 text-label leading-relaxed text-gray-600 dark:text-gray-300">
              Jika <span className="font-semibold text-text">{email.trim()}</span> terdaftar, kami
              telah mengirimkan tautan untuk mengatur ulang kata sandi.
            </p>

            <div className="mt-6 rounded-xl bg-primary/5 px-4 py-3 text-sm text-gray-600 dark:text-gray-300">
              Mode demo: tautan reset belum benar-benar dikirim karena backend email belum
              tersedia.
            </div>

            <Button className="mt-6 w-full" size="lg" onClick={() => setSent(false)}>
              Gunakan Email Lain
            </Button>
            <Link
              to={ROUTES.login}
              className="mt-4 block text-label font-medium text-primary hover:underline"
            >
              Kembali ke halaman masuk
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-8">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
                <Mail className="h-7 w-7 text-primary" aria-hidden="true" />
              </div>
              <h1 className="text-heading font-bold text-text">Lupa Kata Sandi?</h1>
              <p className="mt-2 text-label leading-relaxed text-gray-500 dark:text-gray-400">
                Masukkan email kampusmu. Kami akan mengirimkan tautan untuk mengatur ulang kata
                sandi.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <Input
                label="Email Kampus"
                type="email"
                placeholder="mahasiswa@universitas.edu"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  setError('')
                }}
                leftIcon={<Mail size={20} />}
                error={error}
                required
                autoComplete="email"
                inputMode="email"
              />

              <Button type="submit" className="w-full" size="lg" loading={loading}>
                Kirim Tautan Reset
              </Button>
            </form>

            <p className="mt-6 text-center text-metadata text-gray-500 dark:text-gray-400">
              Ingat kata sandimu?{' '}
              <Link to={ROUTES.login} className="font-medium text-primary hover:underline">
                Masuk di sini
              </Link>
            </p>
          </>
        )}
      </div>
    </main>
  )
}
