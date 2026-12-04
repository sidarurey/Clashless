import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  corePlugins: { preflight: true },
  darkMode: 'media',
  theme: { extend: {} },
  plugins: [],
} satisfies Config;
