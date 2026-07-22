'use client';

import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { Zap } from 'lucide-react';

interface XpProgressBarProps {
  currentXp: number;
  xpPerTier?: number;
  className?: string;
  showLabel?: boolean;
}

export function XpProgressBar({
  currentXp,
  xpPerTier = 100,
  className,
  showLabel = true,
}: XpProgressBarProps) {
  const [animatedWidth, setAnimatedWidth] = useState(0);
  const xpInTier = currentXp % xpPerTier;
  const targetPercent = Math.min((xpInTier / xpPerTier) * 100, 100);

  useEffect(() => {
    const timeout = setTimeout(() => setAnimatedWidth(targetPercent), 50);
    return () => clearTimeout(timeout);
  }, [targetPercent]);

  return (
    <div className={cn('space-y-1', className)}>
      {showLabel && (
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-1.5">
            <Zap className="h-3 w-3 text-[#ffd700]" />
            <span className="text-muted-foreground">XP Progress</span>
          </div>
          <span className="font-mono text-[#00d4ff]">
            {xpInTier}/{xpPerTier} XP
          </span>
        </div>
      )}
      <div className="relative h-3 rounded-full bg-white/5 overflow-hidden border border-white/5">
        <div
          className="absolute inset-y-0 left-0 rounded-full transition-all duration-700 ease-out"
          style={{
            width: `${animatedWidth}%`,
            background: 'linear-gradient(90deg, #00d4ff, #7c3aed, #ff3366)',
            boxShadow: '0 0 12px rgba(0,212,255,0.4)',
          }}
        />
        <div
          className="absolute inset-y-0 left-0 rounded-full opacity-40"
          style={{
            width: `${animatedWidth}%`,
            background: 'linear-gradient(180deg, rgba(255,255,255,0.3) 0%, transparent 100%)',
          }}
        />
        {/* Tier threshold markers */}
        {[25, 50, 75].map((pos) => (
          <div
            key={pos}
            className="absolute top-0 bottom-0 w-px bg-white/10"
            style={{ left: `${pos}%` }}
          />
        ))}
      </div>
    </div>
  );
}
