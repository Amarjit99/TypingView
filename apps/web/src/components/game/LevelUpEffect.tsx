'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { Fireworks } from './Fireworks';
import type { FireworksHandle } from './Fireworks';

interface LevelUpReward {
  type: 'ability' | 'stat' | 'class' | 'item';
  label: string;
  value?: string;
}

interface LevelUpEffectProps {
  level: number;
  rewards?: LevelUpReward[];
  xpBoost?: number;
  onContinue: () => void;
}

export function LevelUpEffect({ level, rewards, xpBoost, onContinue }: LevelUpEffectProps) {
  const [phase, setPhase] = useState<'hidden' | 'flash' | 'show' | 'done'>('hidden');
  const [showContinue, setShowContinue] = useState(false);
  const fireworksRef = useRef<FireworksHandle>(null);

  useEffect(() => {
    setPhase('flash');
    const flashTimer = setTimeout(() => setPhase('show'), 800);
    const continueTimer = setTimeout(() => setShowContinue(true), 3000);
    const launchTimer = setTimeout(() => {
      if (fireworksRef.current) {
        for (let i = 0; i < 5; i++) {
          setTimeout(() => {
            fireworksRef.current?.launch({
              colors: ['#ffd700', '#ffaa00', '#ffffff', '#00d4ff'],
              intensity: 1.2,
              count: 2,
            });
          }, i * 500);
        }
      }
    }, 200);

    return () => {
      clearTimeout(flashTimer);
      clearTimeout(continueTimer);
      clearTimeout(launchTimer);
    };
  }, []);

  const handleContinue = useCallback(() => {
    setPhase('hidden');
    setTimeout(() => onContinue(), 400);
  }, [onContinue]);

  if (phase === 'hidden') return null;

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center transition-all duration-400"
      style={{
        background: phase === 'flash'
          ? 'rgba(255, 215, 0, 0.6)'
          : 'rgba(0, 0, 0, 0.8)',
        backdropFilter: phase === 'show' ? 'blur(16px)' : 'blur(0px)',
      }}
    >
      <Fireworks ref={fireworksRef} />

      {phase === 'show' && (
        <div
          className="text-center animate-scale-bounce"
          style={{
            animation: 'levelUpReveal 0.6s ease-out',
          }}
        >
          <div
            className="pixel-text text-4xl mb-3"
            style={{
              color: '#ffd700',
              textShadow: '0 0 30px rgba(255,215,0,0.6), 0 0 60px rgba(255,215,0,0.3)',
              animation: 'pulseGlow 2s ease-in-out infinite',
            }}
          >
            LEVEL UP!
          </div>

          <div
            className="text-8xl font-black mb-4"
            style={{
              background: 'linear-gradient(135deg, #ffd700, #ffaa00, #ffd700)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              filter: 'drop-shadow(0 0 30px rgba(255,215,0,0.3))',
            }}
          >
            {level}
          </div>

          {rewards && rewards.length > 0 && (
            <div className="glass rounded-xl p-4 max-w-sm mx-auto mb-6">
              <div className="text-xs text-muted-foreground mb-3 uppercase tracking-wider font-semibold">
                Rewards Unlocked
              </div>
              <div className="space-y-2">
                {rewards.map((reward, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between text-sm"
                    style={{ animation: `slideUp 0.3s ease-out ${i * 0.1}s both` }}
                  >
                    <span className="text-muted-foreground">{reward.label}</span>
                    <span
                      className="font-bold"
                      style={{
                        color: reward.type === 'ability' ? '#7c3aed'
                          : reward.type === 'stat' ? '#00d4ff'
                          : reward.type === 'class' ? '#ffd700'
                          : '#22ff66',
                      }}
                    >
                      {reward.value || 'Unlocked'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {xpBoost && (
            <div className="text-sm mb-6" style={{ color: '#00d4ff' }}>
              <span className="font-bold">+{xpBoost}%</span> XP Boost Active!
            </div>
          )}

          {showContinue && (
            <button
              onClick={handleContinue}
              className="btn-game px-10 py-3 text-sm font-bold animate-fade-in"
            >
              Continue
            </button>
          )}
        </div>
      )}

      <style jsx>{`
        @keyframes levelUpReveal {
          0% { transform: scale(0.3) rotate(-5deg); opacity: 0; }
          50% { transform: scale(1.1) rotate(1deg); }
          100% { transform: scale(1) rotate(0deg); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
