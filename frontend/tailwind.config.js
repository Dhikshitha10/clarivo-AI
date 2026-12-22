/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        clarivo: {
          bg: '#08060D',
          surface: '#120B1D',
          sidebar: '#160B25',
          darkPurple: '#240B45',
          royal: '#7024C9',
          violet: '#A855F7',
          cyan: '#00D9FF',
          text: '#F5F1FA',
          muted: '#A49AAF',
          border: '#30243D',
        },
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        'neon-purple': '0 0 24px -6px rgba(168, 85, 247, 0.35)',
        'neon-cyan': '0 0 24px -6px rgba(0, 217, 255, 0.28)',
        'card-subtle': '0 12px 32px -12px rgba(8, 6, 13, 0.85)',
      },
    },
  },
  plugins: [],
};
