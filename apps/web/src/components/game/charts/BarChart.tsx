'use client';

import { useMemo, useRef, useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

interface DataPoint {
  label: string;
  value: number;
}

interface BarChartProps {
  data: DataPoint[];
  width?: number;
  height?: number;
  color?: string;
  horizontal?: boolean;
  className?: string;
  showValues?: boolean;
  maxBars?: number;
}

export function BarChart({
  data,
  width = 600,
  height = 300,
  color = '#6366f1',
  horizontal = false,
  className,
  showValues = true,
  maxBars = 50,
}: BarChartProps) {
  const [animProgress, setAnimProgress] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(width);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) setContainerWidth(entry.contentRect.width);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setAnimProgress(0);
    const start = performance.now();
    const dur = 600;
    const tick = (ts: number) => {
      const t = Math.min((ts - start) / dur, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setAnimProgress(eased);
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [data]);

  const displayData = useMemo(() => data.slice(0, maxBars), [data, maxBars]);
  const padding = { top: 20, right: 20, bottom: horizontal ? 20 : 50, left: horizontal ? 80 : 50 };
  const chartW = containerWidth - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;
  const maxVal = Math.max(...displayData.map((d) => d.value), 1);

  const gradientId = `bar-grad-${color.replace('#', '')}`;

  return (
    <div ref={containerRef} className={cn('relative w-full', className)} style={{ height }}>
      <svg width={containerWidth} height={height} className="overflow-visible">
        <defs>
          <linearGradient id={gradientId} x1={horizontal ? '1' : '0'} y1={horizontal ? '0' : '1'} x2={horizontal ? '0' : '0'} y2={horizontal ? '0' : '1'}>
            <stop offset="0%" stopColor={color} stopOpacity="0.6" />
            <stop offset="100%" stopColor={color} stopOpacity="1" />
          </linearGradient>
        </defs>

        {displayData.map((d, i) => {
          const gap = chartW / displayData.length;
          const barW = Math.max(4, gap * 0.7);
          const barH = horizontal ? (d.value / maxVal) * chartH : (d.value / maxVal) * chartH;
          const x = horizontal ? padding.left : padding.left + i * gap + (gap - barW) / 2;
          const y = horizontal ? padding.top + chartH - barH * animProgress : padding.top + chartH - barH * animProgress;

          const valX = horizontal ? x + barH * animProgress + 4 : x + barW / 2;
          const valY = horizontal ? y + barW / 2 + 4 : y - 6;

          return (
            <g key={i}>
              {horizontal ? (
                <rect
                  x={x}
                  y={y}
                  width={barH * animProgress}
                  height={barW}
                  rx={3}
                  fill={`url(#${gradientId})`}
                  className="transition-opacity"
                />
              ) : (
                <rect
                  x={x}
                  y={y}
                  width={barW}
                  height={barH * animProgress}
                  rx={3}
                  fill={`url(#${gradientId})`}
                  className="transition-opacity"
                />
              )}
              <text
                x={horizontal ? padding.left - 6 : x + barW / 2}
                y={horizontal ? y + barW / 2 + 4 : height - 8}
                textAnchor={horizontal ? 'end' : 'middle'}
                className="fill-muted-foreground text-[10px]"
              >
                {d.label.length > 6 ? d.label.slice(0, 6) + '..' : d.label}
              </text>
              {showValues && (
                <text
                  x={valX}
                  y={valY}
                  textAnchor={horizontal ? 'start' : 'middle'}
                  className="fill-muted-foreground text-[10px] font-medium"
                >
                  {d.value.toLocaleString()}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
