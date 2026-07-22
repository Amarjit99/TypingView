export const gameColors = {
  background: '#0a0a1a',
  foreground: '#e8e8f0',
  card: 'rgba(15, 15, 35, 0.8)',
  primary: '#00d4ff',
  secondary: '#7c3aed',
  accent: '#ffd700',
  success: '#22ff66',
  danger: '#ff3366',
  warning: '#ffaa00',
  muted: '#8888aa',
  border: 'rgba(255, 255, 255, 0.08)',
  primaryGradient: 'linear-gradient(135deg, #00d4ff, #0099cc)',
  secondaryGradient: 'linear-gradient(135deg, #7c3aed, #6d28d9)',
  accentGradient: 'linear-gradient(135deg, #ffd700, #ffaa00)',
  xpGradient: 'linear-gradient(90deg, #00d4ff, #7c3aed)',
  textGlow: '0 0 20px rgba(0, 212, 255, 0.5)',
} as const;

export const gameFonts = {
  pixel: "'Press Start 2P', monospace",
  body: "'Inter', system-ui, sans-serif",
  mono: "'JetBrains Mono', monospace",
} as const;

export const gameAnimations = {
  pulseGlow: 'pulseGlow 2s ease-in-out infinite',
  float: 'float 3s ease-in-out infinite',
  shimmer: 'shimmer 3s infinite',
  slideUp: 'slideUp 0.4s ease-out',
  fadeIn: 'fadeIn 0.3s ease-out',
  scaleBounce: 'scaleBounce 0.5s ease-out',
  shake: 'shake 0.4s ease-in-out',
  xpFloat: 'xpFloat 1s ease-out forwards',
  levelUpFlash: 'levelUpFlash 0.8s ease-out',
  confettiFall: 'confettiFall 2s ease-in forwards',
} as const;

export const gameBreakpoints = {
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
  '2xl': '1536px',
} as const;

export const gameZIndex = {
  base: 0,
  content: 10,
  sticky: 20,
  navbar: 30,
  sidebar: 40,
  dropdown: 50,
  modal: 60,
  tooltip: 70,
  toast: 80,
  overlay: 90,
  scanline: 9999,
} as const;

export const gameEasing = {
  bounce: 'cubic-bezier(0.68, -0.55, 0.27, 1.55)',
  smooth: 'cubic-bezier(0.4, 0, 0.2, 1)',
  spring: 'cubic-bezier(0.175, 0.885, 0.32, 1.275)',
} as const;
