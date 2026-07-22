'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Swords, Heart, Shield, Zap, Flame, Sword, Sparkles, Backpack } from 'lucide-react';

interface RpgStats {
  level: number;
  className: string;
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  attack: number;
  defense: number;
  speed: number;
  xp: number;
  xpToNext: number;
}

interface EquipmentSlot {
  type: 'weapon' | 'armor' | 'accessory';
  name?: string;
  rarity?: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
  icon?: string;
}

interface RpgStatsCardProps {
  stats: RpgStats;
  equipment?: EquipmentSlot[];
  className?: string;
}

const SLOT_ICONS: Record<string, React.ReactNode> = {
  weapon: <Sword className="h-4 w-4" />,
  armor: <Shield className="h-4 w-4" />,
  accessory: <Sparkles className="h-4 w-4" />,
};

const RARITY_COLORS: Record<string, string> = {
  common: 'text-gray-400 border-gray-500/30',
  uncommon: 'text-green-400 border-green-500/30',
  rare: 'text-blue-400 border-blue-500/30',
  epic: 'text-purple-400 border-purple-500/30',
  legendary: 'text-orange-400 border-orange-500/30',
};

function StatBar({ label, value, max, color, icon }: { label: string; value: number; max: number; color: string; icon: React.ReactNode }) {
  const percent = max > 0 ? Math.min((value / max) * 100, 100) : 0;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="flex items-center gap-1 text-muted-foreground">
          {icon}
          {label}
        </span>
        <span className="font-mono text-white tabular-nums">{Math.round(value)}/{Math.round(max)}</span>
      </div>
      <div className="h-2 rounded-full bg-white/5 overflow-hidden border border-white/5">
        <motion.div
          className="h-full rounded-full"
          style={{ background: color, boxShadow: `0 0 6px ${color}40` }}
          initial={{ width: 0 }}
          animate={{ width: `${percent}%` }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        />
      </div>
    </div>
  );
}

export function RpgStatsCard({ stats, equipment, className }: RpgStatsCardProps) {
  const xpPercent = stats.xpToNext > 0 ? (stats.xp / stats.xpToNext) * 100 : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn('rounded-xl border border-white/5 bg-gradient-to-br from-[#0a0a1a] to-[#0d0d2b] p-5 overflow-hidden', className)}
    >
      <div className="flex items-center gap-3 mb-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-cyan-500/10 border border-cyan-500/20">
          <Swords className="h-6 w-6 text-cyan-400" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-white">{stats.className}</h3>
          <p className="text-xs text-cyan-400 font-mono">Level {stats.level}</p>
        </div>
      </div>

      <div className="space-y-3">
        <StatBar label="HP" value={stats.hp} max={stats.maxHp} color="linear-gradient(90deg, #22c55e, #16a34a)" icon={<Heart className="h-3 w-3 text-green-400" />} />
        <StatBar label="Mana" value={stats.mana} max={stats.maxMana} color="linear-gradient(90deg, #f59e0b, #eab308)" icon={<Zap className="h-3 w-3 text-yellow-400" />} />

        <div className="grid grid-cols-3 gap-2 pt-1">
          {[
            { label: 'ATK', value: stats.attack, icon: <Sword className="h-3 w-3" />, color: 'text-orange-400' },
            { label: 'DEF', value: stats.defense, icon: <Shield className="h-3 w-3" />, color: 'text-blue-400' },
            { label: 'SPD', value: stats.speed, icon: <Flame className="h-3 w-3" />, color: 'text-green-400' },
          ].map((stat) => (
            <div key={stat.label} className="rounded-lg bg-white/5 p-2 text-center">
              <div className={cn('flex items-center justify-center gap-1 text-xs mb-0.5', stat.color)}>
                {stat.icon}
                <span>{stat.label}</span>
              </div>
              <span className="text-sm font-bold text-white font-mono">{stat.value}</span>
            </div>
          ))}
        </div>

        <div className="pt-2">
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="flex items-center gap-1 text-muted-foreground">
              <Sparkles className="h-3 w-3 text-yellow-400" />
              XP Progress
            </span>
            <span className="font-mono text-yellow-400">{stats.xp}/{stats.xpToNext} XP</span>
          </div>
          <div className="h-2 rounded-full bg-white/5 overflow-hidden border border-white/5">
            <motion.div
              className="h-full rounded-full"
              style={{ background: 'linear-gradient(90deg, #00d4ff, #7c3aed, #ff3366)', boxShadow: '0 0 8px rgba(0,212,255,0.4)' }}
              initial={{ width: 0 }}
              animate={{ width: `${xpPercent}%` }}
              transition={{ duration: 0.8, ease: 'easeOut', delay: 0.3 }}
            />
          </div>
        </div>
      </div>

      {equipment && (
        <div className="mt-4 pt-4 border-t border-white/5">
          <h4 className="text-xs font-medium text-muted-foreground flex items-center gap-1.5 mb-2">
            <Backpack className="h-3 w-3" />
            Equipment
          </h4>
          <div className="grid grid-cols-3 gap-2">
            {equipment.map((slot) => (
              <div
                key={slot.type}
                className={cn(
                  'rounded-lg border border-dashed p-2 text-center transition-colors',
                  slot.name
                    ? RARITY_COLORS[slot.rarity || 'common']
                    : 'border-white/5 text-muted-foreground',
                )}
              >
                <div className="flex justify-center mb-1">
                  {SLOT_ICONS[slot.type]}
                </div>
                <p className="text-[10px] font-medium truncate leading-tight">
                  {slot.name || slot.type.charAt(0).toUpperCase() + slot.type.slice(1)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}
