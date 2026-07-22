'use client';

import { useEffect, useRef } from 'react';
import { createConfettiBurst } from '@/lib/game-effects';

interface LevelUpModalProps {
  isOpen: boolean;
  level: number;
  statsGained?: { hp?: number; damage?: number; speed?: number; accuracy?: number };
  onContinue: () => void;
}

export function LevelUpModal({ isOpen, level, statsGained, onContinue }: LevelUpModalProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      createConfettiBurst(
        containerRef.current.parentElement || document.body,
        rect.left + rect.width / 2,
        rect.top + rect.height / 2,
        40,
      );
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: 'rgba(0, 0, 0, 0.75)' }}>
      <div
        ref={containerRef}
        className="glass-strong rounded-xl p-8 max-w-sm w-full mx-4 text-center animate-scale-bounce"
        style={{ boxShadow: '0 0 40px rgba(255, 215, 0, 0.3), 0 0 80px rgba(255, 215, 0, 0.1)' }}
      >
        <div className="pixel-text text-3xl text-gold mb-2 animate-pulse-glow">
          LEVEL UP!
        </div>
        <div
          className="text-6xl font-black mb-4"
          style={{
            background: 'linear-gradient(135deg, #ffd700, #ffaa00)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
        >
          {level}
        </div>
        {statsGained && (
          <div className="space-y-2 mb-6">
            <p className="text-sm text-muted-foreground">Stats Gained</p>
            <div className="grid grid-cols-2 gap-2">
              {statsGained.hp !== undefined && (
                <div className="glass rounded-lg p-2">
                  <div className="text-xs text-muted-foreground">HP</div>
                  <div className="text-lg font-bold" style={{ color: '#22ff66' }}>+{statsGained.hp}</div>
                </div>
              )}
              {statsGained.damage !== undefined && (
                <div className="glass rounded-lg p-2">
                  <div className="text-xs text-muted-foreground">Damage</div>
                  <div className="text-lg font-bold" style={{ color: '#ff3366' }}>+{statsGained.damage}</div>
                </div>
              )}
              {statsGained.speed !== undefined && (
                <div className="glass rounded-lg p-2">
                  <div className="text-xs text-muted-foreground">Speed</div>
                  <div className="text-lg font-bold" style={{ color: '#00d4ff' }}>+{statsGained.speed}</div>
                </div>
              )}
              {statsGained.accuracy !== undefined && (
                <div className="glass rounded-lg p-2">
                  <div className="text-xs text-muted-foreground">Accuracy</div>
                  <div className="text-lg font-bold" style={{ color: '#7c3aed' }}>+{statsGained.accuracy}</div>
                </div>
              )}
            </div>
          </div>
        )}
        <button onClick={onContinue} className="btn-game w-full">
          Continue
        </button>
      </div>
    </div>
  );
}
