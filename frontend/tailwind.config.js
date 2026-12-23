/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      colors: {
        surface: {
          950: '#060b14',
          900: '#0b1220',
          850: '#0f1829',
          800: '#131f33',
          700: '#1d2d47',
        },
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(45, 212, 191, 0.14), 0 12px 32px -12px rgba(14, 165, 233, 0.25)',
      },
    },
  },
  plugins: [],
};
