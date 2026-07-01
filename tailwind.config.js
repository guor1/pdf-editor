/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        border: '#e2e8f0',
        'panel-bg': '#f8f9fa',
        'canvas-bg': '#e2e8f0',
        'toolbar-bg': '#1e293b',
      },
    },
  },
  plugins: [],
}
