export const routeChunks: Record<string, { priority: 'high' | 'medium' | 'low'; preload?: boolean }> = {
  '/': { priority: 'high', preload: true },
  '/practice': { priority: 'high' },
  '/mini-games': { priority: 'high' },
  '/multiplayer': { priority: 'medium' },
  '/stories': { priority: 'medium' },
  '/courses': { priority: 'medium' },
  '/bosses': { priority: 'medium' },
  '/ai-coach': { priority: 'low' },
  '/leaderboard': { priority: 'low' },
  '/shop': { priority: 'low' },
  '/profile': { priority: 'low' },
  '/settings': { priority: 'low' },
};

export function preloadRoute(path: string): void {
  if (typeof document === 'undefined') return;
  const link = document.createElement('link');
  link.rel = 'prefetch';
  link.href = path;
  link.as = 'document';
  document.head.appendChild(link);
}

export function preloadCriticalRoutes(): void {
  const critical = Object.entries(routeChunks).filter(([_, config]) => config.preload);
  critical.forEach(([path]) => preloadRoute(path));
}

export function addPreconnectHint(url: string, crossOrigin?: boolean): void {
  if (typeof document === 'undefined') return;
  const link = document.createElement('link');
  link.rel = 'preconnect';
  link.href = url;
  if (crossOrigin) link.crossOrigin = 'anonymous';
  document.head.appendChild(link);
}

export function getDynamicImportConfig(modulePath: string): { loading: 'lazy' | 'eager'; ssr: boolean } {
  const lazyRoutes = ['/multiplayer', '/bosses', '/ai-coach', '/shop', '/chat'];
  const isLazy = lazyRoutes.some((route) => modulePath.includes(route));
  return { loading: isLazy ? 'lazy' : 'eager', ssr: !isLazy };
}
