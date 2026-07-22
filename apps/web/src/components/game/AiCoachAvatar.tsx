'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

type Expression = 'neutral' | 'happy' | 'encouraging' | 'proud' | 'thinking' | 'celebrating';

const expressionConfig: Record<Expression, {
  eyes: string;
  mouth: string;
  color: string;
  glow: string;
}> = {
  neutral: {
    eyes: 'M18 22c0-2-4-3-8-3s-8 1-8 3',
    mouth: 'M14 34c3 0 6-3 6-3',
    color: '#6366f1',
    glow: 'rgba(99,102,241,0.3)',
  },
  happy: {
    eyes: 'M14 21c2-2 8-2 10 0',
    mouth: 'M12 36c4 3 10 3 14 0',
    color: '#22c55e',
    glow: 'rgba(34,197,94,0.3)',
  },
  encouraging: {
    eyes: 'M14 21c0-2 4-3 8-3s8 1 8 3',
    mouth: 'M12 34c4 2 10 2 14 0',
    color: '#6366f1',
    glow: 'rgba(99,102,241,0.4)',
  },
  proud: {
    eyes: 'M16 19c0-1 4-2 6-2s6 1 6 2',
    mouth: 'M10 32c6 4 12 4 18 0',
    color: '#f59e0b',
    glow: 'rgba(245,158,11,0.3)',
  },
  thinking: {
    eyes: 'M18 20c0 2-2 2-4 0M24 20c0 2 2 2 4 0',
    mouth: 'M14 34c0 2 10 2 10 0',
    color: '#8b5cf6',
    glow: 'rgba(139,92,246,0.3)',
  },
  celebrating: {
    eyes: 'M14 20c2-1 8-1 10 0',
    mouth: 'M10 32c6 5 12 5 18 0',
    color: '#ec4899',
    glow: 'rgba(236,72,153,0.3)',
  },
};

export function AiCoachAvatar({
  expression = 'neutral',
  size = 'md',
  pulse = false,
  className,
}: {
  expression?: Expression;
  size?: 'sm' | 'md' | 'lg';
  pulse?: boolean;
  className?: string;
}) {
  const config = expressionConfig[expression];
  const dims = size === 'sm' ? 40 : size === 'lg' ? 80 : 56;
  const strokeW = size === 'sm' ? 1.5 : size === 'lg' ? 3 : 2;

  return (
    <motion.div
      className={cn('relative inline-flex items-center justify-center', className)}
      animate={pulse ? { scale: [1, 1.05, 1] } : undefined}
      transition={pulse ? { duration: 2, repeat: Infinity, ease: 'easeInOut' } : undefined}
    >
      <svg
        width={dims}
        height={dims}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle cx="20" cy="22" r="14" fill="rgba(0,0,0,0.05)" />
        <circle
          cx="20"
          cy="20"
          r="15"
          fill={`${config.color}15`}
          stroke={config.color}
          strokeWidth={strokeW}
        />
        <ellipse cx="20" cy="18" rx="8" ry="5" fill="white" opacity="0.9" />
        <path d={config.eyes} stroke="#1e293b" strokeWidth={1.5} strokeLinecap="round" fill="none" />
        <path d={config.mouth} stroke="#1e293b" strokeWidth={1.2} strokeLinecap="round" fill="none" />
        <circle cx="13" cy="14" r="1.5" fill="#1e293b" />
        <circle cx="25" cy="14" r="1.5" fill="#1e293b" />
      </svg>
      <div
        className="absolute inset-0 rounded-full"
        style={{
          background: `radial-gradient(circle at 50% 50%, ${config.glow} 0%, transparent 70%)`,
        }}
      />
    </motion.div>
  );
}
