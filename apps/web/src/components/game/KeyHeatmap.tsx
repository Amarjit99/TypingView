'use client';

import { useMemo } from 'react';
import { cn } from '@/lib/utils';

interface KeyData {
  char: string;
  accuracy: number;
  attempts: number;
}

interface KeyHeatmapProps {
  data: KeyData[];
  className?: string;
  compact?: boolean;
}

interface RowKey {
  label: string;
  span?: number;
}

const KEYBOARD_ROWS: RowKey[][] = [
  [{ label: '`' }, { label: '1' }, { label: '2' }, { label: '3' }, { label: '4' }, { label: '5' }, { label: '6' }, { label: '7' }, { label: '8' }, { label: '9' }, { label: '0' }, { label: '-' }, { label: '=' }],
  [{ label: 'q' }, { label: 'w' }, { label: 'e' }, { label: 'r' }, { label: 't' }, { label: 'y' }, { label: 'u' }, { label: 'i' }, { label: 'o' }, { label: 'p' }, { label: '[' }, { label: ']' }, { label: '\\' }],
  [{ label: 'a' }, { label: 's' }, { label: 'd' }, { label: 'f' }, { label: 'g' }, { label: 'h' }, { label: 'j' }, { label: 'k' }, { label: 'l' }, { label: ';' }, { label: "'" }],
  [{ label: 'z' }, { label: 'x' }, { label: 'c' }, { label: 'v' }, { label: 'b' }, { label: 'n' }, { label: 'm' }, { label: ',' }, { label: '.' }, { label: '/' }],
];

function getKeyClass(accuracy: number): string {
  if (accuracy >= 98) return 'bg-green-500/25 text-green-300 border-green-500/20';
  if (accuracy >= 95) return 'bg-green-500/15 text-green-400 border-green-500/10';
  if (accuracy >= 90) return 'bg-yellow-500/15 text-yellow-400 border-yellow-500/10';
  if (accuracy >= 80) return 'bg-orange-500/15 text-orange-400 border-orange-500/10';
  return 'bg-red-500/20 text-red-400 border-red-500/20';
}

function KeyCell({ label, data, compact }: { label: string; data?: KeyData; compact: boolean }) {
  const isAlpha = /^[a-z0-9;',.\-=/]$/i.test(label);
  const hasData = data && data.attempts > 0;

  if (!isAlpha || !hasData) {
    return (
      <div
        className={cn(
          'flex items-center justify-center rounded text-[9px] font-medium text-muted-foreground/30 bg-white/[0.02] border border-white/5',
          compact ? 'h-5 w-[20px]' : 'h-7 w-[26px]',
        )}
      >
        {label}
      </div>
    );
  }

  return (
    <div
      title={`${label.toUpperCase()}: ${data.accuracy.toFixed(1)}% (${data.attempts} attempts)`}
      className={cn(
        'flex items-center justify-center rounded text-xs font-mono font-semibold border transition-colors cursor-default',
        getKeyClass(data.accuracy),
        compact ? 'h-5 w-[20px]' : 'h-7 w-[26px]',
      )}
    >
      {label}
    </div>
  );
}

export function KeyHeatmap({ data, className, compact = false }: KeyHeatmapProps) {
  const dataMap = useMemo(() => {
    const m = new Map<string, KeyData>();
    for (const d of data) m.set(d.char.toLowerCase(), d);
    return m;
  }, [data]);

  return (
    <div className={cn('select-none', className)}>
      <div className="flex flex-col gap-[2px] items-center">
        {KEYBOARD_ROWS.map((row, ri) => (
          <div key={ri} className="flex items-center gap-[2px]">
            {row.map((key) => (
              <KeyCell
                key={key.label}
                label={key.label}
                data={dataMap.get(key.label.toLowerCase())}
                compact={compact}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="flex items-center justify-center gap-3 mt-2 text-[9px] text-muted-foreground">
        <span className="flex items-center gap-1"><span className="inline-block h-2 w-2 rounded-sm bg-green-500/30" /> Excellent</span>
        <span className="flex items-center gap-1"><span className="inline-block h-2 w-2 rounded-sm bg-yellow-500/30" /> Okay</span>
        <span className="flex items-center gap-1"><span className="inline-block h-2 w-2 rounded-sm bg-red-500/30" /> Needs Work</span>
      </div>
    </div>
  );
}
