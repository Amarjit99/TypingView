import { useState, useEffect, useRef, useMemo, useCallback, RefObject } from 'react';

export function useIsVisible<T extends HTMLElement = HTMLDivElement>(
  options?: IntersectionObserverInit,
): [RefObject<T | null>, boolean] {
  const ref = useRef<T | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.unobserve(el);
        }
      },
      { threshold: 0.1, rootMargin: '100px', ...options },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [options]);

  return [ref, isVisible];
}

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia(query);
    setMatches(mq.matches);
    const handler = (e: MediaQueryListEvent) => setMatches(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [query]);

  return matches;
}

export function useDebouncedValue<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}

export function useThrottledValue<T>(value: T, limit: number): T {
  const [throttled, setThrottled] = useState(value);
  const lastRef = useRef(0);
  const pendingRef = useRef(false);
  const latestValueRef = useRef(value);
  latestValueRef.current = value;

  useEffect(() => {
    const now = Date.now();
    const elapsed = now - lastRef.current;

    if (elapsed >= limit) {
      lastRef.current = now;
      setThrottled(value);
    } else if (!pendingRef.current) {
      pendingRef.current = true;
      const timer = setTimeout(() => {
        lastRef.current = Date.now();
        setThrottled(latestValueRef.current);
        pendingRef.current = false;
      }, limit - elapsed);
      return () => clearTimeout(timer);
    }
  }, [value, limit]);

  return throttled;
}

export interface VirtualListProps {
  itemCount: number;
  itemHeight: number;
  overscan?: number;
}

export function useVirtualList({ itemCount, itemHeight, overscan = 3 }: VirtualListProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [containerHeight, setContainerHeight] = useState(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerHeight(entry.contentRect.height);
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, []);

  const totalHeight = itemCount * itemHeight;
  const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
  const endIndex = Math.min(itemCount - 1, Math.ceil((scrollTop + containerHeight) / itemHeight) + overscan);
  const visibleItems = useMemo(() => {
    const items: { index: number; offset: number }[] = [];
    for (let i = startIndex; i <= endIndex; i++) {
      items.push({ index: i, offset: i * itemHeight });
    }
    return items;
  }, [startIndex, endIndex, itemHeight]);

  return {
    containerRef,
    scrollTop,
    containerHeight,
    totalHeight,
    visibleItems,
    handleScroll,
    startIndex,
    endIndex,
  };
}

export const imgProps = {
  eager: { loading: 'eager' as const, fetchpriority: 'high' as const },
  lazy: { loading: 'lazy' as const, fetchpriority: 'low' as const },
};

export function useRafThrottle<T extends (...args: any[]) => void>(fn: T): T {
  const rafRef = useRef<number | null>(null);
  const lastArgsRef = useRef<any[]>([]);

  return useCallback(
    (...args: any[]) => {
      lastArgsRef.current = args;
      if (rafRef.current === null) {
        rafRef.current = requestAnimationFrame(() => {
          rafRef.current = null;
          fn(...lastArgsRef.current);
        });
      }
    },
    [fn],
  ) as unknown as T;
}
