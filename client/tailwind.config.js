/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
          800: '#1e40af',
          900: '#1e3a8a',
        },
        dark: {
          bg: 'var(--dark-bg)',
          sidebar: 'var(--dark-sidebar)',
          card: 'var(--dark-card)',
          hover: 'var(--dark-hover)',
          surface: 'var(--dark-surface)',
          'surface-hover': 'var(--dark-surface-hover)',
          elevated: 'var(--dark-elevated)',
          'text-primary': 'var(--dark-text-primary)',
          'text-secondary': 'var(--dark-text-secondary)',
          'text-tertiary': 'var(--dark-text-tertiary)',
          border: 'var(--dark-border)',
          'border-subtle': 'var(--dark-border-subtle)',
          'border-input': 'var(--dark-border-input)',
        },
        gray: {
          750: '#2d3748',
          850: '#1a202c',
        },
      },
      boxShadow: {
        'dark-card': 'var(--dark-shadow-card)',
        'dark-elevated': 'var(--dark-shadow-elevated)',
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-in-out',
        'slide-up': 'slideUp 0.5s ease-out',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
};
