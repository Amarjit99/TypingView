'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { bossApi } from '@/lib/api';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import { Skull, Lock, Sword, Trophy, Star, Clock, Shield, Zap, ScrollText } from 'lucide-react';

const difficultyColors: Record<string, string> = {
  EASY: 'from-green-500/20 to-green-500/5 border-green-500/30',
  NORMAL: 'from-blue-500/20 to-blue-500/5 border-blue-500/30',
  HARD: 'from-orange-500/20 to-orange-500/5 border-orange-500/30',
  EXPERT: 'from-red-500/20 to-red-500/5 border-red-500/30',
  MASTER: 'from-purple-500/20 to-purple-500/5 border-purple-500/30',
};

const difficultyStars: Record<string, number> = {
  EASY: 1, NORMAL: 2, HARD: 3, EXPERT: 4, MASTER: 5,
};

const statusConfig: Record<string, { label: string; color: string }> = {
  NEW: { label: 'New', color: 'text-blue-400 border-blue-400/30 bg-blue-500/10' },
  IN_PROGRESS: { label: 'Continue', color: 'text-yellow-400 border-yellow-400/30 bg-yellow-500/10' },
  VICTORY: { label: 'Defeated', color: 'text-green-400 border-green-400/30 bg-green-500/10' },
  DEFEATED: { label: 'Lost', color: 'text-red-400 border-red-400/30 bg-red-500/10' },
};

function BossCardSkeleton() {
  return (
    <div className="rounded-xl border border-white/5 bg-[#0d0d2b] p-5 space-y-4">
      <Skeleton className="h-12 w-12 rounded-lg bg-white/5" />
      <Skeleton className="h-5 w-3/4 bg-white/5" />
      <Skeleton className="h-4 w-full bg-white/5" />
      <Skeleton className="h-4 w-1/2 bg-white/5" />
      <Skeleton className="h-2 w-full bg-white/5" />
    </div>
  );
}

const MOCK_BOSSES_FALLBACK = [
  {
    id: 'boss-1',
    name: 'Cyber Golem 🤖',
    description: 'A massive mechanical guardian powering the outer defenses. Defeat him with raw typing speed!',
    difficulty: 'EASY',
    hp: 1000,
    requiredWpm: 45,
    requiredAccuracy: 90,
    isUnlocked: true,
    battleStatus: 'NEW',
    xpReward: 300,
    goldReward: 150,
  },
  {
    id: 'boss-2',
    name: 'Shadow Phantom 👻',
    description: 'A swift specter that feeds on typing errors. High accuracy is essential to pierce its armor.',
    difficulty: 'NORMAL',
    hp: 2500,
    requiredWpm: 60,
    requiredAccuracy: 95,
    isUnlocked: true,
    battleStatus: 'NEW',
    xpReward: 600,
    goldReward: 300,
  },
  {
    id: 'boss-3',
    name: 'Neon Overlord 👑',
    description: 'The ruler of the digital metropolis. Requires 80+ WPM to break through its energy shields!',
    difficulty: 'HARD',
    hp: 5000,
    requiredWpm: 80,
    requiredAccuracy: 96,
    isUnlocked: false,
    battleStatus: 'NEW',
    xpReward: 1200,
    goldReward: 700,
  },
  {
    id: 'boss-4',
    name: 'Chronos Time Weaver ⏳',
    description: 'Manipulates time itself. Type flawlessly before the countdown reaches zero!',
    difficulty: 'EXPERT',
    hp: 8000,
    requiredWpm: 95,
    requiredAccuracy: 98,
    isUnlocked: false,
    battleStatus: 'NEW',
    xpReward: 2500,
    goldReward: 1500,
  },
  {
    id: 'boss-5',
    name: 'Archon of Chaos 🐲',
    description: 'The supreme typing calamity. Only legendary typists above 110 WPM can survive this trial.',
    difficulty: 'MASTER',
    hp: 15000,
    requiredWpm: 110,
    requiredAccuracy: 99,
    isUnlocked: false,
    battleStatus: 'NEW',
    xpReward: 5000,
    goldReward: 3000,
  },
];

export default function BossesPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['bosses'],
    queryFn: () => bossApi.list(),
  });

  const fetchedBosses: any[] = data?.data?.data || [];
  const bosses: any[] = fetchedBosses.length > 0 ? fetchedBosses : MOCK_BOSSES_FALLBACK;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex items-center gap-3">
        <div className="rounded-lg bg-red-500/10 p-2.5 border border-red-500/20">
          <Skull className="h-6 w-6 text-red-400" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white">Boss Battles</h1>
          <p className="text-sm text-muted-foreground">Defeat typing bosses to earn rare rewards</p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {isLoading
          ? Array.from({ length: 6 }).map((_, i) => <BossCardSkeleton key={i} />)
          : bosses.map((boss: any, i: number) => {
              const stars = difficultyStars[boss.difficulty] || 2;
              const status = statusConfig[boss.battleStatus] || statusConfig.NEW;
              const hpPercent = boss.currentBattle
                ? (boss.currentBattle.hpRemaining / boss.hp) * 100
                : 100;

              return (
                <motion.div
                  key={boss.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.08 }}
                >
                  <Link href={`/bosses/${boss.id}`} className="block">
                    <div
                      className={cn(
                        'group relative overflow-hidden rounded-xl border p-5 transition-all duration-300 hover:scale-[1.02]',
                        boss.isUnlocked
                          ? 'bg-[#0d0d2b] border-white/5 hover:border-red-500/30 hover:shadow-[0_0_30px_rgba(255,50,50,0.1)]'
                          : 'bg-[#0d0d2b]/50 border-white/5 opacity-60',
                      )}
                    >
                      <div className="absolute -right-8 -top-8 h-24 w-24 opacity-[0.04]">
                        <Skull className="h-full w-full" />
                      </div>

                      <div className="flex items-start justify-between mb-3">
                        <div
                          className={cn(
                            'rounded-lg p-2.5 border',
                            boss.isUnlocked
                              ? 'bg-red-500/10 border-red-500/20'
                              : 'bg-white/5 border-white/10',
                          )}
                        >
                          <Skull className={cn('h-6 w-6', boss.isUnlocked ? 'text-red-400' : 'text-muted-foreground')} />
                        </div>
                        <div className={cn('rounded-full px-2.5 py-0.5 text-[10px] font-medium border', status.color)}>
                          {status.label}
                        </div>
                      </div>

                      <h3 className="text-lg font-bold text-white mb-0.5">{boss.name}</h3>
                      <p className="text-xs text-muted-foreground mb-2 italic">"{boss.title}"</p>

                      <div className="flex items-center gap-2 mb-3">
                        <div className="flex gap-0.5">
                          {Array.from({ length: 5 }).map((_, s) => (
                            <Star
                              key={s}
                              className={cn(
                                'h-3 w-3',
                                s < stars ? 'text-yellow-400 fill-yellow-400' : 'text-muted-foreground/30',
                              )}
                            />
                          ))}
                        </div>
                        <span className="text-[10px] text-muted-foreground">{boss.difficulty}</span>
                      </div>

                      {!boss.isUnlocked && (
                        <div className="flex items-center gap-1.5 rounded-lg bg-white/5 px-3 py-2 mb-3">
                          <Lock className="h-3.5 w-3.5 text-muted-foreground" />
                          <span className="text-xs text-muted-foreground">Unlocks at Level {boss.unlockLevel}</span>
                        </div>
                      )}

                      {boss.currentBattle && (
                        <div className="space-y-1.5 mb-3">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-muted-foreground">Boss HP</span>
                            <span className="font-mono text-yellow-400">{boss.currentBattle.hpRemaining}/{boss.hp}</span>
                          </div>
                          <div className="h-2 rounded-full bg-white/5 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-red-500 to-orange-400 transition-all duration-500"
                              style={{ width: `${hpPercent}%` }}
                            />
                          </div>
                        </div>
                      )}

                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          <span>{boss.timeLimit}s</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Sword className="h-3 w-3" />
                          <span>{boss.attack} ATK</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Shield className="h-3 w-3" />
                          <span>{boss.hp} HP</span>
                        </div>
                      </div>

                      <div className="mt-3 pt-3 border-t border-white/5">
                        <div className="flex items-center gap-2 text-xs">
                          <Zap className="h-3.5 w-3.5 text-yellow-400" />
                          <span className="text-yellow-400/80">{boss.rewardXp} XP</span>
                          <span className="text-muted-foreground">·</span>
                          <Trophy className="h-3.5 w-3.5 text-orange-400" />
                          <span className="text-orange-400/80">{boss.rewardGold} Gold</span>
                          <span className="text-muted-foreground">·</span>
                          <ScrollText className="h-3.5 w-3.5 text-purple-400" />
                          <span className="text-purple-400/80">{boss.rewardGems} Gems</span>
                        </div>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
      </div>
    </div>
  );
}
