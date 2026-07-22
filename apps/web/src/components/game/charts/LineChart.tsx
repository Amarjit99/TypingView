'use client';

import { useMemo, useState, useRef, useEffect } from 'react';
import { cn } from '@/lib/utils';

interface DataPoint {
  label: string;
  value: number;
}

interface LineChartProps {
  data: DataPoint[];
  width?: number;
  height?: number;
  color?: string;
  showGrid?: boolean;
  showLabels?: boolean;
  animated?: boolean;
  className?: string;
  strokeWidth?: number;
}

export function LineChart({
  data,
  width = 600,
  height = 300,
  color = '#6366f1',
  showGrid = true,
  showLabels = true,
  animated = true,
  className,
  strokeWidth = 2.5,
}: LineChartProps) {
  const [tooltip, setTooltip] = useState<{ x: number; y: number; point: DataPoint } | null>(null);
  const [animProgress, setAnimProgress] = useState(animated ? 0 : 1);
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

  const padding = { top: 20, right: 20, bottom: showLabels ? 40 : 20, left: showLabels ? 50 : 20 };
  const chartW = containerWidth - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;

  const { pathD, points, xScale, yScale, minVal, maxVal } = useMemo(() => {
    if (!data.length) return { pathD: '', points: [], xScale: 0, yScale: 0, minVal: 0, maxVal: 0 };
    const values = data.map((d) => d.value);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = max - min || 1;
    const xS = chartW / (data.length - 1 || 1);
    const yS = chartH / range;

    const pts = data.map((d, i) => ({
      x: padding.left + i * xS,
      y: padding.top + chartH - (d.value - min) * yS,
      point: d,
    }));

    const path = pts
      .map((p, i) => {
        if (i === 0) return `M ${p.x} ${p.y}`;
        const prev = pts[i - 1];
        const cpx1 = prev.x + (p.x - prev.x) / 2;
        const cpy1 = prev.y;
        const cpx2 = prev.x + (p.x - prev.x) / 2;
        const cpy2 = p.y;
        return `C ${cpx1} ${cpy1}, ${cpx2} ${cpy2}, ${p.x} ${p.y}`;
      })
      .join(' ');

    return { pathD: path, points: pts, xScale: xS, yScale: yS, minVal: min, maxVal: max };
  }, [data, chartW, chartH, padding]);

  useEffect(() => {
    if (!animated) return;
    setAnimProgress(0);
    const start = performance.now();
    const dur = 800;
    const tick = (ts: number) => {
      const t = Math.min((ts - start) / dur, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setAnimProgress(eased);
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [data, animated]);

  const yTicks = useMemo(() => {
    const ticks = 5;
    const step = (maxVal - minVal) / ticks || 1;
    return Array.from({ length: ticks + 1 }, (_, i) => {
      const val = minVal + step * i;
      return { value: Math.round(val * 100) / 100, y: padding.top + chartH - (val - minVal) * yScale };
    });
  }, [minVal, maxVal, chartH, yScale, padding]);

  const lightColor = color + '30';

  return (
    <div ref={containerRef} className={cn('relative w-full', className)} style={{ height }}>
      <svg width={containerWidth} height={height} className="overflow-visible">
        <defs>
          <linearGradient id={`line-grad-${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.15" />
            <stop offset="100%" stopColor={color} stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {showGrid && yTicks.map((tick, i) => (
          <g key={i}>
            <line
              x1={padding.left}
              y1={tick.y}
              x2={containerWidth - padding.right}
              y2={tick.y}
              stroke="currentColor"
              strokeOpacity="0.08"
              strokeDasharray="4 4"
            />
            {showLabels && (
              <text
                x={padding.left - 8}
                y={tick.y + 4}
                textAnchor="end"
                className="fill-muted-foreground text-[11px]"
              >
                {tick.value}
              </text>
            )}
          </g>
        ))}

        {pathD && (
          <>
            <path
              d={pathD}
              fill="none"
              stroke={color}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={animated ? `${animProgress * 2000} 2000` : undefined}
            />
            <path
              d={`${pathD} L ${points[points.length - 1].x} ${padding.top + chartH} L ${points[0].x} ${padding.top + chartH} Z`}
              fill={`url(#line-grad-${color.replace('#', '')})`}
            />
          </>
        )}

        {points.map((p, i) => (
          <circle
            key={i}
            cx={p.x}
            cy={p.y}
            r={tooltip?.point.label === p.point.label ? 5 : 3}
            fill={color}
            stroke="white"
            strokeWidth={2}
            className="transition-all duration-200 cursor-pointer"
            style={{ opacity: animated ? 1 : 1 }}
            onMouseEnter={(e) => setTooltip({ x: e.clientX, y: e.clientY, point: p.point })}
            onMouseLeave={() => setTooltip(null)}
          />
        ))}

        {showLabels && data.length > 1 && data.filter((_, i) => {
          const step = Math.max(1, Math.floor(data.length / 10));
          return i % step === 0 || i === data.length - 1;
        }).map((d, i) => {
          const idx = data.indexOf(d);
          const x = padding.left + idx * xScale;
          return (
            <text
              key={i}
              x={x}
              y={height - 8}
              textAnchor="middle"
              className="fill-muted-foreground text-[10px]"
            >
              {d.label.length > 5 ? d.label.slice(0, 5) + '..' : d.label}
            </text>
          );
        })}
      </svg>

      {tooltip && (
        <div
          className="absolute z-50 px-3 py-1.5 rounded-lg bg-popover border shadow-lg text-xs pointer-events-none"
          style={{
            left: Math.min(tooltip.x - containerRef.current!.getBoundingClientRect().left, containerWidth - 140),
            top: tooltip.y - containerRef.current!.getBoundingClientRect().top - 40,
          }}
        >
          <p className="font-medium">{tooltip.point.label}</p>
          <p style={{ color }}>{tooltip.point.value.toLocaleString()}</p>
        </div>
      )}
    </div>
  );
}
