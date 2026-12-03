/**
 * Ilustrasi SVG ringan untuk onboarding (tanpa aset eksternal).
 * Semua dekoratif — teks tetap disediakan oleh layar onboarding.
 */

interface IllustrationProps {
  className?: string
}

export function PlanningIllustration({ className }: IllustrationProps) {
  return (
    <svg
      viewBox="0 0 320 240"
      className={className}
      role="img"
      aria-label="Ilustrasi kalender dan daftar tugas kuliah"
    >
      <defs>
        <linearGradient id="onb-sky" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E0E7FF" />
          <stop offset="100%" stopColor="#F8F9FF" />
        </linearGradient>
        <linearGradient id="onb-blue" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
      </defs>

      <circle cx="160" cy="120" r="104" fill="url(#onb-sky)" />
      <circle cx="252" cy="52" r="10" fill="#FBBF24" opacity="0.85" />
      <circle cx="62" cy="176" r="7" fill="#34D399" opacity="0.9" />

      {/* Kalender */}
      <g transform="rotate(-6 128 118)">
        <rect x="52" y="58" width="152" height="132" rx="18" fill="#FFFFFF" stroke="#E5E7EB" />
        <rect x="52" y="58" width="152" height="38" rx="18" fill="url(#onb-blue)" />
        <rect x="52" y="86" width="152" height="10" fill="#2563EB" />
        <circle cx="76" cy="77" r="4" fill="#FFFFFF" opacity="0.9" />
        <circle cx="96" cy="77" r="4" fill="#FFFFFF" opacity="0.9" />
        <text x="76" y="122" fontFamily="system-ui, sans-serif" fontSize="13" fontWeight="700" fill="#2563EB">
          Oktober
        </text>

        <g fill="#E0E7FF">
          <rect x="72" y="134" width="26" height="20" rx="6" />
          <rect x="106" y="134" width="26" height="20" rx="6" />
          <rect x="140" y="134" width="26" height="20" rx="6" />
          <rect x="72" y="162" width="26" height="20" rx="6" />
        </g>
        <rect x="106" y="162" width="26" height="20" rx="6" fill="#2563EB" />
        <rect x="140" y="162" width="26" height="20" rx="6" fill="#CBD5E1" />
      </g>

      {/* Kartu tugas */}
      <g transform="rotate(4 202 152)">
        <rect x="150" y="104" width="132" height="104" rx="16" fill="#FFFFFF" stroke="#E5E7EB" />
        <circle cx="172" cy="128" r="9" fill="#DCFCE7" />
        <path d="M168 128l3 3 6-7" stroke="#10B981" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="190" y="121" width="70" height="8" rx="4" fill="#E5E7EB" />
        <rect x="190" y="135" width="46" height="6" rx="3" fill="#F1F5F9" />

        <circle cx="172" cy="158" r="9" fill="#FEF3C7" />
        <path d="M172 154v5l3 2" stroke="#F59E0B" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <rect x="190" y="151" width="62" height="8" rx="4" fill="#E5E7EB" />
        <rect x="190" y="165" width="38" height="6" rx="3" fill="#F1F5F9" />

        <rect x="164" y="184" width="72" height="8" rx="4" fill="#E0E7FF" />
      </g>

      {/* Tanaman kecil */}
      <g transform="translate(28 158)">
        <path d="M14 34c-2-12 3-20 10-24-1 9-3 17-10 24z" fill="#34D399" />
        <path d="M14 34C8 24 9 15 16 9c3 9 3 17-2 25z" fill="#10B981" />
        <rect x="6" y="33" width="18" height="14" rx="4" fill="#F59E0B" />
      </g>
    </svg>
  )
}

export function FocusIllustration({ className }: IllustrationProps) {
  return (
    <svg
      viewBox="0 0 320 240"
      className={className}
      role="img"
      aria-label="Ilustrasi sesi fokus dengan pengatur waktu"
    >
      <defs>
        <linearGradient id="onb-sky-2" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E0E7FF" />
          <stop offset="100%" stopColor="#F8F9FF" />
        </linearGradient>
        <linearGradient id="onb-ring" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#8B5CF6" />
        </linearGradient>
      </defs>

      <circle cx="160" cy="122" r="104" fill="url(#onb-sky-2)" />
      <circle cx="252" cy="70" r="8" fill="#FBBF24" opacity="0.85" />
      <circle cx="58" cy="70" r="5" fill="#8B5CF6" opacity="0.6" />
      <circle cx="268" cy="170" r="6" fill="#34D399" opacity="0.8" />

      {/* Ring timer */}
      <circle cx="146" cy="116" r="66" fill="#FFFFFF" stroke="#E5E7EB" />
      <circle
        cx="146"
        cy="116"
        r="58"
        fill="none"
        stroke="#E5E7EB"
        strokeWidth="10"
        strokeLinecap="round"
      />
      <circle
        cx="146"
        cy="116"
        r="58"
        fill="none"
        stroke="url(#onb-ring)"
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray="250 360"
        transform="rotate(-90 146 116)"
      />
      <text x="146" y="112" textAnchor="middle" fontFamily="system-ui, sans-serif" fontSize="30" fontWeight="700" fill="#1A1B26">
        25:00
      </text>
      <text x="146" y="134" textAnchor="middle" fontFamily="system-ui, sans-serif" fontSize="11" fontWeight="600" fill="#6B7280">
        WAKTU FOKUS
      </text>

      {/* Buku */}
      <g transform="translate(186 140) rotate(8)">
        <rect x="0" y="0" width="96" height="70" rx="12" fill="#FFFFFF" stroke="#E5E7EB" />
        <rect x="0" y="0" width="96" height="18" rx="12" fill="#2563EB" />
        <rect x="0" y="8" width="96" height="10" fill="#2563EB" />
        <rect x="14" y="30" width="58" height="6" rx="3" fill="#E5E7EB" />
        <rect x="14" y="43" width="68" height="6" rx="3" fill="#F1F5F9" />
        <rect x="14" y="56" width="40" height="6" rx="3" fill="#E0E7FF" />
      </g>

      {/* Bintang */}
      <g fill="#FBBF24">
        <path d="M60 118l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" />
        <path d="M246 110l2.5 5.5 5.5 2.5-5.5 2.5-2.5 5.5-2.5-5.5-5.5-2.5 5.5-2.5z" opacity="0.8" />
      </g>

      {/* Tren naik */}
      <g transform="translate(46 168)">
        <rect x="0" y="0" width="140" height="44" rx="12" fill="#FFFFFF" stroke="#E5E7EB" />
        <polyline
          points="14,32 38,22 62,26 88,12 122,8"
          fill="none"
          stroke="#10B981"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="122" cy="8" r="5" fill="#10B981" />
      </g>
    </svg>
  )
}
