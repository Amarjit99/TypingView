'use client';

import { cn } from '@/lib/utils';
import { AnimatedCounter } from '../AnimatedCounter';
import type { LucideIcon } from 'lucide-react';

type Trend = 'up' | 'down' | 'same';

interface SparklinePoint {
  value: number;
}

interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  trend?: Trend;
  trendPercentage?: number;
  decimals?: number;
  className?: string;
  iconClassName?: string;
  sparkline?: SparklinePoint[];
  sparklineColor?: string;
}

const trendColors: Record<Trend, string> = {
  up: 'text-emerald-500',
  down: 'text-red-500',
  same: 'text-muted-foreground',
};

const trendIcons: Record<Trend, string> = {
  up: '↑',
  down: '↓',
  same: '→',
};

export function StatCard({
  icon: Icon,
  label,
  value,
  prefix = '',
  suffix = '',
  trend,
  trendPercentage,
  decimals = 0,
  className,
  iconClassName,
  sparkline,
  sparklineColor = '#6366f1',
}: StatCardProps) {
  const sparkH = 32;
  const sparkW = 80;

  const sparkPath = sparkline
    ? (() => {
        const vals = sparkline.map((p) => p.value);
        const min = Math.min(...vals);
        const max = Math.max(...vals);
        const range = max - min || 1;
        const stepX = sparkW / (vals.length - 1 || 1);
        return vals
          .map((v, i) => {
            const x = i * stepX;
            const y = sparkH - ((v - min) / range) * (sparkH - 4) - 2;
            return i === 0 ? `M ${x} ${y}` : `L ${x} ${y}`;
          })
          .join(' ');
      })()
    : null;

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-xl border bg-card p-4 lg:p-5 transition-all duration-300 hover:shadow-md hover:border-primary/20 group',
        className,
      )}
    >
      <div className="absolute inset-0 opacity-[0.03] bg-gradient-to-br from-primary via-transparent to-transparent pointer-events-none" />

      <div className="flex items-start justify-between">
        <div className="space-y-2 flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <div className={cn('rounded-lg p-2 bg-primary/10', iconClassName)}>
              <Icon className="h-4 w-4 text-primary" />
            </div>
            <span className="text-xs font-medium text-muted-foreground truncate">{label}</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold tabular-nums">
              <AnimatedCounter target={value} prefix={prefix} suffix={suffix} decimals={decimals} />
            </span>
            {trend && (
              <span className={cn('text-xs font-medium flex items-center gap-0.5', trendColors[trend])}>
                {trendIcons[trend]}
                {trendPercentage != null && `${Math.abs(trendPercentage)}%`}
              </span>
            )}
          </div>
        </div>

        {sparkPath && (
          <div className="flex-shrink-0 ml-2 self-start mt-1">
            <svg width={sparkW} height={sparkH} className="opacity-60">
              <path
                d={sparkPath}
                fill="none"
                stroke={sparklineColor}
                strokeWidth={1.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        )}
      </div>
    </div>
  );
}
