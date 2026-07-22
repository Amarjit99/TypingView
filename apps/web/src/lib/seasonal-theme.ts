export type Season = 'spring' | 'summer' | 'fall' | 'winter' | 'halloween' | 'holiday' | 'default';

export interface SeasonalTheme {
  name: Season;
  label: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  cardBg: string;
  gradient: string;
  logoVariant: string;
  particleColor: string;
  decor: string;
  sounds: {
    background: string;
    click: string;
    celebration: string;
  };
}

export const seasonalThemes: Record<Season, SeasonalTheme> = {
  spring: {
    name: 'spring',
    label: '🌸 Spring',
    primaryColor: '#ec4899',
    secondaryColor: '#8b5cf6',
    accentColor: '#fbbf24',
    backgroundColor: '#1a0a1a',
    cardBg: 'rgba(236, 72, 153, 0.1)',
    gradient: 'linear-gradient(135deg, #ec4899, #8b5cf6)',
    logoVariant: 'spring',
    particleColor: '#ec4899',
    decor: '🌸',
    sounds: { background: 'adventure', click: 'click', celebration: 'victory' },
  },
  summer: {
    name: 'summer',
    label: '☀️ Summer',
    primaryColor: '#f97316',
    secondaryColor: '#eab308',
    accentColor: '#22d3ee',
    backgroundColor: '#0a0a1a',
    cardBg: 'rgba(249, 115, 22, 0.1)',
    gradient: 'linear-gradient(135deg, #f97316, #eab308)',
    logoVariant: 'summer',
    particleColor: '#f97316',
    decor: '☀️',
    sounds: { background: 'adventure', click: 'click', celebration: 'victory' },
  },
  fall: {
    name: 'fall',
    label: '🍂 Fall',
    primaryColor: '#d97706',
    secondaryColor: '#dc2626',
    accentColor: '#f59e0b',
    backgroundColor: '#0f0a05',
    cardBg: 'rgba(217, 119, 6, 0.1)',
    gradient: 'linear-gradient(135deg, #d97706, #dc2626)',
    logoVariant: 'fall',
    particleColor: '#d97706',
    decor: '🍂',
    sounds: { background: 'adventure', click: 'click', celebration: 'victory' },
  },
  winter: {
    name: 'winter',
    label: '❄️ Winter',
    primaryColor: '#06b6d4',
    secondaryColor: '#a5f3fc',
    accentColor: '#e0f2fe',
    backgroundColor: '#0a1218',
    cardBg: 'rgba(6, 182, 212, 0.1)',
    gradient: 'linear-gradient(135deg, #06b6d4, #a5f3fc)',
    logoVariant: 'winter',
    particleColor: '#06b6d4',
    decor: '❄️',
    sounds: { background: 'adventure', click: 'click', celebration: 'victory' },
  },
  halloween: {
    name: 'halloween',
    label: '🎃 Halloween',
    primaryColor: '#f97316',
    secondaryColor: '#a855f7',
    accentColor: '#22c55e',
    backgroundColor: '#0a000a',
    cardBg: 'rgba(249, 115, 22, 0.08)',
    gradient: 'linear-gradient(135deg, #f97316, #a855f7)',
    logoVariant: 'halloween',
    particleColor: '#f97316',
    decor: '🎃',
    sounds: { background: 'boss', click: 'click', celebration: 'victory' },
  },
  holiday: {
    name: 'holiday',
    label: '🎄 Holiday',
    primaryColor: '#22c55e',
    secondaryColor: '#ef4444',
    accentColor: '#fbbf24',
    backgroundColor: '#0a100a',
    cardBg: 'rgba(34, 197, 94, 0.1)',
    gradient: 'linear-gradient(135deg, #22c55e, #ef4444)',
    logoVariant: 'holiday',
    particleColor: '#22c55e',
    decor: '🎄',
    sounds: { background: 'adventure', click: 'click', celebration: 'victory' },
  },
  default: {
    name: 'default',
    label: 'TypeQuest',
    primaryColor: '#00d4ff',
    secondaryColor: '#7c3aed',
    accentColor: '#ffd700',
    backgroundColor: '#0a0a1a',
    cardBg: 'rgba(255, 255, 255, 0.05)',
    gradient: 'linear-gradient(135deg, #00d4ff, #7c3aed)',
    logoVariant: 'default',
    particleColor: '#00d4ff',
    decor: '⚔️',
    sounds: { background: 'menu', click: 'click', celebration: 'victory' },
  },
};

export function getCurrentSeason(): Season {
  const month = new Date().getMonth();
  if (month >= 2 && month <= 4) return 'spring';
  if (month >= 5 && month <= 7) return 'summer';
  if (month >= 8 && month <= 10) return 'fall';
  return 'winter';
}

export function getSeasonalTheme(): SeasonalTheme {
  const month = new Date().getMonth();
  const day = new Date().getDate();

  if (month === 9 && day >= 25) return seasonalThemes.halloween;
  if (month === 11 && day >= 15) return seasonalThemes.holiday;

  return seasonalThemes[getCurrentSeason()];
}

export const themeCSSProperties = (theme: SeasonalTheme): Record<string, string> => ({
  '--season-primary': theme.primaryColor,
  '--season-secondary': theme.secondaryColor,
  '--season-accent': theme.accentColor,
  '--season-bg': theme.backgroundColor,
  '--season-card-bg': theme.cardBg,
  '--season-gradient': theme.gradient,
  '--season-particle': theme.particleColor,
});
