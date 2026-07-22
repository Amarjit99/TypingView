'use client';

import { useEffect } from 'react';

const CRITICAL_ROUTES = ['/arena', '/adventure', '/practice'];
const STORAGE_KEY = 'prefetch-visited';

function getVisited(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

function markVisited(path: string) {
  try {
    const visited = getVisited();
    visited.add(path);
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...visited]));
  } catch {
    // localStorage unavailable
  }
}

export function PrefetchManager() {
  useEffect(() => {
    markVisited(window.location.pathname);

    if (typeof requestIdleCallback !== 'undefined') {
      requestIdleCallback(
        () => {
          const visited = getVisited();
          for (const route of CRITICAL_ROUTES) {
            if (!visited.has(route)) {
              const link = document.createElement('link');
              link.rel = 'prefetch';
              link.href = route;
              link.as = 'document';
              document.head.appendChild(link);
            }
          }
        },
        { timeout: 2000 },
      );
    } else {
      setTimeout(() => {
        const visited = getVisited();
        for (const route of CRITICAL_ROUTES) {
          if (!visited.has(route)) {
            const link = document.createElement('link');
            link.rel = 'prefetch';
            link.href = route;
            link.as = 'document';
            document.head.appendChild(link);
          }
        }
      }, 2000);
    }
  }, []);

  return null;
}
