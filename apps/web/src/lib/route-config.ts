export const routeConfig = {
  games: {
    WordBlast: () => import('../components/game/WordBlast'),
    KeyboardNinja: () => import('../components/game/KeyboardNinja'),
    SpeedRun: () => import('../components/game/SpeedRun'),
    LetterRain: () => import('../components/game/LetterRain'),
    TypeRush: () => import('../components/game/TypeRush'),
    MemoryMatch: () => import('../components/game/MemoryMatch'),
    TypingTrivia: () => import('../components/game/TypingTrivia'),
    KeyboardKata: () => import('../components/game/KeyboardKata'),
  },
  preload: {
    high: ['/arena', '/adventure', '/practice'],
    medium: ['/bosses', '/shop', '/hall-of-fame'],
    low: ['/settings', '/analytics', '/admin'],
  },
};

export function getGameComponent(type: string) {
  return routeConfig.games[type as keyof typeof routeConfig.games]?.();
}
