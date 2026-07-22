import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        background: '#0a0a1a',
        foreground: '#e8e8f0',
        card: {
          DEFAULT: 'rgba(15, 15, 35, 0.8)',
          foreground: '#e8e8f0',
        },
        popover: {
          DEFAULT: 'rgba(20, 20, 45, 0.95)',
          foreground: '#e8e8f0',
        },
        primary: {
          DEFAULT: '#00d4ff',
          foreground: '#0a0a1a',
        },
        secondary: {
          DEFAULT: '#7c3aed',
          foreground: '#ffffff',
        },
        muted: {
          DEFAULT: 'rgba(255, 255, 255, 0.05)',
          foreground: '#8888aa',
        },
        accent: {
          DEFAULT: '#ffd700',
          foreground: '#0a0a1a',
        },
        destructive: {
          DEFAULT: '#ff3366',
          foreground: '#ffffff',
        },
        border: 'rgba(255, 255, 255, 0.08)',
        input: 'rgba(255, 255, 255, 0.06)',
        ring: '#00d4ff',
      },
      borderRadius: {
        lg: '0.5rem',
        md: 'calc(0.5rem - 2px)',
        sm: 'calc(0.5rem - 4px)',
      },
    },
  },
  plugins: [],
};
export default config;
