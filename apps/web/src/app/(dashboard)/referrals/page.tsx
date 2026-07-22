'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { referralApi } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import {
  UserPlus, Gift, Coins, Copy, Share2, Send,
  MessageSquareShare, MessageCircle, Lock, CheckCircle2,
  Users, Target, Crown,
} from 'lucide-react';

const rarityColors: Record<string, string> = {
  gray: 'from-gray-500 to-gray-600',
  green: 'from-green-500 to-emerald-600',
  blue: 'from-blue-500 to-indigo-600',
  purple: 'from-purple-500 to-violet-600',
  gold: 'from-yellow-500 to-orange-600',
};

function SkeletonPage() {
  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <Skeleton className="h-36 w-full rounded-xl" />
      <div className="grid grid-cols-3 gap-3">
        {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
      </div>
      <Skeleton className="h-48 w-full rounded-xl" />
      <Skeleton className="h-64 w-full rounded-xl" />
    </div>
  );
}

export default function ReferralsPage() {
  const queryClient = useQueryClient();
  const [copied, setCopied] = useState(false);

  const { data: statsData, isLoading } = useQuery({
    queryKey: ['referral-stats'],
    queryFn: () => referralApi.getStats(),
  });

  const stats = statsData?.data;

  const claimMutation = useMutation({
    mutationFn: (rewardId: string) => referralApi.claimReward(rewardId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['referral-stats'] });
    },
  });

  const handleCopyLink = async () => {
    if (!stats?.referralCode) return;
    const link = `typequest.app/ref/${stats.referralCode}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const textArea = document.createElement('textarea');
      textArea.value = link;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleShare = async () => {
    if (!stats?.referralCode) return;
    const link = `typequest.app/ref/${stats.referralCode}`;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'Join me on TypeQuest!',
          text: 'Improve your typing skills with fun games and challenges!',
          url: `https://${link}`,
        });
      } catch {}
    }
  };

  const referralLink = stats?.referralCode ? `typequest.app/ref/${stats.referralCode}` : '';
  const referredUsers = stats?.referredUsers || [];
  const milestones = stats?.milestones || [];
  const totalReferred = stats?.totalReferred || 0;

  if (isLoading) return <SkeletonPage />;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6 max-w-4xl mx-auto pb-8">
      <div className="flex items-center gap-2">
        <Send className="h-5 w-5 text-[#00d4ff]" />
        <h1 className="text-xl font-bold">Invite Friends</h1>
      </div>

      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="game-border bg-gd-card overflow-hidden">
          <div className="h-1 bg-gradient-to-r from-[#00d4ff] via-[#7c3aed] to-[#ffd700]" />
          <CardContent className="p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#00d4ff]/10">
                <Share2 className="h-5 w-5 text-[#00d4ff]" />
              </div>
              <div>
                <p className="text-sm font-medium">Your Referral Link</p>
                <p className="text-xs text-muted-foreground">Share this link with friends. They get 50 coins!</p>
              </div>
            </div>

            <div className="flex items-center gap-2 p-3 rounded-lg bg-white/5 border border-white/10">
              <code className="flex-1 text-sm font-mono text-[#00d4ff] truncate">
                {referralLink || 'Loading...'}
              </code>
              <Button
                variant="outline"
                size="sm"
                className="shrink-0 border-white/10 hover:bg-white/10"
                onClick={handleCopyLink}
              >
                {copied ? (
                  <><CheckCircle2 className="h-3.5 w-3.5 text-green-400 mr-1" /> Copied</>
                ) : (
                  <><Copy className="h-3.5 w-3.5 mr-1" /> Copy Link</>
                )}
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="shrink-0 border-white/10 hover:bg-white/10"
                onClick={handleShare}
              >
                <Share2 className="h-3.5 w-3.5 mr-1" /> Share
              </Button>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                className="border-[#25D366]/30 hover:bg-[#25D366]/10 text-[#25D366]"
                onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(`Join me on TypeQuest! ${referralLink}`)}`, '_blank')}
              >
                <MessageCircle className="h-3.5 w-3.5 mr-1" /> WhatsApp
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="border-[#1DA1F2]/30 hover:bg-[#1DA1F2]/10 text-[#1DA1F2]"
                onClick={() => window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(`Join me on TypeQuest! ${referralLink}`)}`, '_blank')}
              >
                <MessageSquareShare className="h-3.5 w-3.5 mr-1" /> Twitter
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="border-white/10 hover:bg-white/10"
                onClick={handleCopyLink}
              >
                <Copy className="h-3.5 w-3.5 mr-1" /> Copy Link
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Card className="game-border bg-gd-card">
            <CardContent className="p-4 lg:p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Friends Joined</p>
                  <p className="text-2xl font-bold font-mono mt-1">{totalReferred}</p>
                </div>
                <div className="rounded-lg p-2.5 bg-gradient-to-br from-cyan-500 to-blue-500 shadow-lg">
                  <Users className="h-4 w-4 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="game-border bg-gd-card">
            <CardContent className="p-4 lg:p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Gold Earned</p>
                  <p className="text-2xl font-bold font-mono mt-1">
                    {stats?.rewards?.reduce((s: number, r: any) => s + (r.claimedAt ? r.gold : 0), 0) || 0}
                  </p>
                </div>
                <div className="rounded-lg p-2.5 bg-gradient-to-br from-yellow-500 to-orange-500 shadow-lg">
                  <Coins className="h-4 w-4 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="game-border bg-gd-card">
            <CardContent className="p-4 lg:p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Rewards Claimed</p>
                  <p className="text-2xl font-bold font-mono mt-1">
                    {stats?.rewards?.filter((r: any) => r.claimedAt).length || 0}
                  </p>
                </div>
                <div className="rounded-lg p-2.5 bg-gradient-to-br from-purple-500 to-violet-500 shadow-lg">
                  <Gift className="h-4 w-4 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <Card className="game-border bg-gd-card">
          <CardHeader className="pb-2 border-b border-white/5">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Target className="h-4 w-4 text-[#ffd700]" />
              Milestones
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-3">
            {milestones.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <Crown className="h-10 w-10 text-muted-foreground/40 mb-2" />
                <p className="text-sm font-medium">No milestones available</p>
                <p className="text-xs text-muted-foreground">Invite friends to unlock rewards</p>
              </div>
            ) : (
              milestones.map((m: any, i: number) => {
                const progress = Math.min((totalReferred / m.required) * 100, 100);
                const isClaimable = totalReferred >= m.required && !m.claimed;
                const reward = stats?.rewards?.find((r: any) => r.type === `MILESTONE_${m.required}`);

                return (
                  <div key={i} className="p-3 rounded-lg bg-white/5 border border-white/5">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                          totalReferred >= m.required ? 'bg-yellow-500/10' : 'bg-white/5'
                        }`}>
                          {m.claimed || reward?.claimedAt ? (
                            <CheckCircle2 className="h-4 w-4 text-green-400" />
                          ) : totalReferred >= m.required ? (
                            <Gift className="h-4 w-4 text-yellow-500" />
                          ) : (
                            <Lock className="h-4 w-4 text-muted-foreground" />
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-medium">{m.reward}</p>
                          <p className="text-[10px] text-muted-foreground">{m.required} friends needed</p>
                        </div>
                      </div>
                      {m.claimed || reward?.claimedAt ? (
                        <Badge variant="success" className="text-[10px]">Claimed</Badge>
                      ) : isClaimable ? (
                        <Button
                          size="sm"
                          className="h-7 text-[10px] bg-gradient-to-r from-yellow-500 to-orange-500 text-black hover:from-yellow-400 hover:to-orange-400"
                          onClick={() => reward?.id && claimMutation.mutate(reward.id)}
                          disabled={claimMutation.isPending}
                        >
                          {claimMutation.isPending ? 'Claiming...' : 'Claim Reward'}
                        </Button>
                      ) : (
                        <Badge variant="outline" className="text-[10px] border-white/10">Locked</Badge>
                      )}
                    </div>
                    <div className="xp-bar">
                      <div
                        className="xp-bar-fill"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-1">
                      {totalReferred}/{m.required} friends
                    </p>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
        <Card className="game-border bg-gd-card">
          <CardHeader className="pb-2 border-b border-white/5">
            <CardTitle className="flex items-center gap-2 text-sm">
              <UserPlus className="h-4 w-4 text-[#00d4ff]" />
              Friends Joined
              {referredUsers.length > 0 && (
                <span className="text-xs font-normal text-muted-foreground">({referredUsers.length})</span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            {referredUsers.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white/5 mb-3">
                  <Users className="h-7 w-7 text-muted-foreground/40" />
                </div>
                <p className="text-sm font-medium">No friends joined yet</p>
                <p className="text-xs text-muted-foreground mt-1 max-w-xs">
                  Share your referral link and when friends sign up, you both get rewards!
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-4 border-[#00d4ff]/30 text-[#00d4ff] hover:bg-[#00d4ff]/10"
                  onClick={handleCopyLink}
                >
                  <Copy className="h-3.5 w-3.5 mr-1" /> Copy Referral Link
                </Button>
              </div>
            ) : (
              <div className="space-y-1">
                {referredUsers.map((u: any, i: number) => (
                  <motion.div
                    key={u.id || i}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.03 }}
                    className="flex items-center justify-between rounded-lg p-2.5 hover:bg-white/5 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-green-500/10">
                        <UserPlus className="h-4 w-4 text-green-400" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{u.displayName || u.username}</p>
                        <p className="text-[10px] text-muted-foreground">
                          Joined {formatDate(u.createdAt)}
                        </p>
                      </div>
                    </div>
                    <Badge variant="outline" className="text-[10px] border-white/10 shrink-0 ml-2">
                      Level {u.characterLevel || u.level || 1}
                    </Badge>
                  </motion.div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}
