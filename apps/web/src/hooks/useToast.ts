'use client';

import { useContext } from 'react';
import { ToastContext } from '@/components/game/Toast';

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      addToast: () => {},
    };
  }
  return ctx;
}
