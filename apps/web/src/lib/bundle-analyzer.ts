import { useCallback, useEffect, useRef } from 'react';

const isDev = process.env.NODE_ENV === 'development';

const renderTimes = new Map<string, number[]>();

export function trackRenderTime(componentName: string): () => void {
  if (!isDev) return () => {};
  const start = performance.now();
  return () => {
    const duration = performance.now() - start;
    const times = renderTimes.get(componentName) || [];
    times.push(duration);
    if (times.length > 100) times.shift();
    renderTimes.set(componentName, times);
    const avg = times.reduce((a, b) => a + b, 0) / times.length;
    console.debug(`[RenderTracker] ${componentName}: ${duration.toFixed(2)}ms (avg: ${avg.toFixed(2)}ms, renders: ${times.length})`);
  };
}

export function getRenderStats(): Record<string, { avg: number; max: number; min: number; count: number }> {
  const stats: Record<string, { avg: number; max: number; min: number; count: number }> = {};
  for (const [name, times] of renderTimes) {
    stats[name] = {
      avg: times.reduce((a, b) => a + b, 0) / times.length,
      max: Math.max(...times),
      min: Math.min(...times),
      count: times.length,
    };
  }
  return stats;
}

export function useBundleTracker(componentName: string): void {
  const renderCount = useRef(0);
  const mountTime = useRef(0);

  useEffect(() => {
    if (!isDev) return;
    mountTime.current = performance.now();
    return () => {
      const lifetime = performance.now() - mountTime.current;
      console.debug(`[BundleTracker] ${componentName} mounted for ${lifetime.toFixed(2)}ms, rendered ${renderCount.current}x`);
    };
  }, [componentName]);

  useEffect(() => {
    if (!isDev) return;
    renderCount.current += 1;
  });
}

export function useRenderTime(componentName: string): () => void {
  return useCallback(() => trackRenderTime(componentName), [componentName]);
}
