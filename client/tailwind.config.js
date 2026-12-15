/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        lavender: {
          DEFAULT: '#B99AE8',
          dark: '#7652A8',
          light: '#EDE3FA',
          bg: '#FAF8FD',
        },
        blush: '#F8DCEB',
        ink: '#292334',
      },
      fontFamily: {
        sans: ['Nunito', 'Poppins', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 8px 30px rgba(118, 82, 168, 0.12)',
        card: '0 4px 20px rgba(118, 82, 168, 0.10)',
      },
      borderRadius: {
        xl2: '1.25rem',
      },
    },
  },
  plugins: [],
};
