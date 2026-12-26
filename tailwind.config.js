/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: '#C8102E',
        ink: '#111111',
        mist: '#F6F6F6',
        line: '#E5E7EB',
        night: '#0F0F10',
      },
      fontFamily: {
        display: ['Barlow Condensed', 'Pretendard Variable', 'sans-serif'],
        sans: ['Pretendard Variable', 'Pretendard', 'system-ui', 'sans-serif'],
      },
    },
  },
}
