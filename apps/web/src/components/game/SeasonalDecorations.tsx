'use client';

import { useEffect, useRef, useMemo } from 'react';
import { getSeasonalTheme } from '@/lib/seasonal-theme';

interface Decoration {
  x: number;
  y: number;
  size: number;
  speed: number;
  rotation: number;
  rotationSpeed: number;
  opacity: number;
  sway: number;
  swaySpeed: number;
}

export function SeasonalDecorations() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const theme = useMemo(() => getSeasonalTheme(), []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animFrame: number;
    let width = window.innerWidth;
    let height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;

    const season = theme.name;
    const isDefault = season === 'default';
    let decorations: Decoration[] = [];

    if (!isDefault) {
      const count = season === 'halloween' || season === 'holiday' ? 25 : 20;
      decorations = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height * -1,
        size: 4 + Math.random() * 10,
        speed: 0.3 + Math.random() * 0.6,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.02,
        opacity: 0.3 + Math.random() * 0.5,
        sway: Math.random() * 50,
        swaySpeed: 0.005 + Math.random() * 0.01,
      }));
    }

    const handleResize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
    };
    window.addEventListener('resize', handleResize);

    const drawSeasonal = () => {
      ctx.clearRect(0, 0, width, height);

      if (isDefault) {
        animFrame = requestAnimationFrame(drawSeasonal);
        return;
      }

      for (const d of decorations) {
        d.y += d.speed;
        d.rotation += d.rotationSpeed;
        d.x += Math.sin(d.y * d.swaySpeed) * 0.5;

        if (d.y > height + 20) {
          d.y = -20;
          d.x = Math.random() * width;
        }

        ctx.save();
        ctx.translate(d.x, d.y);
        ctx.rotate(d.rotation);
        ctx.globalAlpha = d.opacity;

        if (season === 'winter') {
          ctx.beginPath();
          ctx.arc(0, 0, d.size / 2, 0, Math.PI * 2);
          ctx.fillStyle = '#a5f3fc';
          ctx.fill();
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 0.5;
          ctx.stroke();
        } else if (season === 'halloween') {
          ctx.font = `${d.size * 1.5}px serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const symbols = ['🦇', '👻', '🕸️', '🧙', '🕷️'];
          ctx.fillText(symbols[Math.floor(Math.random() * symbols.length)], 0, 0);
        } else if (season === 'holiday') {
          ctx.font = `${d.size * 1.5}px serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const symbols = ['🎄', '🎅', '🦌', '🎁', '🔔'];
          ctx.fillText(symbols[Math.floor(Math.random() * symbols.length)], 0, 0);
        } else if (season === 'spring') {
          ctx.font = `${d.size * 1.5}px serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const symbols = ['🌸', '🌷', '🦋', '🌺', '🌿'];
          ctx.fillText(symbols[Math.floor(Math.random() * symbols.length)], 0, 0);
        } else if (season === 'summer') {
          ctx.font = `${d.size * 1.5}px serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const symbols = ['☀️', '🌊', '🍉', '🌴', '🏖️'];
          ctx.fillText(symbols[Math.floor(Math.random() * symbols.length)], 0, 0);
        } else if (season === 'fall') {
          ctx.beginPath();
          ctx.ellipse(0, 0, d.size / 2, d.size / 3, 0, 0, Math.PI * 2);
          const fallColors = ['#d97706', '#dc2626', '#f59e0b', '#92400e', '#ea580c'];
          ctx.fillStyle = fallColors[Math.floor(Math.random() * fallColors.length)];
          ctx.fill();
        }

        ctx.restore();
      }

      animFrame = requestAnimationFrame(drawSeasonal);
    };

    animFrame = requestAnimationFrame(drawSeasonal);

    return () => {
      cancelAnimationFrame(animFrame);
      window.removeEventListener('resize', handleResize);
    };
  }, [theme]);

  if (theme.name === 'default') return null;

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-0"
      aria-hidden="true"
    />
  );
}
