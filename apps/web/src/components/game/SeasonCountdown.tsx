'use client';

import { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { Clock, Hourglass } from 'lucide-react';

interface SeasonCountdownProps {
  endDate: string;
  className?: string;
}

function getTimeRemaining(endDate: string) {
  const total = new Date(endDate).getTime() - Date.now();
  if (total <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };

  return {
    days: Math.floor(total / (1000 * 60 * 60 * 24)),
    hours: Math.floor((total / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((total / (1000 * 60)) % 60),
    seconds: Math.floor((total / 1000) % 60),
    expired: false,
  };
}

export function SeasonCountdown({ endDate, className }: SeasonCountdownProps) {
  const [time, setTime] = useState(() => getTimeRemaining(endDate));

  useEffect(() => {
    const interval = setInterval(() => {
      setTime(getTimeRemaining(endDate));
    }, 1000);
    return () => clearInterval(interval);
  }, [endDate]);

  if (time.expired) {
    return (
      <div className={cn('flex items-center gap-2 text-red-400', className)}>
        <Hourglass className="h-4 w-4" />
        <span className="pixel-text text-xs">SEASON ENDED</span>
      </div>
    );
  }

  const blocks = [
    { label: 'D', value: time.days },
    { label: 'H', value: time.hours },
    { label: 'M', value: time.minutes },
    { label: 'S', value: time.seconds },
  ];

  return (
    <div className={cn('flex items-center gap-1.5', className)}>
      <Clock className="h-4 w-4 text-[#00d4ff] mr-1" />
      {blocks.map((block, i) => (
        <div key={block.label} className="flex items-center gap-0.5">
          <div className="flex flex-col items-center">
            <div className="w-8 h-8 rounded bg-white/5 border border-white/10 flex items-center justify-center">
              <span className="pixel-text text-xs text-white font-bold">
                {String(block.value).padStart(2, '0')}
              </span>
            </div>
            <span className="text-[8px] text-muted-foreground mt-0.5">{block.label}</span>
          </div>
          {i < blocks.length - 1 && (
            <span className="text-muted-foreground font-bold mb-3">:</span>
          )}
        </div>
      ))}
    </div>
  );
}
