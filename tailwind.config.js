/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        surface: {
          900: '#0b0f19',
          800: '#131a29',
          700: '#1c263b',
          600: '#27344f',
        },
      },
    },
  },
  plugins: [],
};
