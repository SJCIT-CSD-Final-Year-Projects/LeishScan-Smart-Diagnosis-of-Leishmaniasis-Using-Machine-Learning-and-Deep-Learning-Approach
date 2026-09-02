/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#1A6B3C',
          dark: '#145530',
          light: '#86EFAC',
        },
        accent: {
          DEFAULT: '#0D7377',
          light: '#14B8A6',
        },
        warning: '#D97706',
        danger: '#DC2626',
        safe: '#059669',
        surface: {
          DEFAULT: '#FFFFFF',
          alt: '#F8FAFC',
        },
        'text-primary': '#1E293B',
        'text-muted': '#64748B',
        border: '#E2E8F0',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(0,0,0,0.08), 0 4px 16px rgba(0,0,0,0.04)',
        'card-hover': '0 4px 12px rgba(0,0,0,0.12), 0 8px 24px rgba(0,0,0,0.06)',
        navbar: '0 1px 3px rgba(0,0,0,0.1)',
      },
    },
  },
  plugins: [],
}
