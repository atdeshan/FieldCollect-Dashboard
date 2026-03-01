/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        primary: {
          50:  'rgb(var(--primary-50)  / <alpha-value>)',
          100: 'rgb(var(--primary-100) / <alpha-value>)',
          200: 'rgb(var(--primary-200) / <alpha-value>)',
          300: 'rgb(var(--primary-300) / <alpha-value>)',
          500: 'rgb(var(--primary-500) / <alpha-value>)',
          600: 'rgb(var(--primary-600) / <alpha-value>)',
          700: 'rgb(var(--primary-700) / <alpha-value>)',
        },
        orgA: { 50: '#EBF5FB', 100: '#D6EAF8', 200: '#AED6F1', 300: '#85C1E9', 400: '#5DADE2', 500: '#2E86C1', 600: '#2471A3', 700: '#1A5276', 800: '#154360', 900: '#0E2F44' },
        orgB: { 50: '#F5EEF8', 100: '#E8DAEF', 200: '#D2B4DE', 300: '#BB8FCE', 400: '#A569BD', 500: '#8E44AD', 600: '#7D3C98', 700: '#6C3483', 800: '#5B2C6F', 900: '#4A235A' },
        super: { 50: '#FEF9E7', 100: '#FCF3CF', 200: '#F9E79F', 300: '#F7DC6F', 400: '#F4D03F', 500: '#D4AC0D', 600: '#B7950B', 700: '#9A7D0A', 800: '#7D6608', 900: '#604E06' },
      },
    },
  },
  plugins: [],
};
