'use client';

import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { achievementApi } from '@/lib/api';
import { TrophyCategoryTabs } from '@/components/game/TrophyCategoryTabs';
import { AchievementCard } from '@/components/game/AchievementCard';
import { cn } from '@/lib/utils';
import {
  Trophy, Gem, Sparkles, CheckCircle, Lock,
} from 'lucide-react';
import { toast } from 'sonner';

interface AchievementProgress {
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

function LoadingGrid() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
      {Array.from({ length: 8 }).map((_, i) => (
        <Skeleton key={i} className="h-52 rounded-xl" />
      ))}
    </div>
  );
}

function EmptyCategory({ category }: { category: string | null }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <Lock className="h-12 w-12 text-muted-foreground/20 mb-3" />
      <h3 className="text-sm font-semibold text-muted-foreground">No achievements here</h3>
      <p className="text-xs text-muted-foreground/60 mt-1 max-w-xs">
        {category
          ? `Complete typing challenges in the ${category.toLowerCase()} category to earn these trophies.`
          : 'Complete typing challenges to earn trophies and rewards.'}
      </p>
    </div>
  );
}

export default function TrophiesPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['achievements', 'progress'],
    queryFn: () => achievementApi.getProgress(),
  });

  const { data: statsData } = useQuery({
    queryKey: ['achievements', 'stats'],
    queryFn: () => achievementApi.getStats(),
  });

  const achievements: AchievementProgress[] = data?.data?.data ?? data?.data ?? [];
  const stats = statsData?.data?.data ?? statsData?.data ?? {};
  const unlocked = stats.unlocked ?? achievements.filter((a) => a.isCompleted).length;
  const total = stats.total ?? achievements.length;
  const percentage = stats.percentage ?? (total > 0 ? Math.round((unlocked / total) * 100) : 0);

  const claimMutation = useMutation({
    mutationFn: (id: string) => achievementApi.claim(id),
    onSuccess: (res: any) => {
      const d = res?.data?.data ?? res?.data ?? {};
      toast.success(`Claimed! +${d.xpAwarded} XP & +${d.coinsAwarded} gold`);
      queryClient.invalidateQueries({ queryKey: ['achievements'] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to claim reward');
    },
  });

  const filtered = useMemo(() => {
    if (!activeTab) return achievements;
    return achievements.filter((a) => a.category === activeTab);
  }, [achievements, activeTab]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const a of achievements) {
      counts[a.category] = (counts[a.category] || 0) + 1;
    }
    return counts;
  }, [achievements]);

  const tabs = useMemo(() => [
    { id: null as string | null, label: 'All', icon: Trophy, count: achievements.length },
    ...['SPEED', 'ACCURACY', 'STREAK', 'SOCIAL', 'LESSONS', 'MULTIPLAYER', 'SPECIAL'].map((cat) => ({
      id: cat,
      label: cat.charAt(0) + cat.slice(1).toLowerCase(),
      icon: Trophy,
      count: categoryCounts[cat] || 0,
    })),
  ], [achievements.length, categoryCounts]);

  const totalRewards = achievements
    .filter((a) => a.claimedAt)
    .reduce((sum, a) => sum + a.coinReward + a.xpReward, 0);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Trophy className="h-6 w-6 text-yellow-500" /> Trophy Cabinet
          </h1>
          <p className="text-sm text-muted-foreground">
            Complete challenges to earn trophies and rewards
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 rounded-lg bg-yellow-500/10 px-3 py-2 border border-yellow-500/20">
            <Trophy className="h-4 w-4 text-yellow-500" />
            <span className="text-sm font-bold text-yellow-500">{percentage}%</span>
            <span className="text-xs text-muted-foreground">({unlocked}/{total})</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-lg bg-purple-500/10 px-3 py-2 border border-purple-500/20">
            <Gem className="h-4 w-4 text-purple-400" />
            <span className="text-sm font-bold text-purple-400">{totalRewards}</span>
            <span className="text-xs text-muted-foreground">earned</span>
          </div>
        </div>
      </div>

      <Card className="bg-white/[0.02] border-white/5">
        <CardContent className="p-4">
          <TrophyCategoryTabs
            activeTab={activeTab}
            onTabChange={setActiveTab}
            tabs={tabs}
          />
        </CardContent>
      </Card>

      {isLoading ? (
        <LoadingGrid />
      ) : filtered.length === 0 ? (
        <EmptyCategory category={activeTab} />
      ) : (
        <motion.div layout className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {filtered.map((achievement) => (
            <AchievementCard
              key={achievement.id}
              achievement={achievement}
              onClaim={(id) => claimMutation.mutate(id)}
              claiming={claimMutation.isPending}
            />
          ))}
        </motion.div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatsCard icon={Trophy} label="Unlocked" value={`${unlocked}/${total}`} color="text-yellow-500" />
        <StatsCard icon={CheckCircle} label="Completion" value={`${percentage}%`} color="text-green-400" />
        <StatsCard icon={Gem} label="Rewards Earned" value={`${totalRewards}`} color="text-purple-400" />
        <StatsCard icon={Sparkles} label="Remaining" value={`${total - unlocked}`} color="text-cyan-400" />
      </div>
    </div>
  );
}

function StatsCard({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  color: string;
}) {
  return (
    <Card className="bg-white/[0.02] border-white/5">
      <CardContent className="p-4 flex items-center gap-3">
        <div className={cn('flex h-10 w-10 items-center justify-center rounded-lg bg-white/5', color)}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-[11px] text-muted-foreground">{label}</p>
          <p className={cn('text-lg font-bold', color)}>{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}
