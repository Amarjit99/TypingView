'use client';

import { useMemo, useState, useRef, useEffect } from 'react';
import { cn } from '@/lib/utils';

interface PieSlice {
  label: string;
  value: number;
  color: string;
}

interface PieChartProps {
  data: PieSlice[];
  size?: number;
  donut?: boolean;
  className?: string;
  centerLabel?: string;
}

export function PieChart({
  data,
  size = 250,
  donut = true,
  className,
  centerLabel,
}: PieChartProps) {
  const [animProgress, setAnimProgress] = useState(0);
  const [hoveredSlice, setHoveredSlice] = useState<number | null>(null);

  useEffect(() => {
    setAnimProgress(0);
    const start = performance.now();
    const dur = 700;
    const tick = (ts: number) => {
      const t = Math.min((ts - start) / dur, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setAnimProgress(eased);
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [data]);

  const total = useMemo(() => data.reduce((s, d) => s + d.value, 0), [data]);

  const arcs = useMemo(() => {
    let acc = -Math.PI / 2;
    return data.map((d, i) => {
      const angle = (d.value / total) * 2 * Math.PI * animProgress;
      const startAngle = acc;
      const endAngle = acc + angle;
      acc = endAngle;

      const r = size / 2 - 4;
      const cx = size / 2;
      const cy = size / 2;
      const innerR = donut ? r * 0.55 : 0;

      const largeArc = angle > Math.PI ? 1 : 0;

      const x1 = cx + r * Math.cos(startAngle);
      const y1 = cy + r * Math.sin(startAngle);
      const x2 = cx + r * Math.cos(endAngle);
      const y2 = cy + r * Math.sin(endAngle);

      const ix1 = cx + innerR * Math.cos(endAngle);
      const iy1 = cy + innerR * Math.sin(endAngle);
      const ix2 = cx + innerR * Math.cos(startAngle);
      const iy2 = cy + innerR * Math.sin(startAngle);

      const path = donut
        ? `M ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} L ${ix1} ${iy1} A ${innerR} ${innerR} 0 ${largeArc} 0 ${ix2} ${iy2} Z`
        : `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;

      const midAngle = startAngle + angle / 2;
      const labelR = r * (donut ? 0.75 : 0.6);
      const lx = cx + labelR * Math.cos(midAngle);
      const ly = cy + labelR * Math.sin(midAngle);

      return { path, label: d.label, value: d.value, color: d.color, lx, ly, midAngle, startAngle, endAngle };
    });
  }, [data, size, donut, total, animProgress]);

  return (
    <div className={cn('flex flex-col items-center gap-3', className)}>
      <svg width={size} height={size} className="overflow-visible">
        {arcs.map((arc, i) => (
          <g key={i}>
            <path
              d={arc.path}
              fill={arc.color}
              opacity={hoveredSlice === null || hoveredSlice === i ? 1 : 0.3}
              stroke="white"
              strokeWidth={1.5}
              className="transition-all duration-200 cursor-pointer"
              onMouseEnter={() => setHoveredSlice(i)}
              onMouseLeave={() => setHoveredSlice(null)}
            />
            {animProgress >= 0.8 && arc.value / total > 0.05 && (
              <text
                x={arc.lx}
                y={arc.ly}
                textAnchor="middle"
                dominantBaseline="central"
                className="fill-white text-[10px] font-medium pointer-events-none"
              >
                {Math.round((arc.value / total) * 100)}%
              </text>
            )}
          </g>
        ))}
        {donut && (centerLabel !== undefined ? (
          <text
            x={size / 2}
            y={size / 2}
            textAnchor="middle"
            dominantBaseline="central"
            className="fill-foreground text-sm font-bold pointer-events-none"
          >
            {centerLabel}
          </text>
        ) : (
          <text
            x={size / 2}
            y={size / 2}
            textAnchor="middle"
            dominantBaseline="central"
            className="fill-foreground text-lg font-bold pointer-events-none"
          >
            {total.toLocaleString()}
          </text>
        ))}
      </svg>
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-1">
        {data.map((d, i) => (
          <div
            key={i}
            className={cn(
              'flex items-center gap-1.5 text-xs transition-opacity cursor-pointer',
              hoveredSlice !== null && hoveredSlice !== i && 'opacity-40',
            )}
            onMouseEnter={() => setHoveredSlice(i)}
            onMouseLeave={() => setHoveredSlice(null)}
          >
            <span className="h-2.5 w-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: d.color }} />
            <span className="text-muted-foreground">{d.label}</span>
            <span className="font-medium tabular-nums">{d.value.toLocaleString()}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
