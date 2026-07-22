'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { GuildCard } from '@/components/game/GuildCard';
import { GuildCreateModal } from '@/components/game/GuildCreateModal';
import { guildApi } from '@/lib/api';
import { useAppSelector } from '@/hooks/useAppSelector';
import { motion } from 'framer-motion';
import {
  Shield, Plus, Search, Users, Crown, ArrowRight,
  Globe, Zap, Check, X, Mail,
} from 'lucide-react';
import { formatNumber } from '@/lib/utils';

function InvitationsSection({ userId }: { userId: string }) {
  const queryClient = useQueryClient();
  const router = useRouter();

  const { data: invData, isLoading } = useQuery({
    queryKey: ['guild-invitations'],
    queryFn: () => guildApi.getInvitations(),
  });

  const respondMutation = useMutation({
    mutationFn: ({ id, accept }: { id: string; accept: boolean }) =>
      guildApi.respondToInvitation(id, accept),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['guild-invitations'] });
      queryClient.invalidateQueries({ queryKey: ['my-guild'] });
    },
  });

  const invitations: any[] = invData?.data?.data || invData?.data || [];

  if (isLoading) return null;
  if (invitations.length === 0) return null;

  return (
    <Card className="bg-[#0d0d2b] border-yellow-500/20">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Mail className="h-4 w-4 text-yellow-400" />
          Guild Invitations
          <Badge variant="secondary" className="text-[10px] ml-1">{invitations.length}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {invitations.map((inv: any) => (
          <div key={inv.id} className="flex items-center justify-between p-2 rounded-lg bg-white/5 border border-white/5">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-purple-500/10 flex items-center justify-center text-xs font-bold text-purple-400">
                {inv.guild?.tag?.slice(0, 2) || '?'}
              </div>
              <div>
                <p className="text-sm font-medium">{inv.guild?.name}</p>
                <p className="text-[10px] text-muted-foreground">Lv.{inv.guild?.level} &middot; {inv.guild?.memberCount} members</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => respondMutation.mutate({ id: inv.id, accept: true })}
                disabled={respondMutation.isPending}
                className="h-7 w-7 p-0 text-green-400 hover:text-green-300 hover:bg-green-500/10"
              >
                <Check className="h-4 w-4" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => respondMutation.mutate({ id: inv.id, accept: false })}
                disabled={respondMutation.isPending}
                className="h-7 w-7 p-0 text-red-400 hover:text-red-300 hover:bg-red-500/10"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function SearchGuildsSection() {
  const [query, setQuery] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['search-guilds', query],
    queryFn: () => guildApi.searchGuilds(query),
    enabled: query.length >= 2,
  });

  const router = useRouter();

  const results: any[] = data?.data?.data || data?.data || [];

  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <Search className="h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search guilds by name or tag..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="bg-white/5 border-white/10 h-9 text-sm"
        />
      </div>
      {query.length >= 2 && (
        <div className="space-y-2">
          {isLoading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-20 bg-white/5 rounded-xl" />
            ))
          ) : results.length > 0 ? (
            results.map((guild: any, i: number) => (
              <motion.div
                key={guild.id}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <GuildCard guild={guild} onClick={() => router.push(`/guilds/${guild.id}`)} />
              </motion.div>
            ))
          ) : (
            <p className="text-xs text-muted-foreground text-center py-4">No guilds found</p>
          )}
        </div>
      )}
    </div>
  );
}

export default function GuildsPage() {
  const { user } = useAppSelector((state) => state.auth);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: myGuildData, isLoading: loadingMy } = useQuery({
    queryKey: ['my-guild'],
    queryFn: () => guildApi.getMyGuild(),
  });

  const { data: leaderboardData, isLoading: loadingLeaderboard } = useQuery({
    queryKey: ['guild-leaderboard'],
    queryFn: () => guildApi.getLeaderboard(),
  });

  const myGuild: any = myGuildData?.data?.data || myGuildData?.data;
  const leaderboard: any[] = leaderboardData?.data?.data || leaderboardData?.data || [];

  const leaveMutation = useMutation({
    mutationFn: () => guildApi.leaveGuild(myGuild.guild.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-guild'] });
    },
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-purple-500/10 p-2.5 border border-purple-500/20">
            <Shield className="h-6 w-6 text-purple-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Guilds</h1>
            <p className="text-sm text-muted-foreground">Form clans, compete together, rise to the top</p>
          </div>
        </div>
        {!myGuild && (
          <Button onClick={() => setShowCreateModal(true)} className="bg-purple-600 hover:bg-purple-700">
            <Plus className="h-4 w-4 mr-2" />
            Create Guild
          </Button>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          {/* My Guild */}
          {loadingMy ? (
            <Skeleton className="h-40 bg-white/5 rounded-xl" />
          ) : myGuild && myGuild.guild ? (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <Card className="bg-[#0d0d2b] border-purple-500/20 overflow-hidden">
                <div className="h-2 bg-gradient-to-r from-purple-500 to-blue-500" />
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-14 h-14 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-xl font-bold text-purple-400">
                        {myGuild.guild.tag?.slice(0, 2) || '?'}
                      </div>
                      <div>
                        <h2 className="text-lg font-bold text-white">{myGuild.guild.name}</h2>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="secondary" className="text-[10px] bg-yellow-500/10 text-yellow-400 border-yellow-500/20">
                            Lv.{myGuild.guild.level}
                          </Badge>
                          <Badge variant="secondary" className="text-[10px]">
                            [{myGuild.guild.tag}]
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            <Users className="h-3 w-3 inline mr-0.5" />
                            {myGuild.guild.memberCount}/{myGuild.guild.maxMembers}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="text-[10px]">
                        {myGuild.role}
                      </Badge>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => router.push(`/guilds/${myGuild.guild.id}`)}
                        className="text-xs text-purple-400"
                      >
                        View <ArrowRight className="h-3 w-3 ml-1" />
                      </Button>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
                    <span>{formatNumber(myGuild.guild.xp)} Guild XP</span>
                    <span>{myGuild.guild.wins}W {myGuild.guild.losses}L</span>
                    {myGuild.guild.rank > 0 && <span>Rank #{myGuild.guild.rank}</span>}
                  </div>
                  {myGuild.role !== 'LEADER' && (
                    <div className="mt-3">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => leaveMutation.mutate()}
                        disabled={leaveMutation.isPending}
                        className="text-xs text-red-400 hover:text-red-300 hover:bg-red-500/10"
                      >
                        Leave Guild
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          ) : null}

          {/* Invitations */}
          {user && <InvitationsSection userId={user.id} />}

          {/* Search Guilds */}
          {!myGuild && (
            <Card className="bg-[#0d0d2b] border-white/5">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Search className="h-4 w-4 text-blue-400" />
                  Find a Guild
                </CardTitle>
              </CardHeader>
              <CardContent>
                <SearchGuildsSection />
              </CardContent>
            </Card>
          )}

          {/* Guild Leaderboard */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                <Crown className="h-5 w-5 text-yellow-400" />
                Top Guilds
              </h2>
              <Badge variant="secondary" className="text-xs">
                {leaderboard.length}
              </Badge>
            </div>
            {loadingLeaderboard ? (
              <div className="grid gap-4 md:grid-cols-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-24 bg-white/5 rounded-xl" />
                ))}
              </div>
            ) : leaderboard.length > 0 ? (
              <div className="grid gap-3 md:grid-cols-2">
                {leaderboard.map((guild: any, i: number) => (
                  <motion.div
                    key={guild.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.03 }}
                  >
                    <GuildCard guild={guild} onClick={() => router.push(`/guilds/${guild.id}`)} />
                  </motion.div>
                ))}
              </div>
            ) : (
              <Card className="bg-[#0d0d2b] border-white/5">
                <CardContent className="p-8 text-center">
                  <Crown className="h-12 w-12 text-muted-foreground mx-auto mb-3 opacity-50" />
                  <p className="text-sm font-medium text-muted-foreground">No guilds yet</p>
                  <p className="text-xs text-muted-foreground/70 mt-1">Be the first to create a guild</p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {!myGuild && (
            <Card className="bg-[#0d0d2b] border-white/5">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Zap className="h-4 w-4 text-yellow-400" />
                  Join a Guild
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground mb-3">
                  Find a guild that matches your typing style and compete together!
                </p>
                <Button
                  onClick={() => setShowCreateModal(true)}
                  variant="outline"
                  className="w-full border-purple-500/20 text-purple-400 hover:bg-purple-500/10"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create Your Own
                </Button>
              </CardContent>
            </Card>
          )}

          <Card className="bg-[#0d0d2b] border-white/5">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Zap className="h-4 w-4 text-yellow-400" />
                How Guilds Work
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-start gap-3 text-xs text-muted-foreground">
                <div className="w-5 h-5 rounded-full bg-purple-500/10 flex items-center justify-center shrink-0 mt-0.5">
                  <span className="text-[10px] font-bold text-purple-400">1</span>
                </div>
                <p>Create or join a guild with your friends</p>
              </div>
              <div className="flex items-start gap-3 text-xs text-muted-foreground">
                <div className="w-5 h-5 rounded-full bg-purple-500/10 flex items-center justify-center shrink-0 mt-0.5">
                  <span className="text-[10px] font-bold text-purple-400">2</span>
                </div>
                <p>Earn guild XP by typing and completing challenges</p>
              </div>
              <div className="flex items-start gap-3 text-xs text-muted-foreground">
                <div className="w-5 h-5 rounded-full bg-purple-500/10 flex items-center justify-center shrink-0 mt-0.5">
                  <span className="text-[10px] font-bold text-purple-400">3</span>
                </div>
                <p>Battle other guilds to climb the leaderboard</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <GuildCreateModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreated={(guild) => {
          if (guild?.id) router.push(`/guilds/${guild.id}`);
        }}
      />
    </div>
  );
}
