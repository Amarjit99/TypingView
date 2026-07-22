'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Heart, Skull, Zap, Sword, Swords, Shield, Flame, Sparkles } from 'lucide-react';

interface RpgHudProps {
  player: {
    name: string;
    level: number;
    hp: number;
    maxHp: number;
    mana: number;
    maxMana: number;
    attack: number;
    defense: number;
    streak: number;
  };
  boss: {
    name: string;
    level: number;
    hp: number;
    maxHp: number;
    defense: number;
  };
  abilities?: {
    id: string;
    label: string;
    icon: string;
    cooldown: number;
    remainingCooldown: number;
    disabled?: boolean;
    onActivate: () => void;
  }[];
  onDamageDealt?: (amount: number) => void;
  onDamageTaken?: (amount: number) => void;
}

function HpBar({ current, max, color, icon }: { current: number; max: number; color: string; icon: React.ReactNode }) {
  const percent = max > 0 ? (current / max) * 100 : 0;
  const [flash, setFlash] = useState<'heal' | 'damage' | null>(null);
  const [prevHp, setPrevHp] = useState(current);

  useEffect(() => {
    if (current > prevHp) setFlash('heal');
    else if (current < prevHp) setFlash('damage');
    setPrevHp(current);
    if (flash) {
      const t = setTimeout(() => setFlash(null), 600);
      return () => clearTimeout(t);
    }
  }, [current]);

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-1.5 text-xs">
        {icon}
        <span className="font-mono font-bold text-white tabular-nums">
          {Math.max(0, current)}/{max}
        </span>
      </div>
      <div className="relative h-2.5 rounded-full bg-white/5 overflow-hidden border border-white/5">
        <motion.div
          className={cn('absolute inset-y-0 left-0 rounded-full transition-shadow', flash === 'damage' && 'shadow-[0_0_12px_rgba(255,50,50,0.6)]', flash === 'heal' && 'shadow-[0_0_12px_rgba(34,255,102,0.6)]')}
          style={{ background: color }}
          animate={{ width: `${percent}%` }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
        />
      </div>
    </div>
  );
}

function ManaBar({ current, max }: { current: number; max: number }) {
  const percent = max > 0 ? (current / max) * 100 : 0;
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-1.5 text-xs">
        <Zap className="h-3.5 w-3.5 text-yellow-400" />
        <span className="font-mono text-yellow-400 tabular-nums">{Math.round(percent)}% Mana</span>
      </div>
      <div className="relative h-2 rounded-full bg-white/5 overflow-hidden border border-white/5">
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full"
          style={{ background: 'linear-gradient(90deg, #f59e0b, #eab308)', boxShadow: '0 0 8px rgba(234,179,8,0.4)' }}
          animate={{ width: `${percent}%` }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
        />
      </div>
    </div>
  );
}

function DamageFloat({ amount, x, y, type }: { amount: number; x: number; y: number; type: 'damage' | 'heal' | 'critical' }) {
  const colors = { damage: 'text-red-400', heal: 'text-green-400', critical: 'text-yellow-400 text-2xl' };

  return (
    <motion.div
      initial={{ opacity: 1, y: 0, scale: type === 'critical' ? 1.5 : 1 }}
      animate={{ opacity: 0, y: -60 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1, ease: 'easeOut' }}
      className={cn('absolute pointer-events-none font-bold text-lg drop-shadow-[0_0_8px_rgba(0,0,0,0.8)]', colors[type])}
      style={{ left: x, top: y }}
    >
      {type === 'heal' ? `+${amount}` : `-${amount}`}
    </motion.div>
  );
}

export function RpgHud({ player, boss, abilities, onDamageDealt, onDamageTaken }: RpgHudProps) {
  const [damageFloats, setDamageFloats] = useState<{ id: number; amount: number; x: number; y: number; type: 'damage' | 'heal' | 'critical' }[]>([]);
  const floatIdRef = useState(0);

  useEffect(() => {
    if (damageFloats.length === 0) return;
    const t = setTimeout(() => setDamageFloats([]), 1200);
    return () => clearTimeout(t);
  }, [damageFloats]);

  const spawnFloat = useCallback((amount: number, type: 'damage' | 'heal' | 'critical') => {
    const id = Date.now() + Math.random();
    setDamageFloats((prev) => [...prev, { id, amount, x: 160 + Math.random() * 60, y: 80 + Math.random() * 40, type }]);
  }, []);

  const streakColor = player.streak >= 20 ? 'text-purple-400' : player.streak >= 10 ? 'text-orange-400' : player.streak >= 5 ? 'text-yellow-400' : 'text-muted-foreground';

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="relative rounded-xl border border-white/5 bg-gradient-to-br from-[#0a0a1a] to-[#0d0d2b] p-4 overflow-hidden">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Swords className="h-4 w-4 text-cyan-400" />
            <span className="text-sm font-bold text-white">{player.name}</span>
            <span className="text-xs text-cyan-400 font-mono">Lv.{player.level}</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 text-xs" title="Attack">
              <Sword className="h-3 w-3 text-orange-400" />
              <span className="text-orange-400 font-mono">{player.attack}</span>
            </div>
            <div className="flex items-center gap-1 text-xs" title="Defense">
              <Shield className="h-3 w-3 text-blue-400" />
              <span className="text-blue-400 font-mono">{player.defense}</span>
            </div>
          </div>
        </div>

        <HpBar current={player.hp} max={player.maxHp} color="linear-gradient(90deg, #22c55e, #16a34a)" icon={<Heart className="h-3.5 w-3.5 text-green-400" />} />
        <div className="mt-2">
          <ManaBar current={player.mana} max={player.maxMana} />
        </div>

        <div className="flex items-center gap-1.5 mt-2">
          <Flame className={cn('h-3.5 w-3.5', streakColor)} />
          <span className={cn('text-xs font-mono font-bold', streakColor)}>
            Streak: {player.streak}
          </span>
          {player.streak >= 5 && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="text-[10px] font-bold text-orange-400"
            >
              x{player.streak >= 20 ? 5 : player.streak >= 10 ? 3 : 2}
            </motion.span>
          )}
        </div>

        {abilities && abilities.length > 0 && (
          <div className="grid grid-cols-3 gap-1.5 mt-3">
            {abilities.map((ability) => {
              const isOnCooldown = ability.remainingCooldown > 0;
              return (
                <button
                  key={ability.id}
                  onClick={ability.onActivate}
                  disabled={isOnCooldown || ability.disabled}
                  className={cn(
                    'group relative rounded-lg border px-2 py-1.5 text-xs font-medium transition-all',
                    isOnCooldown
                      ? 'border-white/5 bg-white/5 text-muted-foreground cursor-not-allowed'
                      : 'border-cyan-500/20 bg-cyan-500/5 text-cyan-300 hover:bg-cyan-500/10 hover:border-cyan-500/30',
                  )}
                  title={isOnCooldown ? `Cooldown: ${ability.remainingCooldown}s` : ability.label}
                >
                  <span className="block text-center">{ability.label}</span>
                  {isOnCooldown && (
                    <motion.div
                      className="absolute inset-0 rounded-lg bg-black/40 flex items-center justify-center"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                    >
                      <span className="text-xs font-mono text-muted-foreground">{ability.remainingCooldown}s</span>
                    </motion.div>
                  )}
                </button>
              );
            })}
          </div>
        )}

        <AnimatePresence>
          {damageFloats.map((f) => (
            <DamageFloat key={f.id} amount={f.amount} x={f.x} y={f.y} type={f.type} />
          ))}
        </AnimatePresence>
      </div>

      <div className="relative rounded-xl border border-white/5 bg-gradient-to-br from-[#1a0a0a] to-[#0d0d2b] p-4 overflow-hidden">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Skull className="h-4 w-4 text-red-400" />
            <span className="text-sm font-bold text-white">{boss.name}</span>
            <span className="text-xs text-red-400 font-mono">Lv.{boss.level}</span>
          </div>
          <div className="flex items-center gap-1 text-xs" title="Defense">
            <Shield className="h-3 w-3 text-red-400" />
            <span className="text-red-400 font-mono">{boss.defense}</span>
          </div>
        </div>

        <HpBar current={boss.hp} max={boss.maxHp} color="linear-gradient(90deg, #ef4444, #dc2626)" icon={<Skull className="h-3.5 w-3.5 text-red-400" />} />

        {boss.hp > 0 && (
          <motion.div className="mt-2 h-1.5 rounded-full bg-white/5 overflow-hidden">
            <motion.div
              className="h-full rounded-full"
              style={{
                background: `linear-gradient(90deg, ${boss.hp / boss.maxHp > 0.5 ? '#22c55e' : boss.hp / boss.maxHp > 0.25 ? '#eab308' : '#ef4444'}, transparent)`,
                width: `${(boss.hp / boss.maxHp) * 100}%`,
              }}
              animate={{ width: `${(boss.hp / boss.maxHp) * 100}%` }}
              transition={{ duration: 0.5 }}
            />
          </motion.div>
        )}
      </div>
    </div>
  );
}


