'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check, Lock, Gift, Coins, Gem, Zap, Sparkles, Crown,
} from 'lucide-react';

export interface BattlePassReward {
  tier: number;
  type: string;
  name: string;
  amount?: number;
  refId?: string;
  rarity?: string;
}

interface BattlePassTrackProps {
  rewards: BattlePassReward[];
  currentTier: number;
  claimedTiers: number[];
  isPremium?: boolean;
  isPremiumTrack?: boolean;
  onClaim: (tier: number) => void;
}

const rarityColors: Record<string, string> = {
  COMMON: 'from-gray-500/20 to-gray-500/5 border-gray-500/30',
  UNCOMMON: 'from-green-500/20 to-green-500/5 border-green-500/30',
  RARE: 'from-blue-500/20 to-blue-500/5 border-blue-500/30',
  EPIC: 'from-purple-500/20 to-purple-500/5 border-purple-500/30',
  LEGENDARY: 'from-yellow-500/20 to-yellow-500/5 border-yellow-500/30',
};

const rarityGlow: Record<string, string> = {
  COMMON: '',
  UNCOMMON: '',
  RARE: 'shadow-[0_0_15px_rgba(59,130,246,0.2)]',
  EPIC: 'shadow-[0_0_15px_rgba(168,85,247,0.3)]',
  LEGENDARY: 'shadow-[0_0_20px_rgba(234,179,8,0.3)]',
};

function getRewardIcon(type: string) {
  switch (type) {
    case 'GOLD': return <Coins className="h-5 w-5 text-[#ffd700]" />;
    case 'GEMS': return <Gem className="h-5 w-5 text-[#00d4ff]" />;
    case 'XP': return <Zap className="h-5 w-5 text-purple-400" />;
    case 'POWER_UP': return <Sparkles className="h-5 w-5 text-green-400" />;
    case 'SKIN': return <Crown className="h-5 w-5 text-pink-400" />;
    default: return <Gift className="h-5 w-5 text-muted-foreground" />;
  }
}

export function BattlePassTrack({
  rewards,
  currentTier,
  claimedTiers,
  isPremium = false,
  isPremiumTrack = false,
  onClaim,
}: BattlePassTrackProps) {
  const [claimingTier, setClaimingTier] = useState<number | null>(null);

  const handleClaim = (tier: number) => {
    setClaimingTier(tier);
    setTimeout(() => {
      onClaim(tier);
      setClaimingTier(null);
    }, 600);
  };

  return (
    <div className="space-y-2">
      {rewards.map((reward) => {
        const isClaimed = claimedTiers.includes(reward.tier);
        const isAvailable = reward.tier <= currentTier && !isClaimed;
        const isLocked = reward.tier > currentTier;
        const isClaiming = claimingTier === reward.tier;
        const rarity = reward.rarity || 'COMMON';

        return (
          <motion.div
            key={reward.tier}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: reward.tier * 0.02 }}
            className={cn(
              'relative flex items-center gap-3 rounded-lg border p-3 transition-all duration-200',
              isClaimed && 'bg-white/[0.02] border-white/5 opacity-60',
              isAvailable && !isPremiumTrack && 'bg-white/[0.03] border-[#00d4ff]/30 hover:border-[#00d4ff]/50 cursor-pointer',
              isAvailable && isPremiumTrack && isPremium && 'bg-white/[0.03] border-purple-500/30 hover:border-purple-500/50 cursor-pointer',
              isAvailable && isPremiumTrack && !isPremium && 'bg-white/[0.02] border-white/5 opacity-40',
              isLocked && 'bg-white/[0.01] border-white/5 opacity-30',
            )}
          >
            {/* Tier number */}
            <div className={cn(
              'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-xs font-bold',
              isClaimed
                ? 'bg-green-500/10 border-green-500/30 text-green-400'
                : isAvailable
                  ? 'bg-[#00d4ff]/10 border-[#00d4ff]/30 text-[#00d4ff]'
                  : 'bg-white/5 border-white/10 text-muted-foreground',
            )}>
              {reward.tier}
            </div>

            {/* Reward icon */}
            <div className={cn(
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border bg-gradient-to-br',
              rarityColors[rarity],
              isAvailable && rarityGlow[rarity],
            )}>
              {getRewardIcon(reward.type)}
            </div>

            {/* Reward info */}
            <div className="flex-1 min-w-0">
              <p className={cn(
                'text-sm font-medium truncate',
                isClaimed ? 'text-green-400/80' : isAvailable ? 'text-white' : 'text-muted-foreground',
              )}>
                {reward.name}
              </p>
              <p className="text-xs text-muted-foreground">
                {reward.amount ? `×${reward.amount}` : reward.type}
                {reward.rarity && reward.rarity !== 'COMMON' && (
                  <span className={cn(
                    'ml-2 text-[10px] font-medium uppercase',
                    reward.rarity === 'LEGENDARY' && 'text-yellow-400',
                    reward.rarity === 'EPIC' && 'text-purple-400',
                    reward.rarity === 'RARE' && 'text-blue-400',
                    reward.rarity === 'UNCOMMON' && 'text-green-400',
                  )}>
                    {reward.rarity}
                  </span>
                )}
              </p>
            </div>

            {/* Status / Action */}
            <div className="shrink-0">
              <AnimatePresence mode="wait">
                {isClaimed && (
                  <motion.div
                    key="claimed"
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-green-500/20"
                  >
                    <Check className="h-4 w-4 text-green-400" />
                  </motion.div>
                )}
                {isAvailable && !isPremiumTrack && (
                  <motion.button
                    key="claim"
                    initial={{ scale: 0 }}
                    animate={{ scale: isClaiming ? 1.5 : 1 }}
                    exit={{ scale: 0 }}
                    onClick={() => handleClaim(reward.tier)}
                    disabled={isClaiming}
                    className={cn(
                      'px-3 py-1 rounded-md text-xs font-medium transition-all',
                      'bg-[#00d4ff]/20 text-[#00d4ff] border border-[#00d4ff]/30',
                      'hover:bg-[#00d4ff]/30 hover:shadow-[0_0_12px_rgba(0,212,255,0.3)]',
                      isClaiming && 'animate-pulse',
                    )}
                  >
                    {isClaiming ? 'Claiming...' : 'Claim'}
                  </motion.button>
                )}
                {isAvailable && isPremiumTrack && isPremium && (
                  <motion.button
                    key="claim-premium"
                    initial={{ scale: 0 }}
                    animate={{ scale: isClaiming ? 1.5 : 1 }}
                    exit={{ scale: 0 }}
                    onClick={() => handleClaim(reward.tier)}
                    disabled={isClaiming}
                    className={cn(
                      'px-3 py-1 rounded-md text-xs font-medium transition-all',
                      'bg-purple-500/20 text-purple-400 border border-purple-500/30',
                      'hover:bg-purple-500/30 hover:shadow-[0_0_12px_rgba(168,85,247,0.3)]',
                      isClaiming && 'animate-pulse',
                    )}
                  >
                    {isClaiming ? 'Claiming...' : 'Claim'}
                  </motion.button>
                )}
                {isLocked && (
                  <Lock className="h-4 w-4 text-muted-foreground/40" />
                )}
                {isAvailable && isPremiumTrack && !isPremium && (
                  <Lock className="h-4 w-4 text-purple-400/40" />
                )}
              </AnimatePresence>
            </div>

            {/* Claim animation overlay */}
            <AnimatePresence>
              {isClaiming && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.5, y: 0 }}
                  animate={{ opacity: 1, scale: 1.2, y: -20 }}
                  exit={{ opacity: 0, y: -40 }}
                  className="absolute inset-0 flex items-center justify-center pointer-events-none"
                >
                  <div className="text-lg font-bold text-[#ffd700] pixel-text">
                    +Reward!
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        );
      })}
    </div>
  );
}
