import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card, Input, Modal, useToast } from '../../components/ui'
import { ScreenHeader } from '../../components/layout'
import { useAuthStore } from '../../state'
import { ROUTES } from '../../constants/routes'
import { AlertTriangle, Eye, EyeOff, Hash, Lock, Mail, ShieldCheck, Trash2 } from 'lucide-react'

export function AccountSecurityScreen() {
  const navigate = useNavigate()
  const toast = useToast()
  const { user, changeEmail, changePassword, deleteAccount } = useAuthStore()

  const [email, setEmail] = useState(user?.email ?? '')
  const [emailPassword, setEmailPassword] = useState('')
  const [showEmailPassword, setShowEmailPassword] = useState(false)
  const [emailSaving, setEmailSaving] = useState(false)
  const [emailError, setEmailError] = useState('')

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [passwordSaving, setPasswordSaving] = useState(false)
  const [passwordError, setPasswordError] = useState('')

  const [deleteStep, setDeleteStep] = useState<0 | 1 | 2>(0)
  const [deleteConfirm, setDeleteConfirm] = useState('')
  const [deleting, setDeleting] = useState(false)

  const handleEmailSave = async () => {
    setEmailError('')
    setEmailSaving(true)
    try {
      const result = await changeEmail(email, emailPassword)
      if (result.success) {
        setEmailPassword('')
        toast.success('Email diperbarui', 'Email baru langsung dipakai untuk masuk.')
      } else {
        setEmailError(result.error ?? 'Gagal memperbarui email.')
      }
    } finally {
      setEmailSaving(false)
    }
  }

  const handlePasswordChange = async () => {
    setPasswordError('')

    if (!passwordData.currentPassword) {
      setPasswordError('Masukkan kata sandi saat ini.')
      return
    }
    if (passwordData.newPassword.length < 8) {
      setPasswordError('Kata sandi baru minimal 8 karakter.')
      return
    }
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setPasswordError('Konfirmasi kata sandi tidak cocok.')
      return
    }

    setPasswordSaving(true)
    try {
      const result = await changePassword(passwordData.currentPassword, passwordData.newPassword)
      if (result.success) {
        setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' })
        toast.success('Kata sandi diubah', 'Gunakan kata sandi baru pada sesi berikutnya.')
      } else {
        setPasswordError(result.error ?? 'Gagal mengubah kata sandi.')
      }
    } finally {
      setPasswordSaving(false)
    }
  }

  const closeDeleteDialog = () => {
    setDeleteStep(0)
    setDeleteConfirm('')
  }

  const handleDeleteAccount = async () => {
    setDeleting(true)
    try {
      await deleteAccount()
      navigate(ROUTES.login, { replace: true })
    } finally {
      setDeleting(false)
      closeDeleteDialog()
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <ScreenHeader title="Akun & Keamanan" subtitle="Email, kata sandi, dan NIM" showBack />

      <div className="screen-scroll">
        <Card>
          <h2 className="mb-1 flex items-center gap-2 text-label font-semibold text-text">
            <Hash className="h-5 w-5 text-primary" aria-hidden="true" />
            NIM Terdaftar
          </h2>
          <p className="text-2xl font-bold text-text">{user?.nim || 'Belum diisi'}</p>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            NIM terhubung dengan akun <span className="font-medium text-text">{user?.name}</span>.
            Ubah data akademik melalui halaman Profil.
          </p>
        </Card>

        <Card>
          <h2 className="mb-3 flex items-center gap-2 text-label font-semibold text-text">
            <Mail className="h-5 w-5 text-primary" aria-hidden="true" />
            Ubah Email
          </h2>
          <p className="mb-3 text-sm text-gray-500 dark:text-gray-400">
            Email saat ini: <span className="font-medium text-text">{user?.email}</span>
          </p>
          <div className="space-y-4">
            <Input
              label="Email Baru"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              leftIcon={<Mail size={20} />}
              error={emailError}
              placeholder="nama@kampus.ac.id"
            />
            {user?.passwordHash && (
              <Input
                label="Kata Sandi Saat Ini"
                type={showEmailPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={emailPassword}
                onChange={(event) => setEmailPassword(event.target.value)}
                leftIcon={<Lock size={20} />}
                helperText="Diperlukan untuk mengenkripsi ulang kata sandi dengan email baru."
                rightIcon={
                  <button
                    type="button"
                    onClick={() => setShowEmailPassword((value) => !value)}
                    aria-label={showEmailPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    className="rounded p-1 text-gray-500 transition-colors hover:text-text dark:text-gray-400"
                  >
                    {showEmailPassword ? (
                      <EyeOff size={20} aria-hidden="true" />
                    ) : (
                      <Eye size={20} aria-hidden="true" />
                    )}
                  </button>
                }
              />
            )}
          </div>
          <Button
            className="mt-4 w-full"
            onClick={() => void handleEmailSave()}
            loading={emailSaving}
            disabled={
              !email.trim() ||
              email.trim() === user?.email ||
              Boolean(user?.passwordHash && !emailPassword)
            }
          >
            Simpan Email
          </Button>
        </Card>

        <Card>
          <h2 className="mb-3 flex items-center gap-2 text-label font-semibold text-text">
            <Lock className="h-5 w-5 text-primary" aria-hidden="true" />
            Ubah Kata Sandi
          </h2>
          <div className="space-y-4">
            <Input
              label="Kata Sandi Saat Ini"
              type={showCurrent ? 'text' : 'password'}
              autoComplete="current-password"
              value={passwordData.currentPassword}
              onChange={(event) =>
                setPasswordData((prev) => ({ ...prev, currentPassword: event.target.value }))
              }
              leftIcon={<Lock size={20} />}
              rightIcon={
                <button
                  type="button"
                  onClick={() => setShowCurrent((value) => !value)}
                  aria-label={showCurrent ? 'Sembunyikan kata sandi saat ini' : 'Tampilkan kata sandi saat ini'}
                  className="rounded p-1 text-gray-500 transition-colors hover:text-text dark:text-gray-400"
                >
                  {showCurrent ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
                </button>
              }
            />
            <Input
              label="Kata Sandi Baru"
              type={showNew ? 'text' : 'password'}
              autoComplete="new-password"
              value={passwordData.newPassword}
              onChange={(event) =>
                setPasswordData((prev) => ({ ...prev, newPassword: event.target.value }))
              }
              leftIcon={<Lock size={20} />}
              rightIcon={
                <button
                  type="button"
                  onClick={() => setShowNew((value) => !value)}
                  aria-label={showNew ? 'Sembunyikan kata sandi baru' : 'Tampilkan kata sandi baru'}
                  className="rounded p-1 text-gray-500 transition-colors hover:text-text dark:text-gray-400"
                >
                  {showNew ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
                </button>
              }
              helperText="Minimal 8 karakter."
            />
            <Input
              label="Konfirmasi Kata Sandi Baru"
              type={showConfirm ? 'text' : 'password'}
              autoComplete="new-password"
              value={passwordData.confirmPassword}
              onChange={(event) =>
                setPasswordData((prev) => ({ ...prev, confirmPassword: event.target.value }))
              }
              leftIcon={<Lock size={20} />}
              rightIcon={
                <button
                  type="button"
                  onClick={() => setShowConfirm((value) => !value)}
                  aria-label={showConfirm ? 'Sembunyikan konfirmasi kata sandi' : 'Tampilkan konfirmasi kata sandi'}
                  className="rounded p-1 text-gray-500 transition-colors hover:text-text dark:text-gray-400"
                >
                  {showConfirm ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
                </button>
              }
            />
          </div>

          {passwordError && (
            <p className="mt-3 text-sm text-danger-strong" role="alert">
              {passwordError}
            </p>
          )}

          <Button
            className="mt-4 w-full"
            variant="secondary"
            onClick={() => void handlePasswordChange()}
            loading={passwordSaving}
          >
            Ubah Kata Sandi
          </Button>
        </Card>

        <Card className="border-danger/20">
          <h2 className="mb-2 flex items-center gap-2 text-label font-semibold text-danger-strong">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            Zona Berbahaya
          </h2>
          <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">
            Menghapus akun akan mengeluarkanmu dari perangkat ini. Tindakan ini memerlukan
            konfirmasi dua langkah dan tidak dapat dibatalkan.
          </p>
          <Button variant="destructive" className="w-full" onClick={() => setDeleteStep(1)}>
            <Trash2 className="mr-2 h-5 w-5" aria-hidden="true" />
            Hapus Akun Permanen
          </Button>
        </Card>
      </div>

      <Modal
        isOpen={deleteStep === 1}
        onClose={closeDeleteDialog}
        title="Hapus akun?"
        description="Langkah 1 dari 2 — tinjau konsekuensinya."
        size="sm"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-card bg-danger/10 p-3 text-danger-strong">
            <ShieldCheck className="mt-0.5 h-5 w-5 flex-shrink-0" aria-hidden="true" />
            <p className="text-sm">
              Akun <strong>{user?.email}</strong> akan dihapus dari perangkat ini. Kamu akan keluar
              dan tidak dapat masuk kembali dengan akun tersebut.
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" className="flex-1" onClick={closeDeleteDialog}>
              Batal
            </Button>
            <Button
              variant="destructive"
              className="flex-1"
              onClick={() => setDeleteStep(2)}
            >
              Lanjutkan
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={deleteStep === 2}
        onClose={closeDeleteDialog}
        title="Konfirmasi penghapusan"
        description="Langkah 2 dari 2 — ketik HAPUS untuk melanjutkan."
        size="sm"
      >
        <div className="space-y-4">
          <Input
            label='Ketik "HAPUS"'
            value={deleteConfirm}
            onChange={(event) => setDeleteConfirm(event.target.value)}
            placeholder="HAPUS"
            autoComplete="off"
          />
          <div className="flex gap-2">
            <Button variant="ghost" className="flex-1" onClick={closeDeleteDialog}>
              Batal
            </Button>
            <Button
              variant="destructive"
              className="flex-1"
              onClick={() => void handleDeleteAccount()}
              loading={deleting}
              disabled={deleteConfirm.trim().toUpperCase() !== 'HAPUS'}
            >
              Hapus Akun
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
