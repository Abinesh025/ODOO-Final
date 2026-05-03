/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        odoo: {
          bg: 'var(--bg)',
          section: 'var(--section-bg)',
          card: 'var(--card)',
          border: 'var(--border)',
          primary: 'var(--primary)',
          primaryHover: 'var(--primary-hover)',
          accent: 'var(--accent)',
          text: 'var(--text)',
          muted: 'var(--muted)',
          inputBg: 'var(--input-bg)',
          inputBorder: 'var(--input-border)',
        },
      },
    },
  },
  plugins: [],
};
