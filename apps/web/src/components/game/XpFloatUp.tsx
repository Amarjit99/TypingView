'use client';

import { useState, useCallback, useEffect } from 'react';

interface XpParticle {
  id: number;
  amount: number;
  x: number;
  y: number;
}

let particleId = 0;

export function useXpFloat() {
  const [particles, setParticles] = useState<XpParticle[]>([]);

  const spawnXp = useCallback((amount: number, x: number, y: number) => {
    const id = ++particleId;
    setParticles((p) => [...p, { id, amount, x, y }]);
  }, []);

  const removeXp = useCallback((id: number) => {
    setParticles((p) => p.filter((pp) => pp.id !== id));
  }, []);

  return { particles, spawnXp, removeXp };
}

export function XpFloatUp({ particles, onRemove }: { particles: XpParticle[]; onRemove: (id: number) => void }) {
  return (
    <>
      {particles.map((p) => (
        <XpParticleItem key={p.id} particle={p} onRemove={onRemove} />
      ))}
    </>
  );
}

function XpParticleItem({ particle, onRemove }: { particle: XpParticle; onRemove: (id: number) => void }) {
  useEffect(() => {
    const timer = setTimeout(() => onRemove(particle.id), 1000);
    return () => clearTimeout(timer);
  }, [particle.id, onRemove]);

  return (
    <div
      className="fixed pointer-events-none z-50"
      style={{
        left: particle.x,
        top: particle.y,
        animation: 'xpFloat 1s ease-out forwards',
      }}
    >
      <span
        className="pixel-text text-sm font-bold"
        style={{
          color: '#00d4ff',
          textShadow: '0 0 10px rgba(0, 212, 255, 0.6)',
        }}
      >
        +{particle.amount} XP
      </span>
    </div>
  );
}
