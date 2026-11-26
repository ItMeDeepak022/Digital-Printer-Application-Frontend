/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './src/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        obsidian: {
          DEFAULT: '#11131A',
          soft: '#181B24',
        },
        stone: {
          50: '#FAF9F6',
          100: '#F4F1EA',
          200: '#E7E2D6',
          300: '#CFC8B8',
        },
        ink: {
          DEFAULT: '#141619',
          muted: '#5A5F66',
        },
        forest: {
          DEFAULT: '#2D6A4F',
          dark: '#1B4332',
          bright: '#52B788',
          light: '#D8F3DC',
        },
        copper: {
          DEFAULT: '#C07A3E',
          bright: '#D98E4E',
          deep: '#9E541B',
          dark: '#8C4A19',
          light: '#F5E6D3',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        fadeUp: 'fadeUp 0.35s ease-out both',
      },
    },
  },
  plugins: [],
};
