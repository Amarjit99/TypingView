'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { battlePassApi } from '@/lib/api';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import { BattlePassTrack, BattlePassReward } from '@/components/game/BattlePassTrack';
import { SeasonCountdown } from '@/components/game/SeasonCountdown';
import { XpProgressBar } from '@/components/game/XpProgressBar';
import {
  Crown, Shield, Trophy, Lock, Sparkles, ChevronRight, Users,
} from 'lucide-react';

const MOCK_SEASON_FALLBACK = {
  id: 'season-1',
  name: 'Season 1: Neon Genesis ⚡',
  description: 'Unlock 50 tiers of futuristic typing avatars, sound effects, and profile badges!',
  startDate: new Date(Date.now() - 7 * 86400000).toISOString(),
  endDate: new Date(Date.now() + 30 * 86400000).toISOString(),
  freeRewards: [
    { tier: 1, type: 'XP', amount: 500, title: '500 XP Boost', icon: 'Zap' },
    { tier: 2, type: 'GOLD', amount: 200, title: '200 Gold', icon: 'Coins' },
    { tier: 3, type: 'TITLE', amount: 1, title: 'Novice Typist Title', icon: 'Crown' },
    { tier: 4, type: 'AVATAR', amount: 1, title: 'Cyber Runner Frame', icon: 'User' },
    { tier: 5, type: 'THEME', amount: 1, title: 'Neon Matrix Theme', icon: 'Sparkles' },
  ],
  premiumRewards: [
    { tier: 1, type: 'AVATAR', amount: 1, title: 'Golden Mechanical Keyboard', icon: 'Crown' },
    { tier: 2, type: 'GOLD', amount: 1000, title: '1,000 Gold', icon: 'Coins' },
    { tier: 3, type: 'EFFECT', amount: 1, title: 'Laser Particle Keystrokes', icon: 'Zap' },
    { tier: 4, type: 'TITLE', amount: 1, title: 'Grandmaster Typist Title', icon: 'Trophy' },
    { tier: 5, type: 'SKIN', amount: 1, title: 'Cyber Dragon Avatar', icon: 'Shield' },
  ],
};

const MOCK_PROGRESS_FALLBACK = {
  tier: 3,
  xp: 450,
  xpForNextTier: 1000,
  isPremium: false,
  claimedTiers: [1, 2],
};

export default function BattlePassPage() {
  const queryClient = useQueryClient();
  const [showPremiumModal, setShowPremiumModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'free' | 'premium'>('free');

  const { data: seasonData, isLoading: seasonLoading } = useQuery({
    queryKey: ['battle-pass-season'],
    queryFn: () => battlePassApi.getSeason(),
  });

  const { data: progressData, isLoading: progressLoading } = useQuery({
    queryKey: ['battle-pass-progress'],
    queryFn: () => battlePassApi.getMyProgress(),
  });

  const { data: leaderboardData } = useQuery({
    queryKey: ['battle-pass-leaderboard'],
    queryFn: () => battlePassApi.getLeaderboard({ limit: 10 }),
  });

  const claimMutation = useMutation({
    mutationFn: (tier: number) => battlePassApi.claimReward(tier),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['battle-pass-progress'] });
    },
  });

  const premiumMutation = useMutation({
    mutationFn: () => battlePassApi.purchasePremium(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['battle-pass-progress'] });
      setShowPremiumModal(false);
    },
  });

  const fetchedSeason: any = seasonData?.data?.data || seasonData?.data;
  const season: any = fetchedSeason || MOCK_SEASON_FALLBACK;
  const fetchedProgress: any = progressData?.data?.data || progressData?.data;
  const progress: any = fetchedProgress || MOCK_PROGRESS_FALLBACK;
  const leaderboard: any[] = leaderboardData?.data?.data || leaderboardData?.data || [];

  const isLoading = false;

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <Skeleton className="h-32 w-full bg-white/5 rounded-xl" />
        <div className="grid grid-cols-2 gap-4">
          <Skeleton className="h-96 bg-white/5 rounded-xl" />
          <Skeleton className="h-96 bg-white/5 rounded-xl" />
        </div>
      </div>
    );
  }

  if (!season) {
    return (
      <div className="mx-auto max-w-6xl flex items-center justify-center min-h-[60vh]">
        <div className="text-center space-y-3">
          <Crown className="h-12 w-12 text-muted-foreground mx-auto" />
          <p className="text-lg text-muted-foreground">No active battle pass season</p>
          <p className="text-sm text-muted-foreground/60">Check back later for the next season!</p>
        </div>
      </div>
    );
  }

  const freeRewards: BattlePassReward[] = (season.freeRewards as any[]) || [];
  const premiumRewards: BattlePassReward[] = (season.premiumRewards as any[]) || [];
  const claimedTiers: number[] = (progress?.claimedTiers as number[]) || [];
  const currentTier = progress?.tier || 1;
  const currentXp = progress?.xp || 0;
  const isPremium = progress?.isPremium || false;
  const totalClaimedFree = claimedTiers.filter((t) => freeRewards.some((r) => r.tier === t)).length;
  const totalClaimedPremium = claimedTiers.filter((t) => premiumRewards.some((r) => r.tier === t)).length;

  const handleClaim = (tier: number) => {
    claimMutation.mutate(tier);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Season Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-2xl border border-white/5 bg-gradient-to-br from-[#0a0a2e] via-[#0d0d3b] to-[#1a0a3e] p-6"
      >
        <div className="absolute -right-10 -top-10 h-40 w-40 opacity-[0.06]">
          <Crown className="h-full w-full text-[#ffd700]" />
        </div>
        <div className="absolute -left-5 -bottom-5 h-32 w-32 opacity-[0.04]">
          <Shield className="h-full w-full text-[#00d4ff]" />
        </div>

        <div className="relative flex items-start justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-[#ffd700]/10 p-2 border border-[#ffd700]/20">
                <Crown className="h-5 w-5 text-[#ffd700]" />
              </div>
              <span className="pixel-text text-[10px] text-[#ffd700] tracking-wider">SEASON {season.name}</span>
            </div>
            <h1 className="text-2xl font-bold text-white">{season.name}</h1>
            <p className="text-sm text-muted-foreground max-w-md">{season.description}</p>

            <div className="flex items-center gap-4 pt-1">
              <SeasonCountdown endDate={season.endDate} />
              <div className="h-6 w-px bg-white/10" />
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className="font-mono text-[#00d4ff]">Tier {currentTier}</span>
                <span>/ {season.tierCount}</span>
              </div>
            </div>
          </div>

          {!isPremium && (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowPremiumModal(true)}
              className={cn(
                'flex items-center gap-2 rounded-xl px-5 py-3',
                'bg-gradient-to-r from-purple-600 to-pink-600 text-white font-medium text-sm',
                'shadow-[0_0_20px_rgba(168,85,247,0.3)] hover:shadow-[0_0_30px_rgba(168,85,247,0.5)]',
                'transition-all duration-300',
              )}
            >
              <Sparkles className="h-4 w-4" />
              <span>Buy Premium</span>
              <span className="text-xs opacity-80">{season.priceGems}💎</span>
            </motion.button>
          )}

          {isPremium && (
            <div className="flex items-center gap-2 rounded-xl px-4 py-2 bg-purple-500/10 border border-purple-500/20">
              <Sparkles className="h-4 w-4 text-purple-400" />
              <span className="text-sm font-medium text-purple-400">Premium Active</span>
            </div>
          )}
        </div>

        {/* XP Progress */}
        <div className="relative mt-5">
          <XpProgressBar currentXp={currentXp} xpPerTier={100} />
        </div>
      </motion.div>

      {/* Track Tabs */}
      <div className="flex items-center gap-1 rounded-xl bg-white/[0.03] border border-white/5 p-1">
        <button
          onClick={() => setActiveTab('free')}
          className={cn(
            'flex-1 flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium transition-all',
            activeTab === 'free'
              ? 'bg-[#00d4ff]/10 text-[#00d4ff] border border-[#00d4ff]/20'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          <Shield className="h-4 w-4" />
          Free Track
          <span className="text-xs opacity-60">({totalClaimedFree}/{freeRewards.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('premium')}
          className={cn(
            'flex-1 flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium transition-all',
            activeTab === 'premium'
              ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          <Sparkles className="h-4 w-4" />
          Premium Track
          {!isPremium && <Lock className="h-3 w-3" />}
          {isPremium && <span className="text-xs opacity-60">({totalClaimedPremium}/{premiumRewards.length})</span>}
        </button>
      </div>

      {/* Rewards Track */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="rounded-2xl border border-white/5 bg-[#0a0a1a] p-5"
      >
        {activeTab === 'free' ? (
          <BattlePassTrack
            rewards={freeRewards}
            currentTier={currentTier}
            claimedTiers={claimedTiers}
            isPremium={isPremium}
            isPremiumTrack={false}
            onClaim={handleClaim}
          />
        ) : (
          <BattlePassTrack
            rewards={premiumRewards}
            currentTier={currentTier}
            claimedTiers={claimedTiers}
            isPremium={isPremium}
            isPremiumTrack={true}
            onClaim={handleClaim}
          />
        )}
      </motion.div>

      {/* Leaderboard */}
      {leaderboard.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-white/5 bg-[#0a0a1a] p-5"
        >
          <div className="flex items-center gap-2 mb-4">
            <Trophy className="h-5 w-5 text-[#ffd700]" />
            <h2 className="text-lg font-bold text-white">Leaderboard</h2>
          </div>

          <div className="space-y-1">
            {leaderboard.map((entry: any, i: number) => (
              <div
                key={entry.userId}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 transition-colors',
                  i < 3 ? 'bg-white/[0.03]' : 'hover:bg-white/[0.02]',
                )}
              >
                <div className={cn(
                  'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold',
                  i === 0 && 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30',
                  i === 1 && 'bg-gray-300/20 text-gray-300 border border-gray-300/30',
                  i === 2 && 'bg-orange-500/20 text-orange-400 border border-orange-500/30',
                  i > 2 && 'bg-white/5 text-muted-foreground border border-white/10',
                )}>
                  {entry.rank}
                </div>

                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#00d4ff] to-[#7c3aed] flex items-center justify-center text-xs font-bold shrink-0">
                  {(entry.displayName || entry.username || '?')[0].toUpperCase()}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">
                    {entry.displayName || entry.username}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {entry.isPremium && (
                    <Sparkles className="h-3.5 w-3.5 text-purple-400" />
                  )}
                  <div className="text-right">
                    <p className="text-sm font-bold text-[#00d4ff]">Tier {entry.tier}</p>
                    <p className="text-[10px] text-muted-foreground">{entry.xp} XP</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Premium Purchase Modal */}
      <AnimatePresence>
        {showPremiumModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
            onClick={() => setShowPremiumModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl border border-purple-500/20 bg-[#0a0a2e] p-6 shadow-[0_0_60px_rgba(168,85,247,0.15)]"
            >
              <div className="text-center space-y-4">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 border border-purple-500/30">
                  <Sparkles className="h-8 w-8 text-purple-400" />
                </div>

                <div>
                  <h3 className="text-xl font-bold text-white">Upgrade to Premium</h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    Unlock exclusive premium rewards along with the free track!
                  </p>
                </div>

                <div className="rounded-xl bg-purple-500/5 border border-purple-500/10 p-4 space-y-2">
                  <div className="flex items-center gap-2 text-sm text-purple-300">
                    <ChevronRight className="h-4 w-4" />
                    <span>Premium rewards at every tier</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-purple-300">
                    <ChevronRight className="h-4 w-4" />
                    <span>Rare skins and exclusive items</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-purple-300">
                    <ChevronRight className="h-4 w-4" />
                    <span>Legendary skin at Tier 50</span>
                  </div>
                </div>

                <div className="text-2xl font-bold text-white">
                  {season.priceGems} <span className="text-lg text-[#00d4ff]">💎</span>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => setShowPremiumModal(false)}
                    className="flex-1 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-muted-foreground hover:bg-white/10 transition-colors"
                  >
                    Cancel
                  </button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => premiumMutation.mutate()}
                    disabled={premiumMutation.isPending}
                    className={cn(
                      'flex-1 rounded-xl px-4 py-2.5 text-sm font-bold text-white transition-all',
                      'bg-gradient-to-r from-purple-600 to-pink-600',
                      'hover:shadow-[0_0_20px_rgba(168,85,247,0.4)]',
                      premiumMutation.isPending && 'opacity-50 cursor-not-allowed',
                    )}
                  >
                    {premiumMutation.isPending ? 'Purchasing...' : 'Purchase'}
                  </motion.button>
                </div>

                {premiumMutation.isError && (
                  <p className="text-xs text-red-400">
                    {(premiumMutation.error as any)?.response?.data?.message || 'Purchase failed'}
                  </p>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
