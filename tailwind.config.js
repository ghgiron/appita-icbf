/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        icbf: {
          blue: {
            DEFAULT: '#004884',
            light: '#005fa8',
            dark: '#003360',
            bg: '#e6f0fa',
          },
          green: {
            DEFAULT: '#80BA27',
            light: '#97d23d',
            dark: '#65931c',
            bg: '#f1f8e9',
          },
          neutral: {
            bg: '#f4f6f8',
            card: '#ffffff',
            border: '#e1e5eb',
          }
        }
      },
      fontFamily: {
        sans: ['Outfit', 'Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
