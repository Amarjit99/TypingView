'use client';

import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

export interface WheelSegment {
  label: string;
  color: string;
  icon?: string;
  value?: number;
}

interface SpinWheelProps {
  segments: WheelSegment[];
  onComplete: (segment: WheelSegment) => void;
  isSpinning: boolean;
  onSpin: () => void;
  disabled?: boolean;
  size?: number;
  className?: string;
}

const SEGMENT_ANGLE = 360;

function getRotation(segments: WheelSegment[]): number {
  const segmentAngle = SEGMENT_ANGLE / segments.length;
  const randomIndex = Math.floor(Math.random() * segments.length);
  const baseRotation = 360 * (5 + Math.floor(Math.random() * 3));
  const offset = randomIndex * segmentAngle + segmentAngle / 2;
  return baseRotation + offset;
}

export function SpinWheel({
  segments,
  onComplete,
  isSpinning,
  onSpin,
  disabled = false,
  size = 320,
  className,
}: SpinWheelProps) {
  const [rotation, setRotation] = useState(0);

  const handleSpin = useCallback(() => {
    if (isSpinning || disabled) return;
    onSpin();
    const newRotation = getRotation(segments);
    setRotation((prev) => prev + newRotation);
    const segmentAngle = 360 / segments.length;
    const normalizedAngle = (rotation + newRotation) % 360;
    const winningIndex = Math.floor(normalizedAngle / segmentAngle);
    setTimeout(() => onComplete(segments[winningIndex % segments.length]), 4000);
  }, [isSpinning, disabled, onSpin, rotation, segments, onComplete]);

  const segmentAngle = 360 / segments.length;
  const radius = size / 2 - 16;
  const center = size / 2;

  return (
    <div className={cn('flex flex-col items-center gap-6', className)}>
      <div className="relative" style={{ width: size, height: size }}>
        <div
          className="absolute -top-3 left-1/2 z-10 -translate-x-1/2"
          style={{ filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))' }}
        >
          <svg width="24" height="28" viewBox="0 0 24 28">
            <polygon points="12,28 0,0 24,0" fill="var(--color-foreground)" />
          </svg>
        </div>

        <motion.div
          className="absolute inset-0"
          animate={{ rotate: rotation }}
          transition={{ duration: 4, ease: [0.15, 0.85, 0.35, 1] }}
          style={{ originX: '50%', originY: '50%' }}
        >
          <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
            {segments.map((segment, index) => {
              const startAngle = index * segmentAngle - 90;
              const endAngle = (index + 1) * segmentAngle - 90;
              const startRad = (startAngle * Math.PI) / 180;
              const endRad = (endAngle * Math.PI) / 180;
              const x1 = center + radius * Math.cos(startRad);
              const y1 = center + radius * Math.sin(startRad);
              const x2 = center + radius * Math.cos(endRad);
              const y2 = center + radius * Math.sin(endRad);
              const largeArc = segmentAngle > 180 ? 1 : 0;
              const path = [
                `M ${center} ${center}`,
                `L ${x1} ${y1}`,
                `A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2}`,
                'Z',
              ].join(' ');
              const labelAngle = ((startAngle + endAngle) / 2 * Math.PI) / 180;
              const labelRadius = radius * 0.65;
              const lx = center + labelRadius * Math.cos(labelAngle);
              const ly = center + labelRadius * Math.sin(labelAngle);

              return (
                <g key={index}>
                  <path d={path} fill={segment.color} stroke="hsl(var(--background))" strokeWidth="2" />
                  <text
                    x={lx}
                    y={ly}
                    fill="white"
                    fontSize="11"
                    fontWeight="600"
                    textAnchor="middle"
                    dominantBaseline="middle"
                    transform={`rotate(${(startAngle + endAngle) / 2}, ${lx}, ${ly})`}
                    style={{ textShadow: '0 1px 2px rgba(0,0,0,0.3)' }}
                  >
                    {segment.label.length > 12 ? segment.label.slice(0, 11) + '…' : segment.label}
                  </text>
                </g>
              );
            })}
            <circle cx={center} cy={center} r="18" fill="hsl(var(--background))" stroke="hsl(var(--border))" strokeWidth="2" />
          </svg>
        </motion.div>
      </div>

      <button
        onClick={handleSpin}
        disabled={isSpinning || disabled}
        className={cn(
          'relative inline-flex h-12 items-center gap-2 rounded-full px-8 text-sm font-semibold text-white transition-all',
          'bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500',
          'hover:opacity-90 hover:shadow-lg hover:shadow-purple-500/25',
          'disabled:cursor-not-allowed disabled:opacity-50',
          isSpinning && 'animate-pulse',
        )}
      >
        {isSpinning ? (
          <>
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              className="h-4 w-4 rounded-full border-2 border-white border-t-transparent"
            />
            Spinning…
          </>
        ) : (
          <>
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M21 12a9 9 0 11-6.219-8.56" strokeLinecap="round" />
            </svg>
            Spin
          </>
        )}
      </button>
    </div>
  );
}

export function SpinResultModal({
  segment,
  open,
  onClose,
}: {
  segment: WheelSegment | null;
  open: boolean;
  onClose: () => void;
}) {
  return (
    <AnimatePresence>
      {open && segment && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.5, opacity: 0 }}
            transition={{ type: 'spring', damping: 20, stiffness: 300 }}
            className="relative mx-4 w-full max-w-sm rounded-2xl border bg-card p-8 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full" style={{ backgroundColor: segment.color }}>
              <span className="text-3xl">{segment.icon || '🎉'}</span>
            </div>
            <h3 className="mb-1 text-xl font-bold">Congratulations!</h3>
            <p className="mb-1 text-3xl font-extrabold text-primary">{segment.label}</p>
            {segment.value && (
              <p className="text-sm text-muted-foreground">Value: {segment.value.toLocaleString()}</p>
            )}
            <button
              onClick={onClose}
              className="mt-6 inline-flex h-10 w-full items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/90"
            >
              Claim Reward
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
