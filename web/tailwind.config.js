/** @type {import('tailwindcss').Config} */
// Palette from the design canvas, style C (soft and warm).
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Anuphan', 'system-ui', 'sans-serif'],
        display: ['Chonburi', 'serif'],
        hand: ['Mali', 'cursive'],
      },
      colors: {
        cream: '#FAF6EF',
        surface: '#FFFDF8',
        sand: '#F1EADF',
        line: '#E6DED2',
        ink: '#3A332C',
        muted: '#7A7067',
        clay: {
          light: '#D27860',
          DEFAULT: '#C8684F',
          dark: '#A9543F',
          deep: '#8E4A3A',
        },
        gold: {
          light: '#F3E3B8',
          DEFAULT: '#D9B572',
          seal: '#DDBB7A',
          dark: '#B08A4A',
        },
        sage: {
          soft: '#E4EEE7',
          DEFAULT: '#6E9A7E',
          dark: '#4E7A5E',
        },
      },
    },
  },
  plugins: [],
}
