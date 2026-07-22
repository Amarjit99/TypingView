import { useState, useEffect, useCallback, useRef } from 'react';

export function debounce<T extends (...args: unknown[]) => void>(fn: T, delay: number): (...args: Parameters<T>) => void {
  let timer: ReturnType<typeof setTimeout> | null = null;
  return (...args: Parameters<T>) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

export function throttle<T extends (...args: unknown[]) => void>(fn: T, limit: number): (...args: Parameters<T>) => void {
  let inThrottle = false;
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      fn(...args);
      inThrottle = true;
      setTimeout(() => {
        inThrottle = false;
      }, limit);
    }
  };
}

export interface LazyLoadState<T> {
  data: T | null;
  loading: boolean;
  error: Error | null;
}

export function lazyLoad<T>(importFunc: () => Promise<{ default: T }>): {
  load: () => Promise<T | undefined>;
  getState: () => LazyLoadState<T>;
} {
  let state: LazyLoadState<T> = { data: null, loading: false, error: null };
  let promise: Promise<T | undefined> | null = null;

  return {
    load: async () => {
      if (state.data) return state.data;
      if (promise) return promise;
      state.loading = true;
      promise = importFunc()
        .then((mod) => {
          state.data = mod.default;
          state.loading = false;
          return mod.default;
        })
        .catch((err: Error) => {
          state.error = err;
          state.loading = false;
          throw err;
        });
      return promise;
    },
    getState: () => ({ ...state }),
  };
}

export function preloadPage(path: string): void {
  if (typeof document === 'undefined') return;
  const link = document.createElement('link');
  link.rel = 'preload';
  link.as = 'document';
  link.href = path;
  document.head.appendChild(link);
}

export interface ImageOptimizationOptions {
  width: number;
  height: number;
  quality?: number;
  format?: 'webp' | 'avif';
  placeholder?: 'blur' | 'empty';
}

export function getOptimizedImageUrl(src: string, options: ImageOptimizationOptions): string {
  const params = new URLSearchParams();
  params.set('w', String(options.width));
  params.set('h', String(options.height));
  if (options.quality) params.set('q', String(options.quality));
  if (options.format) params.set('fm', options.format);
  if (options.placeholder === 'blur') params.set('blur', '1');
  const separator = src.includes('?') ? '&' : '?';
  return `${src}${separator}${params.toString()}`;
}
