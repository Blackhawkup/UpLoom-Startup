/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        uploom: {
          50: '#ECFDF5',
          100: '#D1FAE5',
          200: '#A7F3D0',
          300: '#6EE7B7',
          400: '#34D399',
          500: '#00D1B2', // UpLoom Primary Turquoise
          600: '#00B89C',
          700: '#009680',
          800: '#007564',
          900: '#005448',
          glow: 'rgba(0, 209, 178, 0.15)',
        },
        slate: {
          850: '#151D2A',
          925: '#0B0F17',
        }
      },
      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          'sans-serif',
        ],
        mono: [
          'JetBrains Mono',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'Monaco',
          'Consolas',
          'monospace',
        ],
      },
      boxShadow: {
        'subtle': '0 1px 3px 0 rgba(0, 0, 0, 0.04), 0 1px 2px -1px rgba(0, 0, 0, 0.03)',
        'card': '0 4px 20px -2px rgba(11, 15, 23, 0.05), 0 2px 6px -1px rgba(11, 15, 23, 0.02)',
        'card-hover': '0 12px 30px -4px rgba(11, 15, 23, 0.08), 0 4px 12px -2px rgba(0, 209, 178, 0.08)',
        'turq-glow': '0 0 25px -5px rgba(0, 209, 178, 0.4)',
      },
      backgroundImage: {
        'grid-pattern': "radial-gradient(circle, #E5E7EB 1px, transparent 1px)",
      },
      backgroundSize: {
        'grid-sm': '24px 24px',
        'grid-md': '32px 32px',
      }
    },
  },
  plugins: [],
}
