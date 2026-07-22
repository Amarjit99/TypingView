export function measureRenderTime(componentName: string) {
  if (process.env.NODE_ENV !== 'development') return { start: () => {}, end: () => {} };
  const start = performance.now();
  return {
    start: () => {},
    end: () => {
      const duration = performance.now() - start;
      if (duration > 16) {
        console.warn(`[Perf] ${componentName} took ${duration.toFixed(1)}ms to render`);
      }
    },
  };
}

export function trackInteraction(name: string) {
  if (typeof window === 'undefined' || process.env.NODE_ENV !== 'development') return;
  performance.mark(`${name}-start`);
  return {
    end: () => {
      performance.mark(`${name}-end`);
      performance.measure(name, `${name}-start`, `${name}-end`);
      const entries = performance.getEntriesByName(name);
      if (entries.length > 0) {
        const duration = entries[entries.length - 1].duration;
        if (duration > 100) {
          console.warn(`[Perf] Interaction "${name}" took ${duration.toFixed(1)}ms`);
        }
      }
    },
  };
}
