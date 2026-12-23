/** @type {import('tailwindcss').Config} */
// An invitation card's maroon and gold on white, used by every page.
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Anuphan', 'system-ui', 'sans-serif'],
        display: ['Noto Serif Thai', 'serif'],
      },
      colors: {
        maroon: { light: '#8A2335', DEFAULT: '#6A1423', dark: '#4E0D19', deep: '#3A0A13', tint: '#FBF4F4' },
        gold: { light: '#F0DDAE', DEFAULT: '#D8B66A', seal: '#DDBB7A', dark: '#8A6420' },
        cream: '#FAF8F8',
        surface: '#FFFFFF',
        sand: '#F4EFF0',
        line: '#E6DFE0',
        ink: '#2A2024',
        muted: '#6B5F63',
        sage: { soft: '#E4EEE7', DEFAULT: '#4F8263', dark: '#3C6B4F' },
      },
    },
  },
  plugins: [],
}
