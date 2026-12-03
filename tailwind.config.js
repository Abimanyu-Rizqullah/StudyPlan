/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      colors: {
        primary: 'var(--app-primary)',
        text: 'var(--app-text)',
        surface: 'var(--app-surface)',
        bg: 'var(--app-bg)',
        success: 'var(--app-success)',
        warning: 'var(--app-warning)',
        danger: 'var(--app-danger)',
        'danger-solid': 'var(--app-danger-solid)',
        'primary-container': 'var(--app-primary-container)',
      },
      borderRadius: {
        'card': '16px',
        'card-lg': '24px',
        'chip': '9999px',
        'btn': '12px',
        'btn-lg': '14px',
      },
      boxShadow: {
        'soft': '0 4px 16px rgba(26, 27, 38, 0.08)',
        'card': '0 2px 8px rgba(26, 27, 38, 0.06)',
      },
      fontSize: {
        'display': ['32px', { lineHeight: '40px', fontWeight: '700' }],
        'heading': ['24px', { lineHeight: '32px', fontWeight: '700' }],
        'subheading': ['20px', { lineHeight: '28px', fontWeight: '600' }],
        'label': ['14px', { lineHeight: '20px', fontWeight: '500' }],
        'metadata': ['12px', { lineHeight: '16px', fontWeight: '400' }],
      },
    },
  },
  plugins: [],
}