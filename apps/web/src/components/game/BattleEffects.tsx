'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

interface DamageNumberData {
  id: number;
  text: string;
  x: number;
  y: number;
  type: 'damage' | 'heal' | 'critical' | 'combo';
}

interface ParticleData {
  id: number;
  x: number;
  y: number;
  color: string;
  angle: number;
  velocity: number;
}

interface StatusIconData {
  id: number;
  type: StatusEffectType;
  duration: number;
  x: number;
  y: number;
}

type StatusEffectType = 'poison' | 'shield' | 'haste' | 'freeze' | 'berserk' | 'power_strike' | 'speed_boost';

const STATUS_ICON_CONFIG: Record<StatusEffectType, { label: string; color: string; symbol: string }> = {
  poison: { label: 'Poisoned', color: '#7c3aed', symbol: '☠️' },
  shield: { label: 'Shielded', color: '#00d4ff', symbol: '🛡️' },
  haste: { label: 'Haste', color: '#22ff66', symbol: '⚡' },
  freeze: { label: 'Frozen', color: '#60a5fa', symbol: '❄️' },
  berserk: { label: 'Berserk', color: '#ff3366', symbol: '🔥' },
  power_strike: { label: 'Power Strike', color: '#f59e0b', symbol: '⚔️' },
  speed_boost: { label: 'Speed Boost', color: '#00d4ff', symbol: '💨' },
};

const PARTICLE_COLORS = ['#ff3366', '#ffd700', '#00d4ff', '#7c3aed', '#22ff66', '#ffaa00'];

export function useBattleEffects() {
  const [damageNumbers, setDamageNumbers] = useState<DamageNumberData[]>([]);
  const [screenShake, setScreenShake] = useState(0);
  const [flashColor, setFlashColor] = useState<string | null>(null);
  const [particles, setParticles] = useState<ParticleData[]>([]);
  const [statusIcons, setStatusIcons] = useState<StatusIconData[]>([]);
  const [comboCount, setComboCount] = useState(0);
  const [criticalHit, setCriticalHit] = useState(false);

  const idRef = useRef(0);

  const damageNumber = useCallback((text: string, x: number, y: number, type: DamageNumberData['type'] = 'damage') => {
    const id = ++idRef.current;
    setDamageNumbers((prev) => [...prev, { id, text, x, y, type }]);
    setTimeout(() => setDamageNumbers((prev) => prev.filter((d) => d.id !== id)), 1200);
  }, []);

  const screenShakeFn = useCallback((intensity: number = 4) => {
    setScreenShake((prev) => prev + intensity);
    setTimeout(() => setScreenShake((prev) => Math.max(0, prev - intensity)), 400);
  }, []);

  const flashEffect = useCallback((color: string) => {
    setFlashColor(color);
    setTimeout(() => setFlashColor(null), 300);
  }, []);

  const particleBurst = useCallback((x: number, y: number, count: number = 12, color?: string) => {
    const newParticles: ParticleData[] = [];
    const c = color || PARTICLE_COLORS[Math.floor(Math.random() * PARTICLE_COLORS.length)];
    for (let i = 0; i < count; i++) {
      const id = ++idRef.current;
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      newParticles.push({ id, x, y, color: c, angle, velocity: 60 + Math.random() * 80 });
    }
    setParticles((prev) => [...prev, ...newParticles]);
    setTimeout(() => setParticles((prev) => prev.filter((p) => !newParticles.find((np) => np.id === p.id))), 800);
  }, []);

  const statusIcon = useCallback((type: StatusEffectType, duration: number, x: number, y: number) => {
    const id = ++idRef.current;
    setStatusIcons((prev) => [...prev, { id, type, duration, x, y }]);
    setTimeout(() => setStatusIcons((prev) => prev.filter((s) => s.id !== id)), duration * 1000);
  }, []);

  const comboDisplay = useCallback((count: number) => {
    setComboCount(count);
    setTimeout(() => setComboCount(0), 1500);
  }, []);

  const criticalHitFn = useCallback(() => {
    setCriticalHit(true);
    setTimeout(() => setCriticalHit(false), 800);
  }, []);

  return {
    damageNumbers,
    shakeIntensity: screenShake,
    flashColor,
    particles,
    statusIcons,
    comboCount,
    isCriticalHit: criticalHit,
    damageNumber,
    screenShake: screenShakeFn,
    flashEffect,
    particleBurst,
    statusIcon,
    comboDisplay,
    criticalHit: criticalHitFn,
  };
}

function DamageNumber({ data }: { data: DamageNumberData }) {
  const size = data.type === 'critical' ? 'text-3xl' : data.type === 'combo' ? 'text-xl' : 'text-lg';
  const color = data.type === 'critical'
    ? 'text-yellow-400'
    : data.type === 'heal'
      ? 'text-green-400'
      : data.type === 'combo'
        ? 'text-purple-400'
        : 'text-red-400';
  const glow = data.type === 'critical' ? 'shadow-[0_0_20px_rgba(255,215,0,0.8)]' : '';

  return (
    <motion.div
      initial={{ opacity: 1, y: 0, scale: data.type === 'critical' ? 0 : data.type === 'combo' ? 0.5 : 1 }}
      animate={{ opacity: 0, y: -80, scale: data.type === 'critical' ? 1.5 : data.type === 'combo' ? 1.2 : 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1, ease: 'easeOut' }}
      className={cn('absolute pointer-events-none font-black drop-shadow-[0_0_10px_rgba(0,0,0,0.9)] z-50', size, color, glow)}
      style={{ left: data.x, top: data.y }}
    >
      {data.text}
    </motion.div>
  );
}

function Particle({ data }: { data: ParticleData }) {
  const tx = Math.cos(data.angle) * data.velocity;
  const ty = Math.sin(data.angle) * data.velocity;

  return (
    <motion.div
      initial={{ opacity: 1, x: data.x, y: data.y, scale: 1 }}
      animate={{ opacity: 0, x: data.x + tx, y: data.y + ty - 40, scale: 0 }}
      transition={{ duration: 0.8, ease: 'easeOut' }}
      className="absolute pointer-events-none z-50"
      style={{
        width: 6,
        height: 6,
        borderRadius: '50%',
        background: data.color,
        boxShadow: `0 0 6px ${data.color}`,
      }}
    />
  );
}

function StatusIcon({ data, onExpire }: { data: StatusIconData; onExpire: (id: number) => void }) {
  const config = STATUS_ICON_CONFIG[data.type];
  const [remaining, setRemaining] = useState(data.duration);

  useEffect(() => {
    const interval = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          onExpire(data.id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [data.id, data.duration, onExpire]);

  return (
    <motion.div
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0, opacity: 0 }}
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium border"
      style={{
        background: `${config.color}15`,
        borderColor: `${config.color}30`,
        color: config.color,
      }}
    >
      <span>{config.symbol}</span>
      <span>{config.label}</span>
      <span className="font-mono text-[10px] opacity-70">{remaining}s</span>
    </motion.div>
  );
}

function CriticalOverlay() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: [0, 0.8, 0] }}
      transition={{ duration: 0.8, times: [0, 0.15, 1] }}
      className="fixed inset-0 pointer-events-none z-40"
      style={{
        background: 'radial-gradient(ellipse at center, rgba(255,215,0,0.3) 0%, transparent 70%)',
      }}
    >
      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: [0, 1.2, 1], opacity: [0, 1, 0] }}
        transition={{ duration: 0.6, times: [0, 0.2, 1] }}
        className="absolute inset-0 flex items-center justify-center"
      >
        <span className="text-6xl font-black text-yellow-400 drop-shadow-[0_0_30px_rgba(255,215,0,0.8)]">
          CRITICAL HIT!
        </span>
      </motion.div>
    </motion.div>
  );
}

function ComboDisplay({ count }: { count: number }) {
  const size = Math.min(5 + count * 0.15, 8);

  return (
    <motion.div
      initial={{ scale: 0.5, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 1.5, opacity: 0 }}
      className="fixed pointer-events-none z-50"
      style={{ left: '50%', top: '30%', transform: 'translateX(-50%)' }}
    >
      <motion.span
        className="block text-center font-black text-purple-400"
        style={{
          fontSize: `${size}rem`,
          textShadow: '0 0 30px rgba(124,58,237,0.6), 0 0 60px rgba(124,58,237,0.3)',
        }}
        animate={{ scale: [1, 1.1, 1] }}
        transition={{ duration: 0.5, repeat: Infinity }}
      >
        {count}x Combo!
      </motion.span>
    </motion.div>
  );
}

interface BattleEffectsRendererProps {
  effects: {
    damageNumbers: DamageNumberData[];
    shakeIntensity: number;
    flashColor: string | null;
    particles: ParticleData[];
    statusIcons: StatusIconData[];
    comboCount: number;
    isCriticalHit: boolean;
    damageNumber: (text: string, x: number, y: number, type?: DamageNumberData['type']) => void;
    screenShake: (intensity?: number) => void;
    flashEffect: (color: string) => void;
    particleBurst: (x: number, y: number, count?: number, color?: string) => void;
    statusIcon: (type: StatusEffectType, duration: number, x: number, y: number) => void;
    comboDisplay: (count: number) => void;
    criticalHit: () => void;
  };
  children?: React.ReactNode;
}

export function BattleEffectsRenderer({ effects, children }: BattleEffectsRendererProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  return (
    <div ref={containerRef} className="relative">
      <motion.div
        animate={effects.shakeIntensity > 0 ? {
          x: [0, -4, 4, -3, 3, -2, 2, 0],
          y: [0, 3, -3, 2, -2, 1, -1, 0],
        } : {}}
        transition={{ duration: 0.4 }}
      >
        {children}
      </motion.div>

      <AnimatePresence>
        {effects.flashColor && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.3 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 pointer-events-none z-30"
            style={{ background: effects.flashColor }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {effects.damageNumbers.map((d) => (
          <DamageNumber key={d.id} data={d} />
        ))}
      </AnimatePresence>

      <AnimatePresence>
        {effects.particles.map((p) => (
          <Particle key={p.id} data={p} />
        ))}
      </AnimatePresence>

      {effects.isCriticalHit && <CriticalOverlay />}

      <AnimatePresence>
        {effects.comboCount > 0 && <ComboDisplay count={effects.comboCount} />}
      </AnimatePresence>
    </div>
  );
}

export { STATUS_ICON_CONFIG };
export type { StatusEffectType, DamageNumberData, ParticleData, StatusIconData };
