/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        heading: ['Space Grotesk', 'sans-serif'],
        body: ['Outfit', 'sans-serif'],
        code: ['Fira Code', 'monospace'],
      },
      colors: {
        base: '#06070d',
        surface: 'rgba(13, 15, 28, 0.7)',
        accent: '#a855f7',
        cyanAccent: '#06b6d4',
      }
    },
  },
  plugins: [],
}
