import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        ivory: '#F5EFE5',
        champagne: 'rgb(var(--c-champagne, 185 154 101) / <alpha-value>)',
        olive: '#253B30',
        espresso: 'rgb(var(--c-espresso, 32 29 25) / <alpha-value>)',
        sand: '#D8C4AC',
        'ivory-dark': '#EAE1D3',
        'espresso-soft': '#2E2A24',
      },
      fontFamily: {
        serif: ['var(--font-cormorant)', 'Georgia', 'serif'],
        sans: ['var(--font-manrope)', 'system-ui', 'sans-serif'],
      },
      letterSpacing: {
        editorial: '0.18em',
        widest: '0.28em',
      },
      transitionTimingFunction: {
        luxury: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
};

export default config;
