import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#faf5e6',
        paper: '#fffdf6',
        line: '#e0d3b4',
        sage: '#9caf88',
        olive: '#66763c',
        beige: '#ecdcc0',
        mustard: '#e8c96a',
        pink: '#d4929e',
        ink: '#3a3a2b',
        soft: '#7a7a62',
      },
      fontFamily: {
        display: ['var(--font-display)', 'serif'],
        body: ['var(--font-body)', 'sans-serif'],
        hand: ['var(--font-hand)', 'cursive'],
      },
    },
  },
  plugins: [],
};
export default config;
