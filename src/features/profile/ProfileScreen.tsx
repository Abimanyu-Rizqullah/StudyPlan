import { useRef, useState, type ChangeEvent } from 'react'
import { Link } from 'react-router-dom'
import { Button, Card, Input, Modal, useToast } from '../../components/ui'
import { ScreenHeader } from '../../components/layout'
import { useAuthStore, useSettingsStore } from '../../state'
import { ROUTES } from '../../constants/routes'
import { getEffectiveStreak, getLevelProgress } from '../../lib/gamification'
import type { User } from '../../types'
import {
  Bell,
  Camera,
  Check,
  ChevronRight,
  HelpCircle,
  Link as LinkIcon,
  LogOut,
  Moon,
  Palette,
  Shield,
  Sun,
  Target,
  User as UserIcon,
} from 'lucide-react'

type SettingsItem = {
  path: string
  icon: typeof Shield
  label: string
  description: string
  badge?: string
}

const settingsItems: SettingsItem[] = [
  {
    path: ROUTES.profileAccount,
    icon: Shield,
    label: 'Akun & Keamanan',
    description: 'Email, kata sandi, dan NIM',
  },
  {
    path: ROUTES.profileNotifications,
    icon: Bell,
    label: 'Notifikasi & Alarm',
    description: 'Pengingat tenggat, alarm sesi, ringkasan harian',
  },
  {
    path: ROUTES.profileIntegrations,
    icon: LinkIcon,
    label: 'Integrasi Aplikasi',
    description: 'Akun kampus terhubung & alat eksternal',
    badge: 'Google Classroom · Terhubung',
  },
  {
    path: ROUTES.profileAppearance,
    icon: Palette,
    label: 'Preferensi Tampilan',
    description: 'Terang, gelap, atau ikuti sistem',
  },
  {
    path: ROUTES.profileStudyFocus,
    icon: Target,
    label: 'Preferensi Belajar & Fokus',
    description: 'Pomodoro, aplikasi diblokir, dan whitelist',
  },
  {
    path: ROUTES.profileHelp,
    icon: HelpCircle,
    label: 'Bantuan & Dukungan',
    description: 'FAQ, Komunitas Mahasiswa, Kontak',
  },
]

export function ProfileScreen() {
  const { user, logout, updateProfile } = useAuthStore()
  const { effectiveTheme, toggleTheme } = useSettingsStore()
  const toast = useToast()

  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isLogoutOpen, setIsLogoutOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [savingProfile, setSavingProfile] = useState(false)
  const [form, setForm] = useState({
    name: user?.name ?? '',
    nim: user?.nim ?? '',
    semester: user?.semester ?? 1,
    program: user?.program ?? '',
  })
  const [avatarPreview, setAvatarPreview] = useState<string | undefined>(user?.avatar)
  const [formError, setFormError] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const levelProgress = getLevelProgress(user?.xp ?? 0)
  const currentStreak = getEffectiveStreak(user)

  const openEditModal = () => {
    setForm({
      name: user?.name ?? '',
      nim: user?.nim ?? '',
      semester: user?.semester ?? 1,
      program: user?.program ?? '',
    })
    setAvatarPreview(user?.avatar)
    setFormError('')
    setIsEditOpen(true)
  }

  const handlePhotoChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setFormError('File yang dipilih harus berupa gambar.')
      return
    }
    if (file.size > 1_500_000) {
      setFormError('Ukuran foto maksimal 1,5 MB.')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarPreview(reader.result)
        setFormError('')
      }
    }
    reader.onerror = () => setFormError('Gagal membaca file foto.')
    reader.readAsDataURL(file)
  }

  const handleSaveProfile = async () => {
    const name = form.name.trim()
    const nim = form.nim.trim()
    const program = form.program.trim()
    const semester = Number(form.semester)

    if (!name) {
      setFormError('Nama wajib diisi.')
      return
    }
    if (!Number.isFinite(semester) || semester < 1 || semester > 14) {
      setFormError('Semester harus berada di antara 1 dan 14.')
      return
    }

    setSavingProfile(true)
    setFormError('')
    try {
      const data: Partial<User> = { name, nim, semester, program }
      if (avatarPreview) data.avatar = avatarPreview
      await updateProfile(data)
      setIsEditOpen(false)
      toast.success('Profil diperbarui', 'Data akademik dan foto profil tersimpan lokal.')
    } catch {
      setFormError('Gagal menyimpan profil. Coba lagi.')
    } finally {
      setSavingProfile(false)
    }
  }

  const handleLogout = async () => {
    setLoading(true)
    try {
      await logout()
    } finally {
      setLoading(false)
      setIsLogoutOpen(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <ScreenHeader
        title="Profil & Pengaturan"
        actions={
          <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Ganti tema">
            {effectiveTheme === 'dark' ? <Sun size={24} /> : <Moon size={24} />}
          </Button>
        }
      />

      <div className="screen-scroll">
        <Card>
          <div className="flex items-start gap-4">
            <div className="relative flex-shrink-0">
              <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-primary/10">
                {user?.avatar ? (
                  <img src={user.avatar} alt={user.name} className="h-full w-full object-cover" />
                ) : (
                  <UserIcon className="h-10 w-10 text-primary" aria-hidden="true" />
                )}
              </div>
              <div
                className="absolute bottom-0 right-0 flex h-6 w-6 items-center justify-center rounded-full border-2 border-surface bg-success text-white"
                title="Akun terverifikasi"
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="sr-only">Akun terverifikasi</span>
              </div>
            </div>

            <div className="min-w-0 flex-1">
              <h2 className="truncate text-heading font-bold text-text">
                {user?.name || 'Mahasiswa'}
              </h2>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                NIM: {user?.nim || '-'} • Semester {user?.semester || 1}
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {user?.program || 'Program Studi'}
              </p>
            </div>

            <Button variant="ghost" size="sm" onClick={openEditModal}>
              Edit
            </Button>
          </div>
        </Card>

        <Card className="bg-gradient-to-r from-primary/10 to-primary-container">
          <div className="grid grid-cols-3 divide-x divide-gray-200 text-center dark:divide-gray-700">
            <div className="px-2">
              <p className="text-2xl font-bold text-text">
                {(user?.xp ?? 0).toLocaleString('id-ID')} XP
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Poin Studi</p>
            </div>
            <div className="px-2">
              <p className="text-2xl font-bold text-text">Level {levelProgress.level}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Peringkat Scholar</p>
            </div>
            <div className="px-2">
              <p className="text-2xl font-bold text-success-strong">{currentStreak}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Hari Streak</p>
            </div>
          </div>
        </Card>

        <Card>
          <div className="space-y-0">
            {settingsItems.map((item, index) => {
              const Icon = item.icon
              return (
                <Link key={item.path} to={item.path} className="block">
                  <div
                    className={`flex items-center gap-3 py-4 ${
                      index > 0 ? 'border-t border-gray-100 dark:border-gray-800' : ''
                    }`}
                  >
                    <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-gray-100 dark:bg-gray-800">
                      <Icon className="h-5 w-5 text-gray-600 dark:text-gray-400" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate font-medium text-text">{item.label}</h3>
                      <p className="truncate text-sm text-gray-500 dark:text-gray-400">
                        {item.description}
                      </p>
                      {item.badge && (
                        <span className="mt-1 inline-flex max-w-full items-center gap-1 rounded-chip bg-success/10 px-2 py-0.5 text-[11px] font-medium text-success-strong">
                          <span className="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-success" aria-hidden="true" />
                          <span className="truncate">{item.badge}</span>
                        </span>
                      )}
                    </div>
                    <ChevronRight size={20} className="flex-shrink-0 text-gray-400" aria-hidden="true" />
                  </div>
                </Link>
              )
            })}
          </div>
        </Card>

        <Button variant="destructive" className="w-full" onClick={() => setIsLogoutOpen(true)}>
          <LogOut className="mr-2 h-5 w-5" aria-hidden="true" />
          Keluar
        </Button>

        <p className="text-center text-sm text-gray-500 dark:text-gray-400">
          StudyPlan v1.0.0 • Versi &amp; Atribusi Mahasiswa
        </p>
      </div>

      <Modal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        title="Edit Profil"
        description="Perbarui data akademik dan foto profilmu."
      >
        <div className="space-y-4">
          <div className="flex flex-col items-center gap-2">
            <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-primary/10">
              {avatarPreview ? (
                <img src={avatarPreview} alt="Pratinjau foto profil" className="h-full w-full object-cover" />
              ) : (
                <UserIcon className="h-12 w-12 text-primary" aria-hidden="true" />
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handlePhotoChange}
              aria-label="Unggah foto profil"
            />
            <Button variant="ghost" size="sm" onClick={() => fileInputRef.current?.click()}>
              <Camera className="mr-1.5 h-4 w-4" aria-hidden="true" />
              {avatarPreview ? 'Ganti Foto' : 'Pilih Foto'}
            </Button>
            <p className="text-xs text-gray-400 dark:text-gray-500">JPG/PNG, maksimal 1,5 MB.</p>
          </div>

          <Input
            label="Nama Lengkap"
            value={form.name}
            onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
            placeholder="Nama lengkap"
          />
          <Input
            label="NIM"
            value={form.nim}
            onChange={(event) => setForm((prev) => ({ ...prev, nim: event.target.value }))}
            placeholder="Nomor Induk Mahasiswa"
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Semester"
              type="number"
              min={1}
              max={14}
              value={form.semester}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, semester: Number(event.target.value) || 1 }))
              }
            />
            <Input
              label="Program Studi"
              value={form.program}
              onChange={(event) => setForm((prev) => ({ ...prev, program: event.target.value }))}
              placeholder="Program studi"
            />
          </div>

          {formError && (
            <p className="text-sm text-danger-strong" role="alert">
              {formError}
            </p>
          )}

          <div className="flex gap-2">
            <Button variant="ghost" className="flex-1" onClick={() => setIsEditOpen(false)}>
              Batal
            </Button>
            <Button className="flex-1" onClick={() => void handleSaveProfile()} loading={savingProfile}>
              Simpan
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={isLogoutOpen}
        onClose={() => setIsLogoutOpen(false)}
        title="Keluar dari StudyPlan?"
        description="Data tugas dan jadwal lokal tetap tersimpan di perangkat ini."
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-text">
            Kamu dapat masuk kembali kapan saja menggunakan email dan kata sandi yang sama.
          </p>
          <div className="flex gap-2">
            <Button variant="ghost" className="flex-1" onClick={() => setIsLogoutOpen(false)}>
              Batal
            </Button>
            <Button
              variant="destructive"
              className="flex-1"
              onClick={() => void handleLogout()}
              loading={loading}
            >
              Keluar
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
