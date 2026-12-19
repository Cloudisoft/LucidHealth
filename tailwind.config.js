/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        midnight: '#071426',
        deep: '#12294A',
        teal: { DEFAULT: '#12A3A0', light: '#3FD6CF', glow: '#7FF6EE' },
        cyan: '#8AF3FF',
        mist: '#EEF4F8',
        coral: '#F26A4B',
      },
      fontFamily: {
        display: ['"Manrope Variable"', 'Manrope', 'system-ui', 'sans-serif'],
        sans: ['"Inter Variable"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      letterSpacing: { eyebrow: '0.28em' },
    },
  },
  plugins: [],
}
