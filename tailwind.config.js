/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f0fdf9',
          100: '#ccfbf1',
          200: '#99f6e4',
          300: '#5eead4',
          400: '#2dd4bf',
          500: '#14b8a6', // Calming sage teal
          600: '#0d9488',
          700: '#0f766e',
        },
        primary: {
          50: '#f5f7ff',
          100: '#eef2ff',
          200: '#e0e7ff',
          300: '#c7d2fe',
          400: '#a5b4fc',
          500: '#6366f1', // Soft Periwinkle Indigo
          600: '#4f46e5',
          700: '#4338ca',
          800: '#3730a3',
          900: '#312e81',
        },
        smoothie: {
          bg: '#0b1120',       // Eye-soothing deep slate
          surface: '#131d31',  // Soft surface slate
          card: '#18243c',     // Gentle card background
          border: '#233252',   // Muted calm border
          textMuted: '#94a3b8',
          accentSage: '#4ade80',
          accentLavender: '#c084fc',
        }
      }
    },
  },
  plugins: [],
}
