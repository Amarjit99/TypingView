'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Gift, Sparkles, Coins, Zap } from 'lucide-react';

export type BoxRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface TreasureBoxData {
  id: string;
  name: string;
  rarity: BoxRarity;
  coinCost: number;
  rewards?: { type: string; label: string; value: number }[];
  opened?: boolean;
}

interface TreasureBoxProps {
  box: TreasureBoxData;
  onOpen: (box: TreasureBoxData) => void;
  disabled?: boolean;
}

const rarityConfig: Record<BoxRarity, { border: string; glow: string; gradient: string; bg: string; label: string }> = {
  common: {
    border: 'border-gray-400',
    glow: 'shadow-gray-400/20',
    gradient: 'from-gray-500 to-gray-400',
    bg: 'bg-gradient-to-br from-gray-900 to-gray-800',
    label: 'Common',
  },
  rare: {
    border: 'border-blue-400',
    glow: 'shadow-blue-500/20',
    gradient: 'from-blue-500 to-cyan-400',
    bg: 'bg-gradient-to-br from-blue-900 to-blue-800',
    label: 'Rare',
  },
  epic: {
    border: 'border-purple-400',
    glow: 'shadow-purple-500/25',
    gradient: 'from-purple-500 to-pink-400',
    bg: 'bg-gradient-to-br from-purple-900 to-purple-800',
    label: 'Epic',
  },
  legendary: {
    border: 'border-orange-400',
    glow: 'shadow-orange-500/30',
    gradient: 'from-orange-500 via-red-400 to-yellow-400',
    bg: 'bg-gradient-to-br from-orange-900 to-red-900',
    label: 'Legendary',
  },
};

function ParticleBurst() {
  const particles = Array.from({ length: 12 }).map((_, i) => ({
    id: i,
    x: (Math.random() - 0.5) * 200,
    y: (Math.random() - 0.5) * 200,
    rotation: Math.random() * 360,
    scale: 0.5 + Math.random() * 1,
  }));

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {particles.map((p) => (
        <motion.div
          key={p.id}
          initial={{ x: 0, y: 0, opacity: 1, scale: 0 }}
          animate={{ x: p.x, y: p.y, opacity: 0, scale: p.scale }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-yellow-400"
        />
      ))}
    </div>
  );
}

export function TreasureBox({ box, onOpen, disabled = false }: TreasureBoxProps) {
  const [isOpen, setIsOpen] = useState(box.opened || false);
  const [showRewards, setShowRewards] = useState(false);
  const config = rarityConfig[box.rarity];

  const handleOpen = () => {
    if (disabled || isOpen) return;
    setIsOpen(true);
    setTimeout(() => {
      setShowRewards(true);
      onOpen(box);
    }, 600);
  };

  return (
    <motion.button
      onClick={handleOpen}
      disabled={disabled || isOpen}
      whileHover={!isOpen ? { scale: 1.05, y: -4 } : undefined}
      whileTap={!isOpen ? { scale: 0.95 } : undefined}
      className={cn(
        'group relative flex flex-col items-center gap-3 rounded-xl p-6 transition-all',
        'border',
        config.border,
        config.bg,
        config.glow,
        !isOpen && 'cursor-pointer hover:shadow-xl',
        isOpen && 'cursor-default',
        disabled && 'cursor-not-allowed opacity-50',
      )}
    >
      <AnimatePresence>
        {isOpen && <ParticleBurst />}
      </AnimatePresence>

      <motion.div
        animate={isOpen ? { rotateY: 180, scale: 1.1 } : {}}
        transition={{ duration: 0.6, ease: [0.34, 1.56, 0.64, 1] }}
        className="relative"
      >
        <div
          className={cn(
            'flex h-20 w-20 items-center justify-center rounded-2xl',
            'bg-gradient-to-br shadow-lg',
            config.gradient,
          )}
        >
          {isOpen && showRewards ? (
            <Sparkles className="h-8 w-8 text-white" />
          ) : (
            <Gift className="h-8 w-8 text-white" />
          )}
        </div>
      </motion.div>

      <div className="text-center">
        <p className="text-sm font-semibold text-white">{box.name}</p>
        <p className={cn('text-xs font-medium', `text-${box.rarity === 'common' ? 'gray' : box.rarity}-400`)}>
          {config.label}
        </p>
      </div>

      {!isOpen && (
        <div className="flex items-center gap-1.5 rounded-full bg-black/40 px-3 py-1">
          <Coins className="h-3.5 w-3.5 text-yellow-400" />
          <span className="text-xs font-medium text-yellow-400">{box.coinCost}</span>
        </div>
      )}

      {isOpen && showRewards && box.rewards && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-1 space-y-1"
        >
          {box.rewards.map((reward, i) => (
            <div key={i} className="flex items-center gap-1.5 rounded-md bg-white/10 px-2.5 py-1">
              {reward.type === 'xp' ? (
                <Zap className="h-3 w-3 text-yellow-400" />
              ) : (
                <Coins className="h-3 w-3 text-yellow-400" />
              )}
              <span className="text-xs font-medium text-white">+{reward.value} {reward.label}</span>
            </div>
          ))}
        </motion.div>
      )}
    </motion.button>
  );
}

export function TreasureBoxGrid({
  boxes,
  onOpen,
  disabled,
}: {
  boxes: TreasureBoxData[];
  onOpen: (box: TreasureBoxData) => void;
  disabled?: boolean;
}) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {boxes.map((box) => (
        <TreasureBox key={box.id} box={box} onOpen={onOpen} disabled={disabled} />
      ))}
    </div>
  );
}
