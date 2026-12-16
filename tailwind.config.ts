import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        frost: '#EEF2F6',
        powder: {
          DEFAULT: '#ADC7E9',
          soft: '#DCE8F8',
          deep: '#244B94',
        },
        navy: {
          DEFAULT: '#0B1426',
          mid: '#1E3A73',
          muted: '#475569',
          onBlue: '#1B2B48',
        },
        coral: {
          DEFAULT: '#FF7A59',
          soft: '#FFD8CC',
          deep: '#B83B1B',
          ink: '#7D220D',
        },
        surface: '#FFFFFF',
        success: {
          DEFAULT: '#15803D',
          soft: '#ECFDF5',
        },
      },
      fontFamily: {
        display: ['Fraunces', 'Georgia', '"Times New Roman"', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', '"Segoe UI"', 'sans-serif'],
      },
      borderRadius: {
        card: '20px',
        section: '32px',
      },
      keyframes: {
        'grad-shift': {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
        'grad-text': {
          to: { backgroundPosition: '200% 0' },
        },
        marquee: {
          to: { transform: 'translateX(-50%)' },
        },
        'drift-bg': {
          to: { transform: 'translate3d(3%, 2.5%, 0) rotate(5deg) scale(1.06)' },
        },
        'sun-pulse': {
          '0%, 100%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.07)' },
        },
        'ring-spin': {
          to: { transform: 'rotateX(-10deg) rotateY(360deg)' },
        },
        'cube-spin': {
          to: { transform: 'rotateX(360deg) rotateY(720deg)' },
        },
        'wave-bar': {
          '0%, 100%': { height: '18%' },
          '50%': { height: '100%' },
        },
        'dash-move': {
          to: { strokeDashoffset: '-28' },
        },
        'ping-ring': {
          from: { transform: 'scale(0.6)', opacity: '0.9' },
          to: { transform: 'scale(3.1)', opacity: '0' },
        },
        blink: {
          '50%': { opacity: '0' },
        },
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' },
        },
      },
      animation: {
        'grad-shift': 'grad-shift 16s ease-in-out infinite',
        'grad-text': 'grad-text 6s linear infinite',
        marquee: 'marquee 32s linear infinite',
        'drift-bg': 'drift-bg 20s ease-in-out infinite alternate',
        'sun-pulse': 'sun-pulse 4.5s ease-in-out infinite',
        'ring-spin': 'ring-spin 26s linear infinite',
        'cube-spin': 'cube-spin 14s linear infinite',
        'wave-bar': 'wave-bar 1s ease-in-out infinite',
        'dash-move': 'dash-move 1.4s linear infinite',
        'ping-ring': 'ping-ring 1.8s ease-out infinite',
        blink: 'blink 1s steps(1) infinite',
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
      },
    },
  },
  plugins: [],
};

export default config;
