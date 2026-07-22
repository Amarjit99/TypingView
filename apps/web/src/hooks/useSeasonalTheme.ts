'use client';

import { useEffect, useMemo } from 'react';
import { getSeasonalTheme, themeCSSProperties, type Season, type SeasonalTheme } from '@/lib/seasonal-theme';

export function useSeasonalTheme(): SeasonalTheme {
  const theme = useMemo(() => getSeasonalTheme(), []);

  useEffect(() => {
    const props = themeCSSProperties(theme);
    const root = document.documentElement;
    Object.entries(props).forEach(([key, value]) => {
      root.style.setProperty(key, value);
    });
    return () => {
      Object.keys(props).forEach((key) => {
        root.style.removeProperty(key);
      });
    };
  }, [theme]);

  return theme;
}

export function useIsSeason(season: Season): boolean {
  return useMemo(() => getSeasonalTheme().name === season, []);
}
