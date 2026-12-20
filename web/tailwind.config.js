/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"IBM Plex Sans Thai"', 'system-ui', 'sans-serif'],
      },
      colors: {
        paper: '#FBF8F3',
        ink: '#2B2A28',
        gold: {
          50: '#FBF6EA',
          100: '#F4E8C7',
          400: '#C9A24B',
          500: '#B08A35',
          600: '#8C6B24',
        },
      },
    },
  },
  plugins: [],
}
