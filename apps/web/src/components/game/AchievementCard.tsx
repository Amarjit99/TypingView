'use client';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Zap, Target, Flame, Users, Library, Crown, Sparkles, Award, Lock, CheckCircle, Gem,
} from 'lucide-react';

interface AchievementData {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: string;
  xpReward: number;
  coinReward: number;
  rarity: string;
  currentProgress: number;
  target: number;
  percentage: number;
  unlockedAt: string | null;
  claimedAt: string | null;
  isCompleted: boolean;
}

const categoryIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  SPEED: Zap, ACCURACY: Target, STREAK: Flame,
  SOCIAL: Users, LESSONS: Library, MULTIPLAYER: Crown,
  SPECIAL: Sparkles,
};

const rarityColors: Record<string, { border: string; glow: string; text: string }> = {
  COMMON: { border: 'border-gray-500/30', glow: 'rgba(107,114,128,0.3)', text: 'text-gray-400' },
  UNCOMMON: { border: 'border-green-500/30', glow: 'rgba(34,197,94,0.3)', text: 'text-green-400' },
  RARE: { border: 'border-blue-500/30', glow: 'rgba(59,130,246,0.3)', text: 'text-blue-400' },
  EPIC: { border: 'border-purple-500/30', glow: 'rgba(168,85,247,0.3)', text: 'text-purple-400' },
  LEGENDARY: { border: 'border-orange-500/30', glow: 'rgba(249,115,22,0.3)', text: 'text-orange-400' },
};

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  zap: Zap, target: Target, flame: Flame, users: Users, book: Library,
  crown: Crown, star: Sparkles, trophy: Award, medal: Award,
};

export function AchievementCard({
  achievement,
  onClaim,
  claiming,
}: {
  achievement: AchievementData;
  onClaim?: (id: string) => void;
  claiming?: boolean;
}) {
  const [claimAnim, setClaimAnim] = useState(false);
  const Icon = categoryIcons[achievement.category] || Award;
  const SpecIcon = iconMap[achievement.icon] || Icon;
  const rarity = rarityColors[achievement.rarity] || rarityColors.COMMON;

  const isLocked = !achievement.isCompleted && achievement.currentProgress === 0;
  const isInProgress = !achievement.isCompleted && achievement.currentProgress > 0;
  const isCompleted = achievement.isCompleted && !achievement.claimedAt;
  const isClaimed = achievement.claimedAt !== null;

  const statusLabel = isClaimed ? 'Claimed' : isCompleted ? 'Complete!' : isInProgress ? 'In Progress' : 'Locked';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className={cn(
        'relative rounded-xl border p-4 transition-all duration-300',
        isClaimed && 'border-yellow-500/30 bg-gradient-to-br from-yellow-500/5 via-transparent to-transparent',
        isCompleted && 'border-green-500/30 bg-gradient-to-br from-green-500/5 via-transparent to-transparent shadow-[0_0_20px_rgba(34,197,94,0.1)]',
        isInProgress && 'border-cyan-500/20 bg-gradient-to-br from-cyan-500/5 via-transparent to-transparent shadow-[0_0_15px_rgba(0,200,255,0.08)]',
        isLocked && 'border-white/5 bg-white/[0.02] opacity-60',
        `${rarity.border}`,
      )}
    >
      {claimAnim && (
        <motion.div
          className="absolute inset-0 pointer-events-none z-10 rounded-xl overflow-hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {Array.from({ length: 8 }).map((_, i) => (
            <motion.div
              key={i}
              className="absolute h-2 w-2 rounded-full bg-yellow-400"
              initial={{ x: '50%', y: '50%', opacity: 1 }}
              animate={{
                x: `${30 + Math.random() * 40}%`,
                y: `${-20 + Math.random() * -40}%`,
                opacity: 0,
                scale: 0,
              }}
              transition={{ duration: 0.8, delay: i * 0.05, ease: 'easeOut' }}
            />
          ))}
        </motion.div>
      )}

      <div className="flex items-start justify-between mb-3">
        <div className={cn(
          'flex h-10 w-10 items-center justify-center rounded-lg',
          isClaimed && 'bg-yellow-500/10 text-yellow-400',
          isCompleted && 'bg-green-500/10 text-green-400',
          isInProgress && 'bg-cyan-500/10 text-cyan-400',
          isLocked && 'bg-white/5 text-muted-foreground',
        )}>
          {isLocked ? <Lock className="h-4 w-4" /> : <SpecIcon className="h-5 w-5" />}
        </div>
        <span className={cn(
          'px-2 py-0.5 rounded text-[10px] font-medium',
          isClaimed && 'bg-yellow-500/10 text-yellow-400',
          isCompleted && 'bg-green-500/10 text-green-400',
          isInProgress && 'bg-cyan-500/10 text-cyan-300',
          isLocked && 'bg-white/5 text-muted-foreground',
        )}>
          {statusLabel}
        </span>
      </div>

      <h3 className={cn(
        'text-sm font-semibold mb-1 truncate',
        isLocked && 'text-muted-foreground',
      )}>
        {achievement.name}
      </h3>
      <p className="text-xs text-muted-foreground line-clamp-2 mb-3 min-h-[2rem]">
        {achievement.description}
      </p>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-muted-foreground">Progress</span>
          <span className={cn(
            'font-medium',
            isCompleted || isClaimed ? 'text-green-400' : 'text-cyan-300',
          )}>
            {achievement.percentage}%
          </span>
        </div>
        <div className="relative h-1.5 rounded-full bg-white/5 overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${achievement.percentage}%` }}
            transition={{ duration: 1, ease: 'easeOut', delay: 0.2 }}
            className={cn(
              'absolute inset-y-0 left-0 rounded-full',
              isClaimed && 'bg-gradient-to-r from-yellow-500 to-yellow-400',
              isCompleted && 'bg-gradient-to-r from-green-500 to-green-400',
              isInProgress && 'bg-gradient-to-r from-cyan-500 to-blue-500',
              isLocked && 'bg-white/10',
            )}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
          <span>{Math.round(achievement.currentProgress)} / {achievement.target}</span>
        </div>
      </div>

      <div className="flex items-center gap-2 mt-3">
        <Gem className="h-3 w-3 text-yellow-500" />
        <span className="text-[11px] text-yellow-500 font-medium">+{achievement.coinReward}</span>
        <Sparkles className="h-3 w-3 text-purple-400 ml-1" />
        <span className="text-[11px] text-purple-400 font-medium">+{achievement.xpReward} XP</span>
      </div>

      {isCompleted && onClaim && (
        <Button
          size="sm"
          className="mt-3 w-full h-8 text-xs gap-1.5 bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-400 hover:to-orange-400 text-yellow-950 font-bold shadow-[0_0_12px_rgba(234,179,8,0.3)]"
          onClick={() => {
            setClaimAnim(true);
            onClaim(achievement.id);
            setTimeout(() => setClaimAnim(false), 1000);
          }}
          disabled={claiming}
        >
          <Gem className="h-3.5 w-3.5" />
          {claiming ? 'Claiming...' : 'Claim Reward'}
        </Button>
      )}

      {isClaimed && (
        <div className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-yellow-500/70">
          <CheckCircle className="h-3 w-3" />
          <span>Reward claimed</span>
        </div>
      )}
    </motion.div>
  );
}
