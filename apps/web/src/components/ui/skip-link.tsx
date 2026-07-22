'use client';

import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

export function SkipLink() {
  const linkRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Tab' && linkRef.current) {
        linkRef.current.focus();
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const target = document.getElementById('main-content');
    if (target) {
      target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: false });
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const link = (
    <a
      ref={linkRef}
      href="#main-content"
      onClick={handleClick}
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
      onFocus={(e) => {
        e.currentTarget.style.cssText =
          'position:fixed;top:0;left:0;z-index:9999;padding:12px 24px;background:#1a1a2e;color:#fff;font-size:16px;text-decoration:none;outline:2px solid #4fc3f7;';
      }}
      onBlur={(e) => {
        e.currentTarget.style.cssText =
          'position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0;';
      }}
    >
      Skip to main content
    </a>
  );

  if (typeof document === 'undefined') return link;
  return createPortal(link, document.body);
}
