/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        creme: {
          DEFAULT: '#FFF9F5',
          suave: '#FDF0EC',
          borda: '#EFE2DA',
        },
        cacau: {
          DEFAULT: '#2D2322',
          suave: '#6B5B57',
        },
        framboesa: {
          DEFAULT: '#D95F76',
          hover: '#BF4B62',
          claro: '#FCECEF',
        },
        menta: {
          DEFAULT: '#2E8B6E',
          hover: '#24725A',
          claro: '#E8F6F1',
        },
        mel: {
          DEFAULT: '#E5A952',
          claro: '#FEF7EA',
        },
      },
      fontFamily: {
        sans: ['var(--font-nunito)', 'system-ui', 'sans-serif'],
        serif: ['var(--font-fraunces)', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
};
