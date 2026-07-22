'use client';

import { useEffect, useRef, useState, ComponentType, useCallback } from 'react';
import { Skeleton } from './skeleton';

interface LazyLoadProps {
  component: () => Promise<{ default: ComponentType<unknown> }>;
  fallback?: React.ReactNode;
  threshold?: number;
  rootMargin?: string;
}

export function LazyLoad({ component, fallback, threshold = 0.1, rootMargin = '200px' }: LazyLoadProps) {
  const [Component, setComponent] = useState<ComponentType<unknown> | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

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
      { threshold: 0.1, rootMargin },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [rootMargin]);

  useEffect(() => {
    if (!isVisible) return;
    let cancelled = false;
    component()
      .then((mod) => {
        if (!cancelled) {
          setIsVisible(true);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isVisible, component]);

  if (!isVisible) {
    return (
      <div ref={ref} style={{ minHeight: '100px' }}>
        {fallback || <div style={{ padding: '2rem', textAlign: 'center', color: '#666' }}>Loading...</div>}
      </div>
    );
  }

  return <div ref={ref}>{fallback}</div>;
}
