/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        forest: '#173d30',
        leaf: '#397456',
        citrus: '#e9a546',
        paper: '#f7f8f4',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['Georgia', 'serif'],
      },
      boxShadow: {
        soft: '0 20px 70px -32px rgba(27, 55, 42, .20)',
      },
    },
  },
  plugins: [],
};
