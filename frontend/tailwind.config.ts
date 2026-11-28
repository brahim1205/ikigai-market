import type { Config } from 'tailwindcss'

/**
 * Jetons de design IKIGAÏ Market.
 * Utiliser `brand`, `brand-hover`, `brand-soft` plutôt que des couleurs hexadécimales en dur.
 */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter Variable"', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: {
          DEFAULT: '#FE7C04',
          hover: '#E56D03',
          soft: '#FEF1E1',
        },
      },
    },
  },
  plugins: [],
} satisfies Config
