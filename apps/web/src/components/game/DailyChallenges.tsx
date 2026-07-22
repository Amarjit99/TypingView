'use client';
import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { dailyChallengeApi } from '@/lib/api';
import { Flame, Gift, Zap, Target, Swords, Clock, CheckCircle, Sparkles } from 'lucide-react';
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

function getResetCountdown(): string {
  const now = new Date();
  const end = new Date(now);
  end.setHours(24, 0, 0, 0);
  const diff = end.getTime() - now.getTime();
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  return `${h}h ${m.toString().padStart(2, '0')}m`;
}

export function DailyChallenges() {
  const queryClient = useQueryClient();
  const { user } = useAppSelector((state) => state.auth);
  const [countdown, setCountdown] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['daily-challenges'],
    queryFn: () => dailyChallengeApi.getToday(),
    refetchInterval: 30000,
  });

  const claimMutation = useMutation({
    mutationFn: (challengeId: string) => dailyChallengeApi.claimReward(challengeId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['daily-challenges'] }),
  });

  useEffect(() => {
    setCountdown(getResetCountdown());
    const interval = setInterval(() => setCountdown(getResetCountdown()), 60000);
    return () => clearInterval(interval);
  }, []);

  const challenges = data?.data?.data || [];
  const completed = challenges.filter((c: any) => c.completed).length;

  return (
    <Card className="glass border-t-2 border-t-cyan-500/30">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2 pixel-text tracking-wider">
            <Flame className="h-5 w-5 text-orange-500" />
            Daily Challenges
          </CardTitle>
          <div className="flex items-center gap-3">
            <Badge variant="outline" className="text-xs font-mono border-cyan-500/30 text-cyan-400">
              <Clock className="h-3 w-3 mr-1" />
              {countdown}
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-lg bg-white/5" />
          ))
        ) : challenges.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">No challenges today</p>
        ) : (
          challenges.map((challenge: any) => {
            const Icon = challengeIcons[challenge.type] || Gift;
            const color = challengeColors[challenge.type] || 'from-gray-500 to-gray-600';
            const isComplete = challenge.completed;
            const isClaimed = challenge.claimed;

            return (
              <div
                key={challenge.id}
                className={`rounded-lg p-3 transition-all duration-300 ${
                  isComplete ? 'bg-emerald-500/10 border border-emerald-500/20' : 'bg-white/5 border border-white/5 hover:bg-white/[0.07]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`rounded-lg p-2 bg-gradient-to-br ${color} shrink-0`}>
                    <Icon className="h-4 w-4 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium truncate">{challenge.title}</p>
                      {isComplete && <CheckCircle className="h-4 w-4 text-emerald-400 shrink-0" />}
                    </div>
                    <p className="text-xs text-muted-foreground truncate">{challenge.description}</p>
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            isComplete ? 'bg-emerald-400' : 'bg-gradient-to-r from-cyan-400 to-blue-500'
                          }`}
                          style={{ width: `${challenge.percentage}%` }}
                        />
                      </div>
                      <span className="text-xs font-mono text-muted-foreground shrink-0">
                        {challenge.progress}/{challenge.target}
                      </span>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="flex items-center gap-1 justify-end">
                      <span className="text-xs text-yellow-400 font-medium">{challenge.rewardGold}</span>
                      <span className="text-xs text-cyan-400 font-medium">{challenge.rewardGems}</span>
                    </div>
                    {isComplete && !isClaimed ? (
                      <Button
                        size="sm"
                        className="mt-1 h-7 text-xs bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-400 hover:to-orange-400 text-black font-bold"
                        onClick={() => claimMutation.mutate(challenge.id)}
                        disabled={claimMutation.isPending}
                      >
                        <Gift className="h-3 w-3 mr-1" />
                        Claim
                      </Button>
                    ) : isClaimed ? (
                      <Badge variant="outline" className="mt-1 text-[10px] border-emerald-500/30 text-emerald-400">
                        Claimed
                      </Badge>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div className="flex items-center justify-between pt-2 text-xs text-muted-foreground border-t border-white/5">
          <span>{completed}/{challenges.length} completed</span>
          <span>Resets in {countdown}</span>
        </div>
      </CardContent>
    </Card>
  );
}