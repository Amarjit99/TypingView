'use client';

import { ComponentType, createElement, ReactNode, useCallback, useEffect, useRef, useState } from 'react';

interface DynamicImportProps {
  loader: () => Promise<{ default: ComponentType<any> }>;
  loading?: ReactNode;
  timeout?: number;
  componentProps?: Record<string, unknown>;
  fallback?: ReactNode;
}

function SkeletonFallback() {
  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-2xl mx-auto animate-pulse">
      <div className="flex items-center justify-between w-full px-2">
        <div className="flex gap-1">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="w-8 h-8 rounded-full bg-white/5" />
          ))}
        </div>
        <div className="flex items-center gap-4">
          <div className="w-16 h-10 rounded-lg bg-white/5" />
          <div className="w-16 h-10 rounded-lg bg-white/5" />
          <div className="w-16 h-10 rounded-lg bg-white/5" />
        </div>
      </div>
      <div className="w-full h-[420px] rounded-xl bg-white/5" />
      <div className="w-full max-w-md h-14 rounded-xl bg-white/5" />
    </div>
  );
}

function ErrorFallback({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
      <div className="rounded-full bg-red-500/10 border border-red-500/20 p-4">
        <span className="text-red-400 text-2xl">!</span>
      </div>
      <p className="text-red-400 font-bold">Failed to load component</p>
      <p className="text-muted-foreground text-sm max-w-md text-center">{error.message}</p>
      <button
        onClick={onRetry}
        className="px-4 py-2 rounded-lg bg-white/5 border border-white/10 text-white hover:bg-white/10 transition-colors text-sm"
      >
        Try Again
      </button>
    </div>
  );
}

export function DynamicImport({ loader, loading, timeout = 10000, componentProps, fallback }: DynamicImportProps) {
  const [Component, setComponent] = useState<ComponentType<any> | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const retryCountRef = useRef(0);
  const mountedRef = useRef(true);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const loadComponent = useCallback(() => {
    setError(null);
    setTimedOut(false);

    timeoutRef.current = setTimeout(() => {
      if (mountedRef.current) {
        setTimedOut(true);
        setError(new Error('Component load timed out'));
      }
    }, timeout);

    loader()
      .then((mod) => {
        if (mountedRef.current) {
          clearTimeout(timeoutRef.current);
          setComponent(() => mod.default);
        }
      })
      .catch((err: Error) => {
        if (mountedRef.current) {
          clearTimeout(timeoutRef.current);
          setError(err);
        }
      });
  }, [loader, timeout]);

  useEffect(() => {
    mountedRef.current = true;
    loadComponent();
    return () => {
      mountedRef.current = false;
      clearTimeout(timeoutRef.current);
    };
  }, [loadComponent]);

  const handleRetry = useCallback(() => {
    retryCountRef.current += 1;
    loadComponent();
  }, [loadComponent]);

  if (error) {
    return fallback ? <>{fallback}</> : <ErrorFallback error={error} onRetry={handleRetry} />;
  }

  if (!Component || timedOut) {
    return <>{loading || <SkeletonFallback />}</>;
  }

  return createElement(Component, componentProps);
}
