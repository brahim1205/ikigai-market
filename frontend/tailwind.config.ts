import type { Config } from 'tailwindcss'
import colors from 'tailwindcss/colors'

/**
 * Jetons de design IKIGAÏ Market.
 *
 * - `brand` : orange de la marque, réservé aux actions et aux prix (pas aux fonds de section).
 * - `gray` : remplacé par la palette « stone » (neutres chauds), utilisée partout pour le texte,
 *   les bordures et les fonds. Ne pas réintroduire de couleurs hexadécimales en dur.
 * - Arrondis : `rounded-xl` pour les contrôles, `rounded-2xl` pour les cartes et blocs,
 *   `rounded-full` pour les pastilles et boutons icône.
 * - Ombres : `shadow-card` au repos, `shadow-lift` au survol, `shadow-pop` pour les menus.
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
        gray: colors.stone,
        brand: {
          DEFAULT: '#FE7C04',
          hover: '#E56D03',
          soft: '#FEF1E1',
          50: '#FFF7ED',
          100: '#FEF1E1',
          200: '#FDDDB8',
          300: '#FCC184',
          400: '#FD9D3F',
          500: '#FE7C04',
          600: '#E56D03',
          700: '#B85404',
          800: '#8F420A',
          900: '#74380C',
        },
        ink: colors.stone[900],
        canvas: '#FBFAF8',
        sand: '#F3E9DC',
        whatsapp: { DEFAULT: '#25D366', hover: '#1EBE5A' },
      },
      boxShadow: {
        card: '0 1px 2px rgb(28 25 23 / 0.04), 0 1px 3px rgb(28 25 23 / 0.06)',
        lift: '0 4px 12px rgb(28 25 23 / 0.06), 0 12px 32px rgb(28 25 23 / 0.08)',
        pop: '0 8px 24px rgb(28 25 23 / 0.12), 0 2px 6px rgb(28 25 23 / 0.06)',
      },
      letterSpacing: {
        tightish: '-0.015em',
      },
      maxWidth: {
        site: '80rem',
      },
    },
  },
  plugins: [],
} satisfies Config
