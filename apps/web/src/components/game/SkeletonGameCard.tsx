'use client';

import { cn } from '@/lib/utils';

interface SkeletonGameCardProps {
  className?: string;
}

export function SkeletonGameCard({ className }: SkeletonGameCardProps) {
  return (
    <div
      className={cn(
        'rounded-xl border border-white/5 bg-[#0d0d2b] p-5 space-y-4 overflow-hidden relative',
        className,
      )}
    >
      <div className="absolute inset-0 animate-shimmer" />

      <div className="flex items-start justify-between relative">
        <div className="h-12 w-12 rounded-lg bg-white/5 animate-pulse" />
        <div className="flex items-center gap-1">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-3 w-3 rounded-full bg-white/5 animate-pulse" />
          ))}
          <div className="h-3 w-10 rounded bg-white/5 animate-pulse ml-1" />
        </div>
      </div>

      <div className="space-y-2 relative">
        <div className="h-5 w-2/3 rounded bg-white/5 animate-pulse" />
        <div className="h-3.5 w-full rounded bg-white/5 animate-pulse" />
        <div className="h-3.5 w-3/4 rounded bg-white/5 animate-pulse" />
      </div>

      <div className="flex items-center gap-3 relative">
        <div className="h-3 w-12 rounded bg-white/5 animate-pulse" />
        <div className="h-3 w-16 rounded bg-white/5 animate-pulse" />
        <div className="h-3 w-14 rounded bg-white/5 animate-pulse" />
      </div>

      <div className="flex gap-2 relative">
        <div className="h-9 flex-1 rounded-lg bg-white/5 animate-pulse" />
        <div className="h-9 w-9 rounded-lg bg-white/5 animate-pulse" />
      </div>
    </div>
  );
}
