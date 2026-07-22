'use client';

import { useEffect, useRef, useState } from 'react';

interface LiveRegionProps {
  children: React.ReactNode;
  politeness?: 'polite' | 'assertive';
  clearAfter?: number;
}

export function LiveRegion({ children, politeness = 'polite', clearAfter = 3000 }: LiveRegionProps) {
  const [message, setMessage] = useState<string>('');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevChildrenRef = useRef<React.ReactNode>(null);

  useEffect(() => {
    const childStr = String(children ?? '');
    const prevStr = String(prevChildrenRef.current ?? '');
    prevChildrenRef.current = children;

    if (childStr && childStr !== prevStr) {
      if (timerRef.current) clearTimeout(timerRef.current);
      setMessage(childStr);
      timerRef.current = setTimeout(() => {
        setMessage('');
      }, clearAfter);
    }

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [children, clearAfter]);

  return (
    <div
      aria-live={politeness}
      aria-atomic="true"
      role="status"
      style={{
        position: 'absolute',
        width: '1px',
        height: '1px',
        padding: 0,
        margin: '-1px',
        overflow: 'hidden',
        clip: 'rect(0, 0, 0, 0)',
        whiteSpace: 'nowrap',
        border: 0,
      }}
    >
      {message}
    </div>
  );
}
