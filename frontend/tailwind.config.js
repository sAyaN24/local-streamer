/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      // Apple-style palette: neutral greys in place of Tailwind's blue-tinted slate.
      colors: {
        slate: {
          50: '#f5f5f7',
          100: '#ededf0',
          200: '#e3e3e8',
          300: '#d2d2d7',
          400: '#a1a1a6',
          500: '#6e6e73',
          600: '#515154',
          700: '#424245',
          800: '#2c2c2e',
          900: '#1d1d1f',
          950: '#000000',
        },
        brand: {
          50: '#eef6ff',
          100: '#d9ebff',
          200: '#b3d7ff',
          300: '#6cb6ff',
          400: '#2997ff',
          500: '#0071e3',
          600: '#0077ed',
          700: '#0066cc',
          800: '#004f9e',
          900: '#003a75',
        },
      },
      // SF Pro on Apple devices; bundled Inter everywhere else.
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', '"Inter Variable"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
