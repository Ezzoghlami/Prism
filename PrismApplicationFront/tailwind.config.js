/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    "./src/**/*.{html,ts}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#1E3A8A',
          dark: '#1e1b4b',
          light: '#3B82F6',
        },
        institutional: {
          navy: '#1E3A8A',
          gold: '#F59E0B',
          white: '#FDFBF7',
        }
      },
      borderRadius: {
        'premium': '12px',
      }
    },
  },
  plugins: [],
}
