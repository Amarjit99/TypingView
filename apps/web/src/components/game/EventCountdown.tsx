'use client';

import { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { Clock } from 'lucide-react';

export function EventCountdown({ endDate, startDate, className }: { endDate: string; startDate?: string; className?: string }) {
  const [remaining, setRemaining] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [status, setStatus] = useState<'active' | 'ending_soon' | 'upcoming' | 'ended'>('active');

  useEffect(() => {
    function update() {
      const now = Date.now();
      const end = new Date(endDate).getTime();
      const start = startDate ? new Date(startDate).getTime() : 0;
      const target = now < start ? start : end;
      const diff = target - now;

      if (diff <= 0) {
        setStatus('ended');
        setRemaining({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        return;
      }

      const days = Math.floor(diff / 86400000);
      const hours = Math.floor((diff % 86400000) / 3600000);
      const minutes = Math.floor((diff % 3600000) / 60000);
      const seconds = Math.floor((diff % 60000) / 1000);

      if (now < start) {
        setStatus('upcoming');
      } else if (diff < 3600000) {
        setStatus('ending_soon');
      } else {
        setStatus('active');
      }

      setRemaining({ days, hours, minutes, seconds });
    }

    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [endDate, startDate]);

  if (status === 'ended') {
    return <span className={cn('text-xs text-muted-foreground', className)}>Ended</span>;
  }

  return (
    <div className={cn(
      'flex items-center gap-1.5 text-xs font-mono',
      status === 'ending_soon' && 'text-red-400',
      status === 'active' && 'text-cyan-300',
      status === 'upcoming' && 'text-muted-foreground',
      className,
    )}>
      <Clock className="h-3 w-3" />
      {status === 'upcoming' ? (
        <span>
          {remaining.days > 0 && `${remaining.days}d `}
          {`${remaining.hours}h ${remaining.minutes}m`}
        </span>
      ) : (
        <span>
          {remaining.days > 0 && `${remaining.days}d `}
          {`${String(remaining.hours).padStart(2, '0')}:${String(remaining.minutes).padStart(2, '0')}:${String(remaining.seconds).padStart(2, '0')}`}
        </span>
      )}
    </div>
  );
}
