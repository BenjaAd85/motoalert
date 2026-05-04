import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        hud: {
          bg: '#0D0C08',
          surface: '#1A1510',
          card: '#211C14',
          border: '#2E2418',
          primary: '#FF7700',
          'primary-dim': '#CC5500',
          secondary: '#FF3333',
          tertiary: '#FFCC00',
          neutral: '#807360',
          text: '#FFFFFF',
          'text-dim': '#9A8878',
          'text-muted': '#4A3C32',
        },
        hazard: {
          police: '#FF3333',
          radar: '#FF7700',
          camera: '#FF7700',
          accident: '#FFCC00',
          roadblock: '#807360',
        },
      },
      fontFamily: {
        hud: ['var(--font-space-grotesk)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-share-tech-mono)', 'monospace'],
      },
      animation: {
        'ping-slow': 'ping 2s cubic-bezier(0, 0, 0.2, 1) infinite',
        'slide-up': 'slideUp 0.3s ease-out',
        'fade-in': 'fadeIn 0.2s ease-out',
        'pulse-glow': 'pulseGlow 2s ease-in-out infinite',
        'scan-line': 'scanLine 3s linear infinite',
      },
      keyframes: {
        slideUp: {
          '0%': { transform: 'translateY(100%)' },
          '100%': { transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 16px rgba(255,119,0,0.4)' },
          '50%': { boxShadow: '0 0 40px rgba(255,119,0,0.85)' },
        },
        scanLine: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(400%)' },
        },
      },
      boxShadow: {
        'glow-primary': '0 0 24px rgba(255,119,0,0.5)',
        'glow-secondary': '0 0 24px rgba(255,51,51,0.5)',
        'glow-tertiary': '0 0 24px rgba(255,204,0,0.5)',
      },
    },
  },
  plugins: [],
}

export default config
