import { ComponentType, createElement, forwardRef, memo, useCallback, useMemo, useRef } from 'react';

function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  return keysA.every((key) => deepEqual((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]));
}

export function deepMemo<P extends Record<string, unknown>>(Component: ComponentType<P>): ComponentType<P> {
  return memo(Component, (prev, next) => {
    const prevKeys = Object.keys(prev);
    const nextKeys = Object.keys(next);
    if (prevKeys.length !== nextKeys.length) return false;
    return prevKeys.every((key) => deepEqual(prev[key as keyof P], next[key as keyof P]));
  });
}

export function useDeepCallback<T extends (...args: unknown[]) => unknown>(fn: T, deps: unknown[]): T {
  const depsRef = useRef(deps);
  const fnRef = useRef(fn);

  if (!deepEqual(deps, depsRef.current)) {
    depsRef.current = deps;
    fnRef.current = fn;
  }

  return useCallback(fnRef.current, [fnRef.current]) as unknown as T;
}

export function useDeepMemo<T>(factory: () => T, deps: unknown[]): T {
  const depsRef = useRef(deps);
  const valueRef = useRef<T | undefined>(undefined);

  if (!deepEqual(deps, depsRef.current)) {
    depsRef.current = deps;
    valueRef.current = factory();
  }

  return valueRef.current as T;
}

export function deepCompareDeps(_deps: unknown[]): (prevDeps: unknown[], nextDeps: unknown[]) => boolean {
  return (prevDeps: unknown[], nextDeps: unknown[]) => {
    if (prevDeps.length !== nextDeps.length) return false;
    return prevDeps.every((dep, i) => deepEqual(dep, nextDeps[i]));
  };
}
