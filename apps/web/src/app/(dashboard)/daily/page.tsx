'use client';
import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { dailyChallengeApi } from '@/lib/api';
import { dailyRewardApi } from '@/lib/api';
import {
  Flame, Gift, Zap, Target, Swords, Clock, CheckCircle, Sparkles,
  Calendar, Trophy, ArrowLeft, Coins, Gem,
} from 'lucide-react';
import Link from 'next/link';
import { useAppSelector } from '@/hooks/useAppSelector';

const challengeIcons: Record<string, React.ElementType> = {
  WPM_TARGET: Zap,
  ACCURACY_TARGET: Target,
  STREAK_TARGET: Flame,
  TOTAL_XP: Sparkles,
  GAME_TYPE: Swords,
};

const challengeColors: Record<string, string> = {
  WPM_TARGET: 'from-cyan-500 to-blue-500',
  ACCURACY_TARGET: 'from-emerald-500 to-teal-500',
  STREAK_TARGET: 'from-orange-500 to-red-500',
  TOTAL_XP: 'from-purple-500 to-pink-500',
  GAME_TYPE: 'from-amber-500 to-yellow-500',
};

const challengeTypeLabels: Record<string, string> = {
  WPM_TARGET: 'Speed',
  ACCURACY_TARGET: 'Accuracy',
  STREAK_TARGET: 'Streak',
  TOTAL_XP: 'Experience',
  GAME_TYPE: 'Games',
};

function getResetCountdown(): string {
  const now = new Date();
  const end = new Date(now);
  end.setHours(24, 0, 0, 0);
  const diff = end.getTime() - now.getTime();
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  const s = Math.floor((diff % 60000) / 1000);
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

const MOCK_DAILY_CHALLENGES = [
  {
    id: 'dc-1',
    type: 'WPM_TARGET',
    description: 'Reach 60 WPM in any typing test',
    xpReward: 150,
    goldReward: 50,
    progress: 60,
    target: 60,
    isCompleted: true,
    isClaimed: false,
  },
  {
    id: 'dc-2',
    type: 'ACCURACY_TARGET',
    description: 'Maintain 95%+ accuracy for 3 consecutive tests',
    xpReward: 250,
    goldReward: 100,
    progress: 2,
    target: 3,
    isCompleted: false,
    isClaimed: false,
  },
  {
    id: 'dc-3',
    type: 'STREAK_TARGET',
    description: 'Complete 5 practice sessions today',
    xpReward: 350,
    goldReward: 150,
    progress: 3,
    target: 5,
    isCompleted: false,
    isClaimed: false,
  },
];

export default function DailyPage() {
  const queryClient = useQueryClient();
  const { user } = useAppSelector((state) => state.auth);
  const [countdown, setCountdown] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['daily-challenges'],
    queryFn: () => dailyChallengeApi.getToday(),
    refetchInterval: 15000,
  });

  const fetchedChallenges: any[] = data?.data?.data || data?.data || [];
  const challenges: any[] = fetchedChallenges.length > 0 ? fetchedChallenges : MOCK_DAILY_CHALLENGES;

  const { data: calendarData } = useQuery({
    queryKey: ['daily-rewards'],
    queryFn: () => dailyRewardApi.getCalendar(),
  });

  const claimMutation = useMutation({
    mutationFn: (challengeId: string) => dailyChallengeApi.claimReward(challengeId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['daily-challenges'] });
      queryClient.invalidateQueries({ queryKey: ['user'] });
    },
  });

  useEffect(() => {
    setCountdown(getResetCountdown());
    const interval = setInterval(() => setCountdown(getResetCountdown()), 1000);
    return () => clearInterval(interval);
  }, []);

  const completed = challenges.filter((c: any) => c.completed || c.isCompleted).length;
  const claimed = challenges.filter((c: any) => c.claimed || c.isClaimed).length;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-4">
        <Link href="/">
          <Button variant="ghost" size="icon" className="shrink-0">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold pixel-text tracking-wider flex items-center gap-3">
            <Calendar className="h-6 w-6 text-cyan-400" />
            Daily Challenges
          </h1>
          <p className="text-muted-foreground text-sm">Complete challenges to earn gold, gems, and XP</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Badge variant="outline" className="text-sm font-mono border-cyan-500/30 text-cyan-400 px-3 py-1.5">
            <Clock className="h-4 w-4 mr-2" />
            {countdown}
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card className="glass">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-cyan-400">{completed}/{challenges.length}</p>
            <p className="text-xs text-muted-foreground mt-1">Completed</p>
          </CardContent>
        </Card>
        <Card className="glass">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-yellow-400">{claimed}</p>
            <p className="text-xs text-muted-foreground mt-1">Rewards Claimed</p>
          </CardContent>
        </Card>
        <Card className="glass">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-orange-400">{user?.streakDays || 0}</p>
            <p className="text-xs text-muted-foreground mt-1">Day Streak</p>
          </CardContent>
        </Card>
      </div>

      <Card className="glass border-t-2 border-t-cyan-500/30">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Trophy className="h-5 w-5 text-yellow-400" />
            Today&apos;s Challenges
          </CardTitle>
          <CardDescription>Complete these before reset to earn rewards</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-full rounded-lg bg-white/5" />
            ))
          ) : challenges.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No challenges available today</p>
          ) : (
            challenges.map((challenge: any) => {
              const Icon = challengeIcons[challenge.type] || Gift;
              const color = challengeColors[challenge.type] || 'from-gray-500 to-gray-600';
              const isComplete = challenge.completed;
              const isClaimed = challenge.claimed;

              return (
                <div
                  key={challenge.id}
                  className={`rounded-xl p-5 transition-all duration-300 ${
                    isComplete ? 'bg-emerald-500/10 border border-emerald-500/20' : 'bg-white/5 border border-white/5'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className={`rounded-xl p-3 bg-gradient-to-br ${color} shrink-0`}>
                      <Icon className="h-6 w-6 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold">{challenge.title}</h3>
                        <Badge variant="outline" className="text-[10px] border-white/10 text-muted-foreground">
                          {challengeTypeLabels[challenge.type] || challenge.type}
                        </Badge>
                        {isComplete && (
                          <Badge variant="outline" className="text-[10px] border-emerald-500/30 text-emerald-400">
                            <CheckCircle className="h-3 w-3 mr-1" /> Complete
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">{challenge.description}</p>
                      <div className="mt-3">
                        <div className="flex items-center justify-between text-sm mb-1">
                          <span className="text-muted-foreground">Progress</span>
                          <span className="font-mono font-medium">{challenge.progress}/{challenge.target}</span>
                        </div>
                        <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-700 ${
                              isComplete ? 'bg-emerald-400' : 'bg-gradient-to-r from-cyan-400 to-blue-500'
                            }`}
                            style={{ width: `${challenge.percentage}%` }}
                          />
                        </div>
                      </div>
                    </div>
                    <div className="shrink-0 text-right space-y-2 min-w-[100px]">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-1.5 justify-end text-sm">
                          <Coins className="h-4 w-4 text-yellow-400" />
                          <span className="font-medium text-yellow-400">+{challenge.rewardGold}</span>
                        </div>
                        <div className="flex items-center gap-1.5 justify-end text-sm">
                          <Gem className="h-4 w-4 text-cyan-400" />
                          <span className="font-medium text-cyan-400">+{challenge.rewardGems}</span>
                        </div>
                        <div className="flex items-center gap-1.5 justify-end text-sm">
                          <Sparkles className="h-4 w-4 text-purple-400" />
                          <span className="font-medium text-purple-400">+{challenge.rewardXp} XP</span>
                        </div>
                      </div>
                      {isComplete && !isClaimed ? (
                        <Button
                          className="w-full bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-400 hover:to-orange-400 text-black font-bold"
                          onClick={() => claimMutation.mutate(challenge.id)}
                          disabled={claimMutation.isPending}
                        >
                          <Gift className="h-4 w-4 mr-1" />
                          Claim
                        </Button>
                      ) : isClaimed ? (
                        <Badge variant="outline" className="border-emerald-500/30 text-emerald-400 py-1.5">
                          <CheckCircle className="h-4 w-4 mr-1" /> Claimed
                        </Badge>
                      ) : (
                        <div className="text-xs text-muted-foreground text-center py-2">
                          {challenge.percentage}% done
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>

      <Card className="glass">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Calendar className="h-5 w-5 text-purple-400" />
            Daily Reward Calendar
          </CardTitle>
          <CardDescription>Log in daily to claim rewards</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
            {Array.from({ length: 30 }, (_, i) => {
              const day = i + 1;
              const reward = calendarData?.data?.data?.find((r: any) => r.day === day);
              const isClaimed = reward?.isClaimed;
              const isAvailable = reward?.isAvailable;
              const isCurrent = reward?.isCurrent;
              const isLocked = reward?.isLocked;

              return (
                <div
                  key={day}
                  className={`aspect-square rounded-lg flex flex-col items-center justify-center text-xs transition-all ${
                    isClaimed
                      ? 'bg-emerald-500/20 border border-emerald-500/30 text-emerald-400'
                      : isAvailable
                      ? 'bg-cyan-500/20 border border-cyan-500/30 text-cyan-400 animate-pulse'
                      : isCurrent
                      ? 'bg-yellow-500/20 border border-yellow-500/30 text-yellow-400'
                      : isLocked
                      ? 'bg-white/5 border border-white/5 text-muted-foreground/50'
                      : 'bg-white/5 border border-white/5 text-muted-foreground'
                  }`}
                >
                  <span className="font-bold">{day}</span>
                  {reward && (
                    <span className="text-[8px] leading-none mt-0.5">
                      {reward.rewardType === 'GOLD' ? '💰' : reward.rewardType === 'GEMS' ? '💎' : '⚡'}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}