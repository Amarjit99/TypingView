'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { dailyRewardApi } from '@/lib/api';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Calendar, Gift, Star, Zap, ScrollText, Flame,
  Lock, Check, Coins, Gem, Sparkles, ChevronRight,
} from 'lucide-react';
import { toast } from 'sonner';

const rewardIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  GOLD: Coins,
  GEMS: Gem,
  XP: Zap,
  POWER_UP: Sparkles,
  SKIN: Gift,
  XP_BOOST: Zap,
};

const rewardColors: Record<string, string> = {
  GOLD: 'text-orange-400 bg-orange-500/10 border-orange-500/20',
  GEMS: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
  XP: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20',
  POWER_UP: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
  SKIN: 'text-pink-400 bg-pink-500/10 border-pink-500/20',
  XP_BOOST: 'text-green-400 bg-green-500/10 border-green-500/20',
};

export default function RewardsPage() {
  const queryClient = useQueryClient();
  const [claimingDay, setClaimingDay] = useState<number | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);
  const [claimedReward, setClaimedReward] = useState<any>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['daily-rewards'],
    queryFn: () => dailyRewardApi.getCalendar(),
  });

  const claimMutation = useMutation({
    mutationFn: (day: number) => dailyRewardApi.claim(day),
    onSuccess: (res) => {
      const reward = res?.data?.data?.reward || res?.data?.reward;
      setClaimedReward(reward);
      setShowCelebration(true);
      setClaimingDay(null);
      queryClient.invalidateQueries({ queryKey: ['daily-rewards'] });
      setTimeout(() => setShowCelebration(false), 2500);
    },
    onError: (err: any) => {
      setClaimingDay(null);
      toast.error(err?.response?.data?.message || 'Failed to claim reward');
    },
  });

  const claimAllMutation = useMutation({
    mutationFn: () => dailyRewardApi.claimAll(),
    onSuccess: (res) => {
      const count = res?.data?.data?.claimed || 0;
      if (count > 0) {
        toast.success(`Claimed ${count} reward${count > 1 ? 's' : ''}!`);
      } else {
        toast.info('No rewards available to claim');
      }
      queryClient.invalidateQueries({ queryKey: ['daily-rewards'] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to claim all');
    },
  });

  const calendar: any[] = data?.data?.data || data || [];
  const availableCount = calendar.filter((d: any) => d.isAvailable).length;
  const claimedCount = calendar.filter((d: any) => d.isClaimed).length;
  const streak = calendar.filter((d: any) => d.isClaimed).length;

  const handleClaim = (day: number) => {
    setClaimingDay(day);
    claimMutation.mutate(day);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-yellow-500/10 p-2.5 border border-yellow-500/20">
            <Calendar className="h-6 w-6 text-yellow-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Daily Rewards</h1>
            <p className="text-sm text-muted-foreground">Log in daily to claim rewards and build your streak</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 rounded-full bg-orange-500/10 border border-orange-500/20 px-3 py-1.5">
            <Flame className="h-4 w-4 text-orange-400" />
            <span className="text-sm font-bold text-orange-400">{streak}</span>
            <span className="text-xs text-muted-foreground">day streak</span>
          </div>
          {availableCount > 0 && (
            <Button
              size="sm"
              className="bg-gradient-to-r from-yellow-600 to-orange-600 hover:from-yellow-500 hover:to-orange-500 text-white border-0"
              onClick={() => claimAllMutation.mutate()}
              disabled={claimAllMutation.isPending}
            >
              {claimAllMutation.isPending ? 'Claiming...' : `Claim All (${availableCount})`}
            </Button>
          )}
        </div>
      </div>

      <Card className="border-white/5 bg-[#0d0d2b]">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-white flex items-center gap-2">
            <Gift className="h-4 w-4 text-yellow-400" />
            {new Date().toLocaleString('default', { month: 'long' })} Calendar
          </CardTitle>
          <CardDescription className="text-xs">
            {claimedCount}/30 claimed this month
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="grid grid-cols-7 gap-2">
              {Array.from({ length: 30 }).map((_, i) => (
                <Skeleton key={i} className="aspect-square rounded-xl bg-white/5" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-7 gap-2">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                <div key={day} className="text-center text-[10px] text-muted-foreground font-medium py-1">
                  {day}
                </div>
              ))}
              {Array.from({ length: new Date(new Date().getFullYear(), new Date().getMonth(), 1).getDay() }).map((_, i) => (
                <div key={`empty-${i}`} />
              ))}
              {calendar.map((reward: any) => {
                const Icon = rewardIcons[reward.rewardType] || Gift;
                const rewardColor = rewardColors[reward.rewardType] || 'text-muted-foreground bg-white/5';
                const isToday = reward.isCurrent;

                return (
                  <motion.button
                    key={reward.day}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: reward.day * 0.02 }}
                    onClick={() => {
                      if (reward.isAvailable && !claimMutation.isPending) {
                        handleClaim(reward.day);
                      }
                    }}
                    disabled={!reward.isAvailable}
                    className={cn(
                      'relative flex flex-col items-center justify-center aspect-square rounded-xl border transition-all duration-200',
                      reward.isClaimed
                        ? 'border-green-500/20 bg-green-500/5 cursor-default'
                        : reward.isAvailable
                          ? 'border-yellow-500/20 bg-yellow-500/5 cursor-pointer hover:border-yellow-400/40 hover:bg-yellow-500/10 hover:scale-105'
                          : 'border-white/5 bg-white/5 cursor-default opacity-50',
                      isToday && 'ring-2 ring-yellow-400/50',
                      reward.isSpecial && !reward.isClaimed && 'animate-glow',
                    )}
                  >
                    {reward.isSpecial && !reward.isClaimed && (
                      <div className="absolute -top-1 -right-1">
                        <Sparkles className="h-3 w-3 text-yellow-400" />
                      </div>
                    )}
                    {reward.isClaimed ? (
                      <div className="absolute inset-0 flex items-center justify-center bg-green-500/10 rounded-xl">
                        <Check className="h-5 w-5 text-green-400" />
                      </div>
                    ) : (
                      <>
                        <div className={cn('rounded-lg p-1.5 border mb-1', rewardColor)}>
                          <Icon className="h-4 w-4" />
                        </div>
                        <span className="text-[10px] font-medium text-white">{reward.rewardAmount}</span>
                        <span className="text-[8px] text-muted-foreground uppercase mt-0.5">Day {reward.day}</span>
                      </>
                    )}
                    {isToday && !reward.isClaimed && (
                      <div className="absolute -bottom-1 left-1/2 -translate-x-1/2">
                        <div className="w-1 h-1 rounded-full bg-yellow-400" />
                      </div>
                    )}
                    {claimingDay === reward.day && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-xl">
                        <div className="h-5 w-5 border-2 border-yellow-400 border-t-transparent rounded-full animate-spin" />
                      </div>
                    )}
                  </motion.button>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="border-white/5 bg-[#0d0d2b]">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-white flex items-center gap-2">
              <Star className="h-4 w-4 text-yellow-400" /> Special Rewards
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {calendar.filter((r: any) => r.isSpecial).map((reward: any) => (
                <div
                  key={reward.day}
                  className={cn(
                    'flex items-center gap-3 rounded-lg p-3 border',
                    reward.isClaimed
                      ? 'border-green-500/20 bg-green-500/5'
                      : 'border-yellow-500/20 bg-yellow-500/5',
                  )}
                >
                  <div className="rounded-lg p-2 border border-yellow-500/20 bg-yellow-500/10">
                    <Gem className="h-5 w-5 text-yellow-400" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-white">Day {reward.day} - {reward.description}</p>
                    <p className="text-xs text-muted-foreground">
                      {reward.isClaimed ? 'Claimed' : reward.isAvailable ? 'Available now!' : 'Not yet available'}
                    </p>
                  </div>
                  {reward.isClaimed && <Check className="h-4 w-4 text-green-400" />}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="border-white/5 bg-[#0d0d2b]">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-white flex items-center gap-2">
              <Flame className="h-4 w-4 text-orange-400" /> Streak Bonuses
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {[
                { days: 7, reward: '25 Gems', icon: Gem },
                { days: 14, reward: '50 Gems', icon: Gem },
                { days: 21, reward: '100 Gems', icon: Gem },
                { days: 30, reward: '150 Gems + Mystery Skin', icon: Sparkles },
              ].map((bonus) => {
                const Icon = bonus.icon;
                const isUnlocked = streak >= bonus.days;
                return (
                  <div
                    key={bonus.days}
                    className={cn(
                      'flex items-center gap-3 rounded-lg p-3 border',
                      isUnlocked ? 'border-green-500/20 bg-green-500/5' : 'border-white/5',
                    )}
                  >
                    <div className={cn('rounded-lg p-2 border', isUnlocked ? 'border-green-500/20 bg-green-500/10' : 'bg-white/5')}>
                      <Icon className={cn('h-5 w-5', isUnlocked ? 'text-green-400' : 'text-muted-foreground')} />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-white">Day {bonus.days} Streak</p>
                      <p className="text-xs text-muted-foreground">{bonus.reward}</p>
                    </div>
                    {isUnlocked ? (
                      <Check className="h-4 w-4 text-green-400" />
                    ) : (
                      <Lock className="h-4 w-4 text-muted-foreground" />
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      <AnimatePresence>
        {showCelebration && claimedReward && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -50, scale: 0.8 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          >
            <div className="relative rounded-2xl border border-yellow-500/30 bg-gradient-to-br from-[#1a1a0a] to-[#0d0d2b] p-8 text-center max-w-sm w-full mx-4">
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(255,215,0,0.1),transparent_70%)]" />
              <motion.div
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 200 }}
                className="relative inline-flex items-center justify-center w-20 h-20 rounded-full bg-yellow-500/10 border-2 border-yellow-500/30 mb-4"
              >
                <Gift className="h-10 w-10 text-yellow-400" />
              </motion.div>
              <h2 className="text-2xl font-bold text-yellow-400 mb-2">Reward Claimed!</h2>
              <p className="text-muted-foreground mb-4">
                {claimedReward.description || `${claimedReward.amount} ${claimedReward.type}`}
              </p>
              <div className="inline-flex items-center gap-2 rounded-full bg-yellow-500/10 border border-yellow-500/20 px-4 py-2">
                <Zap className="h-4 w-4 text-yellow-400" />
                <span className="text-yellow-400 font-bold">+{claimedReward.amount}</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <style jsx global>{`
        @keyframes glow {
          0%, 100% { box-shadow: 0 0 10px rgba(255,215,0,0.2); }
          50% { box-shadow: 0 0 20px rgba(255,215,0,0.5); }
        }
        .animate-glow { animation: glow 2s ease-in-out infinite; }
      `}</style>
    </div>
  );
}
