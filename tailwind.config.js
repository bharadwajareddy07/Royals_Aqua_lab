/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#142B45',
          dark: '#0E1F33',
          light: '#1E3D60',
        },
        brand: {
          blue: '#245B83',
          green: '#2D8A62',
          bg: '#F5F7FA',
          text: '#202B38',
          muted: '#748091',
          border: '#E3E8EF',
          warning: '#E8A23B',
          error: '#D9534F',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(20, 43, 69, 0.06), 0 1px 2px rgba(20, 43, 69, 0.04)',
        elevated: '0 8px 24px rgba(20, 43, 69, 0.12)',
      },
    },
  },
  plugins: [],
};
