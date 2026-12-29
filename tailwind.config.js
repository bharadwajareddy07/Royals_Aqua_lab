/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#49252F', // Deep Burgundy
          dark: '#381B23',
          light: '#5D313E',
        },
        brand: {
          blue: '#824653',    // Muted Rose (primary action accent)
          rose: '#B77D83',    // Dusty Rose
          blush: '#F1E5E5',   // Blush Background
          green: '#2D8A62',   // Semantic success
          bg: '#F8F5F3',      // Warm Workspace
          text: '#2F1D22',    // Deep warm text
          muted: '#7A656B',   // Muted warm secondary text
          border: '#E5D8DA',  // Soft warm border
          warning: '#C98A2C',
          error: '#B93E47',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(73, 37, 47, 0.06), 0 1px 2px rgba(73, 37, 47, 0.04)',
        elevated: '0 8px 24px rgba(73, 37, 47, 0.14)',
      },
    },
  },
  plugins: [],
};
