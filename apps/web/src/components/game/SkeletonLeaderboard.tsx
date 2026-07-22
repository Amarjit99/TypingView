'use client';

import { cn } from '@/lib/utils';

interface SkeletonLeaderboardProps {
  rows?: number;
  className?: string;
}

export function SkeletonLeaderboard({ rows = 5, className }: SkeletonLeaderboardProps) {
  return (
    <div className={cn('space-y-2', className)}>
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="flex items-center gap-3 rounded-lg bg-white/5 p-3 relative overflow-hidden"
        >
          <div className="absolute inset-0 animate-shimmer" />
          <div className="h-5 w-5 rounded bg-white/5 animate-pulse relative" />
          <div className="h-4 w-4 rounded-full bg-white/5 animate-pulse relative" />
          <div className="flex-1 space-y-1.5 relative">
            <div className="h-3.5 w-1/3 rounded bg-white/5 animate-pulse" />
            <div className="h-2.5 w-1/4 rounded bg-white/5 animate-pulse" />
          </div>
          <div className="h-4 w-12 rounded bg-white/5 animate-pulse relative" />
        </div>
      ))}
    </div>
  );
}
