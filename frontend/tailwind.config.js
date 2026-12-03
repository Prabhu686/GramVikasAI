/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50:  '#f0fdf4',
          100: '#dcfce7',
          200: '#bbf7d0',
          300: '#86efac',
          400: '#4ade80',
          500: '#22c55e',
          600: '#2d6a4f',
          700: '#1b4332',
          800: '#143326',
          900: '#0d2318',
        },
        earth: {
          100: '#f5f0e8',
          200: '#e8dcc8',
          300: '#c8a97a',
          400: '#a67c52',
          500: '#7c5c3a',
        },
        cream: '#faf7f2',
        gold: {
          400: '#d4a843',
          500: '#b8922e',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
