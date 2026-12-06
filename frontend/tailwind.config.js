/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#480C0E',
        'dark-red': '#1E1310',
        secondary: '#A5BCD3',
        'light-green': '#F2E6C1',
        'warm-cream': '#F2E6C1',
        background: '#FBF9F4',
        coral: '#A5BCD3',
        surface: '#FFFFFF',
        text: '#442C23',
        muted: '#6F5C53',
        border: '#E9DFD4',
        forest: '#442C23',
        leaf: '#480C0E',
        cerulean: '#A5BCD3',
        potting: '#442C23',
        java: '#1E1310',
        citrus: '#d29a4f',
        paper: '#FBF9F4',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['Playfair Display', 'Georgia', 'serif'],
      },
      boxShadow: {
        soft: '0 20px 70px -32px rgba(27, 55, 42, .20)',
      },
    },
  },
  plugins: [],
};
