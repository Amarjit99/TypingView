'use client';

import { useSeasonalTheme } from '@/hooks/useSeasonalTheme';

export function ThemeApplier({ children }: { children: React.ReactNode }) {
  useSeasonalTheme();
  return <>{children}</>;
}
