/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      colors: {
        crimson: {
          DEFAULT: '#E11D2E',
          dark: '#BE1221',
          soft: '#FFF1F2',
        },
        surface: {
          DEFAULT: '#F3F4F6',
          pill: '#EEEEEE',
          canvas: '#ECEEF1',
        },
      },
    },
  },
  plugins: [],
};
