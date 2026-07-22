'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { GuildRoster } from '@/components/game/GuildRoster';
import { guildApi } from '@/lib/api';
import { useAppSelector } from '@/hooks/useAppSelector';
import { formatWpm, formatAccuracy, formatNumber } from '@/lib/utils';
import { motion } from 'framer-motion';
import {
  Shield, Users, Crown, Zap, Target,
  ArrowLeft, Sword, Trophy, TrendingUp, Settings,
  Globe, Lock, Edit3, Save, X,
} from 'lucide-react';

export default function GuildDetailPage() {
  const params = useParams();
  const guildId = params.id as string;
  const { user } = useAppSelector((state) => state.auth);
  const router = useRouter();
  const queryClient = useQueryClient();

  // Settings state
  const [editing, setEditing] = useState(false);
  const [editDescription, setEditDescription] = useState('');
  const [editIsOpen, setEditIsOpen] = useState(false);

  const { data: guildData, isLoading } = useQuery({
    queryKey: ['guild', guildId],
    queryFn: () => guildApi.getGuild(guildId),
    enabled: !!guildId,
  });

  const guild: any = guildData?.data?.data || guildData?.data;

  const myMember = guild?.members?.find((m: any) => m.userId === user?.id);
  const isLeader = myMember?.role === 'LEADER';
  const isOfficer = myMember?.role === 'OFFICER' || isLeader;

  const leaveMutation = useMutation({
    mutationFn: () => guildApi.leaveGuild(guildId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-guild'] });
      router.push('/guilds');
    },
  });

  const joinMutation = useMutation({
    mutationFn: () => guildApi.joinGuild(guildId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['guild', guildId] });
      queryClient.invalidateQueries({ queryKey: ['my-guild'] });
    },
  });

  const roleChangeMutation = useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: string }) =>
      guildApi.updateMemberRole(guildId, userId, role),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['guild', guildId] });
    },
  });

  const handleRoleChange = (targetUserId: string, role: string) => {
    roleChangeMutation.mutate({ userId: targetUserId, role });
  };

  const handleSettingsSave = () => {
    // Placeholder for future settings update endpoint
    setEditing(false);
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl space-y-6">
        <Skeleton className="h-8 w-48 bg-white/5" />
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-4">
            <Skeleton className="h-44 bg-white/5 rounded-xl" />
            <Skeleton className="h-80 bg-white/5 rounded-xl" />
          </div>
          <Skeleton className="h-80 bg-white/5 rounded-xl" />
        </div>
      </div>
    );
  }

  if (!guild) {
    return (
      <div className="mx-auto max-w-5xl text-center py-20">
        <Shield className="h-16 w-16 text-muted-foreground mx-auto mb-4 opacity-50" />
        <p className="text-lg font-medium">Guild not found</p>
        <Button variant="outline" className="mt-4" onClick={() => router.push('/guilds')}>
          Back to Guilds
        </Button>
      </div>
    );
  }

  const winRate = guild.wins + guild.losses > 0
    ? Math.round((guild.wins / (guild.wins + guild.losses)) * 100)
    : 0;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => router.push('/guilds')}
        className="text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4 mr-2" />
        All Guilds
      </Button>

      {/* Guild Header */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-xl bg-[#0d0d2b] border border-white/5 p-6"
      >
        <div
          className="absolute inset-0 opacity-5"
          style={{
            background: `linear-gradient(135deg, ${guild.colorPrimary || '#6366f1'} 0%, transparent 50%)`,
          }}
        />
        <div className="relative flex flex-col md:flex-row md:items-start md:justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <div
                className="w-16 h-16 rounded-xl flex items-center justify-center text-2xl font-bold shrink-0"
                style={{ backgroundColor: `${guild.colorPrimary || '#6366f1'}20`, color: guild.colorPrimary || '#6366f1', border: `1px solid ${guild.colorPrimary || '#6366f1'}40` }}
              >
                {guild.tag?.slice(0, 2) || '?'}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl font-bold text-white">{guild.name}</h1>
                  <Badge variant="secondary" className="text-xs font-mono">
                    [{guild.tag}]
                  </Badge>
                </div>
                {editing ? (
                  <div className="flex items-center gap-2 mt-2">
                    <Input
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      className="bg-white/5 border-white/10 text-sm h-8"
                    />
                    <Button size="sm" variant="ghost" onClick={handleSettingsSave} className="h-8 text-green-400">
                      <Save className="h-3 w-3" />
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditing(false)} className="h-8 text-red-400">
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground mt-0.5">{guild.description}</p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 mt-3">
              <div className="flex items-center gap-1.5">
                <Crown className="h-4 w-4 text-yellow-400" />
                <span className="text-sm text-muted-foreground">Level {guild.level}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Users className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">
                  {guild.memberCount}/{guild.maxMembers}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <TrendingUp className="h-4 w-4 text-blue-400" />
                <span className="text-sm text-muted-foreground">#{guild.rank} Rank</span>
              </div>
              <div className="flex items-center gap-1.5">
                {guild.isOpen ? (
                  <Globe className="h-4 w-4 text-green-400" />
                ) : (
                  <Lock className="h-4 w-4 text-blue-400" />
                )}
                <Badge variant="secondary" className={`text-[10px] ${guild.isOpen ? 'bg-green-500/10 text-green-400 border-green-500/20' : 'bg-blue-500/10 text-blue-400 border-blue-500/20'}`}>
                  {guild.isOpen ? 'Open' : 'Invite Only'}
                </Badge>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isLeader && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  if (!editing) {
                    setEditDescription(guild.description);
                    setEditIsOpen(guild.isOpen);
                  }
                  setEditing(!editing);
                }}
                className="border-white/10"
              >
                <Settings className="h-4 w-4 mr-1.5" />
                Settings
              </Button>
            )}
            {myMember && !isLeader && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => leaveMutation.mutate()}
                disabled={leaveMutation.isPending}
                className="border-red-500/20 text-red-400 hover:bg-red-500/10"
              >
                Leave
              </Button>
            )}
            {!myMember && guild.isOpen && (
              <Button
                size="sm"
                onClick={() => joinMutation.mutate()}
                disabled={joinMutation.isPending}
                className="bg-purple-600 hover:bg-purple-700"
              >
                Join Guild
              </Button>
            )}
          </div>
        </div>

        {/* Stats Bar */}
        <div className="grid grid-cols-4 gap-4 mt-5 pt-4 border-t border-white/5">
          <div className="text-center">
            <p className="text-lg font-bold text-purple-400">{formatNumber(guild.xp)}</p>
            <p className="text-[10px] text-muted-foreground">Guild XP</p>
          </div>
          <div className="text-center">
            <p className="text-lg font-bold text-yellow-400">{formatNumber(guild.gold)}</p>
            <p className="text-[10px] text-muted-foreground">Guild Gold</p>
          </div>
          <div className="text-center">
            <p className="text-lg font-bold text-green-400">{guild.wins}W {guild.losses}L</p>
            <p className="text-[10px] text-muted-foreground">Battle Record</p>
          </div>
          <div className="text-center">
            <p className="text-lg font-bold text-blue-400">{winRate}%</p>
            <p className="text-[10px] text-muted-foreground">Win Rate</p>
          </div>
        </div>
      </motion.div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          {/* Roster */}
          <Card className="bg-[#0d0d2b] border-white/5">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="h-4 w-4 text-blue-400" />
                Roster ({guild.members?.length || 0})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <GuildRoster
                members={guild.members || []}
                currentUserId={user?.id}
                isLeaderOrOfficer={isOfficer}
                onRoleChange={isLeader ? handleRoleChange : undefined}
                onKick={isLeader ? (targetUserId) => handleRoleChange(targetUserId, 'KICKED') : undefined}
              />
            </CardContent>
          </Card>

          {/* Battles History */}
          <Card className="bg-[#0d0d2b] border-white/5">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Sword className="h-4 w-4 text-red-400" />
                Guild Battles
              </CardTitle>
            </CardHeader>
            <CardContent>
              {guild.battles?.length > 0 ? (
                <div className="space-y-2">
                  {guild.battles.map((battle: any) => (
                    <div key={battle.id} className="flex items-center justify-between p-3 rounded-lg bg-white/5 border border-white/5">
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className={`text-[10px] ${battle.status === 'COMPLETED' ? 'bg-green-500/10 text-green-400' : 'bg-yellow-500/10 text-yellow-400'}`}>
                          {battle.status}
                        </Badge>
                        <span className="text-xs text-muted-foreground">{battle.type}</span>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {battle.guild1Score} - {battle.guild2Score}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6">
                  <Sword className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-50" />
                  <p className="text-xs text-muted-foreground">No battles yet</p>
                  {isOfficer && (
                    <Button variant="outline" size="sm" className="mt-2 border-white/10 text-xs">
                      Challenge a Guild
                    </Button>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          {/* My Stats */}
          {myMember && (
            <Card className="bg-[#0d0d2b] border-white/5 border-purple-500/20">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Zap className="h-4 w-4 text-purple-400" />
                  Your Stats
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">Role</span>
                  <Badge variant="secondary" className="text-[10px]">{myMember.role}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">Total XP</span>
                  <div className="flex items-center gap-1">
                    <Zap className="h-3 w-3 text-purple-400" />
                    <span className="text-sm font-medium text-white">{formatNumber(myMember.xpEarned)}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">WPM</span>
                  <span className="text-sm font-medium text-white">{myMember.wpm > 0 ? formatWpm(myMember.wpm) : '-'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">Accuracy</span>
                  <span className="text-sm font-medium text-white">{myMember.accuracy > 0 ? formatAccuracy(myMember.accuracy) : '-'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">Gold Earned</span>
                  <span className="text-sm font-medium text-yellow-400">{formatNumber(myMember.goldEarned)}</span>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Requirements */}
          <Card className="bg-[#0d0d2b] border-white/5">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Target className="h-4 w-4 text-green-400" />
                Requirements
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Min WPM</span>
                <span className={`text-sm font-medium ${guild.minWpm > 0 ? 'text-white' : 'text-muted-foreground'}`}>
                  {guild.minWpm > 0 ? `${guild.minWpm} wpm` : 'None'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Min Accuracy</span>
                <span className={`text-sm font-medium ${guild.minAccuracy > 0 ? 'text-white' : 'text-muted-foreground'}`}>
                  {guild.minAccuracy > 0 ? `${(guild.minAccuracy * 100).toFixed(0)}%` : 'None'}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Member Count Progress */}
          <Card className="bg-[#0d0d2b] border-white/5">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="h-4 w-4 text-blue-400" />
                Capacity
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center">
                <p className="text-2xl font-bold text-white">
                  {guild.memberCount}<span className="text-muted-foreground text-lg">/{guild.maxMembers}</span>
                </p>
                <div className="w-full h-2 rounded-full bg-white/5 mt-2 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-purple-500 to-blue-500 transition-all"
                    style={{ width: `${(guild.memberCount / guild.maxMembers) * 100}%` }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
