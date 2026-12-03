import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Card, Button, Modal, useToast } from '../../components/ui'
import { ScreenHeader } from '../../components/layout'
import { useSettingsStore } from '../../state'
import { resetLocalDatabase } from '../../data/dbRecovery'
import { MessageCircle, Mail, ArrowLeft, ChevronRight, Trash2 } from 'lucide-react'

const faqs = [
  {
    q: 'Bagaimana cara menambah tugas baru?',
    a: 'Tekan tombol "+" (FAB) di halaman Tugas atau Beranda, lalu isi formulir tugas lengkap dengan judul, mata kuliah, tenggat, prioritas, estimasi waktu, dan pecah langkah (sub-tugas).'
  },
  {
    q: 'Apa itu Academic Alarm?',
    a: 'Academic Alarm adalah fitur alarm layar penuh yang berbunyi saat waktunya mulai mengerjakan tugas (bukan saat tenggat). Kamu bisa memilih: Mulai Focus Mode, Tunda 15 Menit, Tandai Selesai, atau Abaikan.'
  },
  {
    q: 'Bagaimana Focus Mode bekerja di versi web?',
    a: 'Di versi web, Focus Mode menampilkan timer Pomodoro, daftar aplikasi yang sebaiknya diblokir (self-blocker informasional), dan suara ambience. Pemblokiran aplikasi nyata memerlukan versi native Android/iOS.'
  },
  {
    q: 'Bagaimana cara mengaktifkan Dark Mode?',
    a: 'Buka Profil → ikon matahari/bulan di header, atau Profil → Preferensi Tampilan. Pilih Terang, Gelap, atau Ikuti Sistem.'
  },
  {
    q: 'Apakah data tersimpan offline?',
    a: 'Ya, StudyPlan menggunakan IndexedDB (offline-first). Semua tugas, jadwal, dan sesi fokus tersimpan lokal dan bisa diakses tanpa internet. Data akan disinkronkan saat online.'
  },
  {
    q: 'Bagaimana sistem XP dan Level bekerja?',
    a: 'Kamu mendapat XP: +50 selesai sesi Focus Mode, +20 selesai sub-tugas, +10 selesai tugas. Kurva level mengikuti level × 500 XP. Streak bertambah jika minimal 1 sesi fokus selesai per hari.'
  },
  {
    q: 'Bagaimana pengingat tenggat bertingkat bekerja?',
    a: 'Setiap tugas yang belum selesai mendapat pengingat H-3 (3 hari sebelum), H-1 (1 hari sebelum), dan H-0 (3 jam sebelum tenggat) sesuai setelan di Notifikasi & Alarm. Setiap level hanya dikirim sekali. Saat aplikasi tertutup, pengingat tetap tampil sebagai lonceng + badge di beranda; notifikasi sistem butuh izin notifikasi dan aplikasi terpasang (PWA).'
  },
  {
    q: 'Bagaimana cara memakai widget versi web?',
    a: 'Pasang StudyPlan sebagai aplikasi (Add to Home Screen / install PWA), lalu tekan lama ikon aplikasi: tersedia shortcut "Tambah Tugas" dan "Mulai Fokus". Badge pada lonceng beranda menunjukkan jumlah pengingat yang belum dibaca.'
  },
  {
    q: 'Apa arti tanda "Konflik" pada tugas?',
    a: 'Tanda itu muncul saat tugas yang berasal dari sumber eksternal (mis. Google Classroom) diedit manual. Perubahan manual selalu dipertahankan sebagai sumber kebenaran sampai sinkronisasi berikutnya memberi pilihan yang ingin dipakai.'
  },
]

export function HelpSupportScreen() {
  const navigate = useNavigate()
  const toast = useToast()
  const [openFaq, setOpenFaq] = useState<number | null>(null)
  const [resetOpen, setResetOpen] = useState(false)
  const [resetting, setResetting] = useState(false)
  const { updateSettings } = useSettingsStore()

  const handleRestartOnboarding = async () => {
    await updateSettings({ hasCompletedOnboarding: false })
    navigate('/onboarding')
  }

  const handleResetLocalData = async () => {
    setResetting(true)
    try {
      await resetLocalDatabase()
      // Muat ulang total agar state di memori (sesi login, setelan) ikut bersih.
      window.location.reload()
    } catch (error) {
      console.error('[StudyPlan] Gagal mereset data lokal.', error)
      toast.error('Gagal mereset data', 'Tutup tab StudyPlan lain lalu coba lagi.')
      setResetting(false)
    }
  }

  const handleContactSupport = () => {
    window.location.href = 'mailto:support@studyplan.app?subject=Bantuan%20StudyPlan'
  }

  return (
    <div className="flex flex-col min-h-full">
      <ScreenHeader title="Bantuan & Dukungan" subtitle="FAQ, Komunitas, Kontak" showBack />

      <div className="screen-scroll">
        <Card>
          <h3 className="text-label font-semibold text-text mb-3">Aksi Cepat</h3>
          <div className="grid grid-cols-2 gap-3">
            <Button
              variant="secondary"
              className="flex h-20 flex-col items-center justify-center gap-2"
              onClick={handleRestartOnboarding}
            >
              <ArrowLeft className="w-6 h-6" aria-hidden="true" />
              <span className="text-sm">Ulangi Onboarding</span>
            </Button>
            <Button
              variant="secondary"
              className="flex h-20 flex-col items-center justify-center gap-2"
              onClick={handleContactSupport}
            >
              <MessageCircle className="w-6 h-6" aria-hidden="true" />
              <span className="text-sm">Hubungi Dukungan</span>
            </Button>
          </div>
          <div className="mt-3">
            <Button
              variant="destructive"
              className="w-full gap-2"
              onClick={() => setResetOpen(true)}
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              Reset Data Lokal
            </Button>
          </div>
        </Card>

        <Card>
          <h3 className="text-label font-semibold text-text mb-3">Pertanyaan Sering Diajukan</h3>
          <div className="space-y-3">
            {faqs.map((faq, index) => (
              <div key={index} className="border border-gray-100 dark:border-gray-800 rounded-card overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === index ? null : index)}
                  aria-expanded={openFaq === index}
                  className="w-full px-4 py-4 flex items-center justify-between text-left"
                >
                  <span className="font-medium text-text pr-4">{faq.q}</span>
                  <ChevronRight className={`w-5 h-5 text-gray-400 transition-transform ${openFaq === index ? 'rotate-90' : ''}`} />
                </button>
                {openFaq === index && (
                  <div className="px-4 pb-4 text-sm text-gray-600 dark:text-gray-400 border-t border-gray-100 dark:border-gray-800">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h3 className="text-label font-semibold text-text mb-1">Hubungkan dengan Sesama Mahasiswa</h3>
          <p className="mb-3 text-sm text-gray-500 dark:text-gray-400">
            Bergabung dengan komunitas untuk berdiskusi, berbagi tips, dan saling mendukung.
          </p>
          <div className="space-y-3">
            <a
              href="https://github.com/studyplan"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            >
              <div className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                <svg className="w-5 h-5 text-gray-600 dark:text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22" />
                </svg>
              </div>
              <div>
                <p className="font-medium text-text">GitHub Repository</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">Kode sumber, issue tracker, kontribusi</p>
              </div>
            </a>
            <a
              href="mailto:support@studyplan.app"
              className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            >
              <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                <Mail className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="font-medium text-text">Email Dukungan</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">support@studyplan.app</p>
              </div>
            </a>
            <a
              href="https://discord.gg/studyplan"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            >
              <div className="w-10 h-10 rounded-xl bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                <svg className="w-5 h-5 text-purple-600 dark:text-purple-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
              </div>
              <div>
                <p className="font-medium text-text">Komunitas Discord</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">Diskusi, tips, berbagi pengalaman</p>
              </div>
            </a>
          </div>
        </Card>

        <Card className="bg-gray-50 dark:bg-gray-800/50">
          <p className="text-sm text-gray-500 dark:text-gray-400 text-center">
            StudyPlan v1.0.0 • Dibuat untuk mahasiswa Indonesia
            <br />
            <Link to="/privacy" className="text-primary hover:underline">Kebijakan Privasi</Link> •
            <Link to="/terms" className="text-primary hover:underline">Syarat & Ketentuan</Link>
          </p>
        </Card>
      </div>

      <Modal
        isOpen={resetOpen}
        onClose={() => {
          if (!resetting) setResetOpen(false)
        }}
        title="Reset data lokal?"
        description="Semua data di perangkat ini akan dihapus permanen."
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            Tugas, jadwal kuliah, sub-tugas, sesi fokus, akun, dan setelan akan dihapus.
            Database lokal akan dibuat ulang seperti saat pertama kali memasang aplikasi.
          </p>
          <p className="text-sm text-warning-strong">
            Tindakan ini tidak bisa dibatalkan. Data di perangkat lain tidak terpengaruh.
          </p>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => setResetOpen(false)}
              disabled={resetting}
            >
              Batal
            </Button>
            <Button
              variant="destructive"
              className="flex-1"
              loading={resetting}
              onClick={() => void handleResetLocalData()}
            >
              Ya, reset
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}