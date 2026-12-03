import { ScreenHeader } from '@/components/layout'
import { Card } from '@/components/ui'
import { ROUTES } from '@/constants/routes'

interface LegalSection {
  heading: string
  body: string
}

const privacySections: LegalSection[] = [
  {
    heading: 'Data yang Kami Simpan',
    body: 'StudyPlan menyimpan data profil, mata kuliah, tugas, dan sesi fokus langsung di perangkat Anda menggunakan IndexedDB. Data tidak dikirim ke server mana pun pada versi ini.',
  },
  {
    heading: 'Penggunaan Data',
    body: 'Data digunakan hanya untuk menampilkan jadwal, tenggat, statistik fokus, dan pengingat di aplikasi. Kami tidak menjual atau membagikan data Anda kepada pihak ketiga.',
  },
  {
    heading: 'Akun Google',
    body: 'Bila Anda memilih masuk dengan Google, kami hanya membaca nama, alamat email, dan foto profil untuk membuat akun lokal. Token akses tidak disimpan setelah proses masuk selesai.',
  },
  {
    heading: 'Kontrol Anda',
    body: 'Anda dapat mengubah profil, menghapus data dari menu Akun & Keamanan, atau keluar kapan saja. Keluar dari akun tidak menghapus tugas dan jadwal yang tersimpan di perangkat.',
  },
]

const termsSections: LegalSection[] = [
  {
    heading: 'Penggunaan Aplikasi',
    body: 'StudyPlan adalah alat bantu perencanaan akademik. Anda bertanggung jawab atas kebenaran data yang dimasukkan dan keputusan akademik yang diambil.',
  },
  {
    heading: 'Ketersediaan Layanan',
    body: 'Aplikasi bekerja secara offline-first. Fitur yang membutuhkan internet, seperti Google Sign-In, dapat tidak tersedia bila koneksi terputus atau konfigurasi belum lengkap.',
  },
  {
    heading: 'Data & Cadangan',
    body: 'Karena data disimpan di perangkat, menghapus data peramban atau memori aplikasi dapat menghilangkan data Anda. Layanan sinkronisasi akan tersedia pada fase berikutnya.',
  },
  {
    heading: 'Perubahan Ketentuan',
    body: 'Ketentuan ini dapat diperbarui seiring pengembangan fitur. Versi terbaru akan ditampilkan pada halaman ini.',
  },
]

interface LegalScreenProps {
  kind: 'privacy' | 'terms'
}

export function LegalScreen({ kind }: LegalScreenProps) {
  const isPrivacy = kind === 'privacy'
  const sections = isPrivacy ? privacySections : termsSections

  return (
    <div className="flex min-h-screen flex-col">
      <ScreenHeader
        title={isPrivacy ? 'Kebijakan Privasi' : 'Syarat & Ketentuan'}
        subtitle="Terakhir diperbarui: 1 Desember 2026"
        showBack
        backPath={ROUTES.home}
      />

      <div className="screen-scroll">
        <Card>
          <p className="text-label leading-relaxed text-gray-600 dark:text-gray-300">
            {isPrivacy
              ? 'Kami menghargai privasi Anda. Ringkasan berikut menjelaskan bagaimana StudyPlan menangani data Anda.'
              : 'Dengan menggunakan StudyPlan, Anda menyetujui ketentuan berikut. Baca dengan saksama sebelum melanjutkan.'}
          </p>
        </Card>

        {sections.map((section) => (
          <Card key={section.heading}>
            <h2 className="mb-2 text-label font-semibold text-text">{section.heading}</h2>
            <p className="text-sm leading-relaxed text-gray-600 dark:text-gray-300">{section.body}</p>
          </Card>
        ))}

        <p className="px-2 text-center text-metadata text-gray-500 dark:text-gray-400">
          Ada pertanyaan? Hubungi support@studyplan.app
        </p>
      </div>
    </div>
  )
}
