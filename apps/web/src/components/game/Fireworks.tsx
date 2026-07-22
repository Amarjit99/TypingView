'use client';

import { useRef, useImperativeHandle, forwardRef, useCallback } from 'react';

interface Particle {
  x: number; y: number;
  vx: number; vy: number;
  life: number; maxLife: number;
  size: number; color: string;
  alpha: number;
}

interface FireworksConfig {
  count?: number;
  colors?: string[];
  duration?: number;
  intensity?: number;
}

interface FireworksHandle {
  launch: (config?: FireworksConfig) => void;
}

const DEFAULT_COLORS = ['#ffd700', '#00d4ff', '#7c3aed', '#ff3366', '#22ff66'];
const MAX_PARTICLES = 200;
const BURST_PATTERNS = ['circle', 'star', 'heart', 'spiral'] as const;

function createBurst(x: number, y: number, color: string, pattern: typeof BURST_PATTERNS[number]): Particle[] {
  const particles: Particle[] = [];
  const count = 24 + Math.floor(Math.random() * 16);
  const speed = 2 + Math.random() * 3;

  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
    let radius = speed;
    if (pattern === 'star') {
      const spike = i % 2 === 0 ? 1.8 : 0.6;
      radius *= spike;
    } else if (pattern === 'heart') {
      const hAngle = angle - Math.PI / 2;
      const r = 1 + Math.sin(hAngle) * Math.sqrt(Math.abs(Math.cos(hAngle))) / (Math.sin(hAngle) + 1.5) - Math.sin(hAngle) - 1;
      radius *= Math.max(0.3, r * 0.8);
    } else if (pattern === 'spiral') {
      radius *= 0.5 + (i / count) * 1.5;
    }

    particles.push({
      x, y,
      vx: Math.cos(angle) * radius,
      vy: Math.sin(angle) * radius - 1,
      life: 1,
      maxLife: 40 + Math.floor(Math.random() * 30),
      size: 2 + Math.random() * 3,
      color,
      alpha: 1,
    });
  }
  return particles;
}

const FireworksComponent = forwardRef<FireworksHandle, object>(function Fireworks(_props, ref) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const animIdRef = useRef<number>(0);

  useImperativeHandle(ref, () => ({
    launch: (config?: FireworksConfig) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;

      const colors = config?.colors || DEFAULT_COLORS;
      const intensity = config?.intensity || 1;
      const launchCount = Math.floor((config?.count || 3) * intensity);

      for (let i = 0; i < launchCount; i++) {
        setTimeout(() => {
          const x = 100 + Math.random() * (canvas!.width - 200);
          const y = 80 + Math.random() * (canvas!.height * 0.4);
          const color = colors[Math.floor(Math.random() * colors.length)];
          const pattern = BURST_PATTERNS[Math.floor(Math.random() * BURST_PATTERNS.length)];

          const rocketParticles = createRocketTrail(x, canvas!.height + 20, x, y, color);
          particlesRef.current.push(...rocketParticles);

          setTimeout(() => {
            const burst = createBurst(x, y, color, pattern);
            particlesRef.current.push(...burst);
          }, 300);
        }, i * 400);
      }

      if (!animIdRef.current) startLoop(ctx, canvas);
    },
  }));

  const startLoop = useCallback((ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
    const loop = () => {
      const pr = particlesRef.current;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = pr.length - 1; i >= 0; i--) {
        const p = pr[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.04;
        p.vx *= 0.98;
        p.life--;
        p.alpha = Math.max(0, p.life / p.maxLife);

        if (p.life <= 0 || p.alpha <= 0) {
          pr.splice(i, 1);
          continue;
        }

        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * p.alpha, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;

      if (pr.length > MAX_PARTICLES) {
        pr.splice(0, pr.length - MAX_PARTICLES);
      }

      if (pr.length > 0) {
        animIdRef.current = requestAnimationFrame(loop);
      } else {
        animIdRef.current = 0;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };
    animIdRef.current = requestAnimationFrame(loop);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-[100]"
      style={{ width: '100vw', height: '100vh' }}
    />
  );
});

function createRocketTrail(
  startX: number, startY: number,
  endX: number, endY: number,
  color: string,
): Particle[] {
  const particles: Particle[] = [];
  const steps = 20;
  for (let i = 0; i < steps; i++) {
    const t = i / steps;
    particles.push({
      x: startX + (endX - startX) * t + (Math.random() - 0.5) * 4,
      y: startY + (endY - startY) * t + (Math.random() - 0.5) * 4,
      vx: (Math.random() - 0.5) * 0.5,
      vy: -1 - Math.random() * 0.5,
      life: 10 + i * 2,
      maxLife: 50,
      size: 1.5 + Math.random() * 1.5,
      color,
      alpha: 1,
    });
  }
  return particles;
}

FireworksComponent.displayName = 'Fireworks';

export { FireworksComponent as Fireworks };
export type { FireworksHandle, FireworksConfig };
