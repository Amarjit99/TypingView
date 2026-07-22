'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { multiplayerApi, getAccessToken, profileApi } from '@/lib/api';
import { socketClient } from '@/lib/socket';
import { formatTime, formatWpm, formatAccuracy, getInitials, cn } from '@/lib/utils';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { MatchmakingQueue } from '@/components/game/MatchmakingQueue';
import { CreateRoomModal } from '@/components/game/CreateRoomModal';
import {
  Swords, Zap, Target, Trophy, Users, RefreshCw, Plus,
  Clock, UserPlus, Gamepad2, Loader2, Search, Medal,
  ArrowRight, Crown, Shield, AlertCircle, Flame,
} from 'lucide-react';

interface Room {
  id: string;
  type: string;
  status: string;
  title?: string;
  duration: number;
  maxPlayers: number;
  players: {
    userId: string;
    username: string;
    displayName?: string;
    avatarUrl?: string;
    wpm?: number;
    accuracy?: number;
    progress?: number;
  }[];
  createdAt: string;
}

interface ArenaStats {
  matchesPlayed: number;
  winRate: number;
  bestWpm: number;
  avgWpm: number;
  rank: string;
  rating: number;
}

interface RecentMatch {
  id: string;
  won: boolean;
  opponentName: string;
  yourWpm: number;
  opponentWpm: number;
  finishedAt: string;
}

function StatCard({ icon: Icon, label, value, sub, color }: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string | number;
  sub?: string;
  color?: string;
}) {
  return (
    <div className="rounded-lg border border-white/5 bg-white/[0.02] p-3">
      <div className="flex items-center gap-2 mb-1">
        <Icon className={cn('h-3.5 w-3.5', color || 'text-muted-foreground')} />
        <span className="text-[10px] text-muted-foreground uppercase tracking-wider">{label}</span>
      </div>
      <p className="text-lg font-bold tabular-nums">{value}</p>
      {sub && <p className="text-[10px] text-muted-foreground mt-0.5">{sub}</p>}
    </div>
  );
}

function QuickPlaySection({ onQuickPlay, onRankedPlay, onCustom }: {
  onQuickPlay: () => void;
  onRankedPlay: () => void;
  onCustom: () => void;
}) {
  return (
    <Card className="relative overflow-hidden border-white/5">
      <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/[0.04] via-purple-500/[0.04] to-pink-500/[0.04]" />
      <CardContent className="p-6 relative">
        <div className="grid sm:grid-cols-3 gap-3">
          <button
            onClick={onQuickPlay}
            className="group relative overflow-hidden rounded-xl border border-white/10 bg-white/[0.02] p-4 text-left transition-all hover:border-cyan-500/30 hover:bg-cyan-500/[0.04]"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="rounded-lg bg-gradient-to-br from-cyan-500 to-blue-500 p-2.5">
                <Zap className="h-5 w-5 text-white" />
              </div>
              <Badge variant="secondary" className="text-[10px] bg-white/5">Instant</Badge>
            </div>
            <h3 className="font-semibold mb-0.5 text-sm group-hover:text-cyan-400 transition-colors">Quick Play</h3>
            <p className="text-xs text-muted-foreground">Jump into a match instantly</p>
          </button>

          <button
            onClick={onRankedPlay}
            className="group relative overflow-hidden rounded-xl border border-white/10 bg-white/[0.02] p-4 text-left transition-all hover:border-yellow-500/30 hover:bg-yellow-500/[0.04]"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="rounded-lg bg-gradient-to-br from-yellow-500 to-orange-500 p-2.5">
                <Trophy className="h-5 w-5 text-white" />
              </div>
              <Badge variant="secondary" className="text-[10px] text-yellow-500 bg-yellow-500/10">Ranked</Badge>
            </div>
            <h3 className="font-semibold mb-0.5 text-sm group-hover:text-yellow-400 transition-colors">Ranked Match</h3>
            <p className="text-xs text-muted-foreground">Compete for rating points</p>
          </button>

          <button
            onClick={onCustom}
            className="group relative overflow-hidden rounded-xl border border-white/10 bg-white/[0.02] p-4 text-left transition-all hover:border-purple-500/30 hover:bg-purple-500/[0.04]"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 p-2.5">
                <Gamepad2 className="h-5 w-5 text-white" />
              </div>
            </div>
            <h3 className="font-semibold mb-0.5 text-sm group-hover:text-purple-400 transition-colors">Custom</h3>
            <p className="text-xs text-muted-foreground">Create a custom room</p>
          </button>
        </div>
      </CardContent>
    </Card>
  );
}

function ActiveRoomsSection({ rooms, onRefresh, onJoin, isLoading }: {
  rooms: Room[];
  onRefresh: () => void;
  onJoin: (id: string) => void;
  isLoading: boolean;
}) {
  return (
    <Card className="border-white/5">
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <CardTitle className="text-sm flex items-center gap-2">
          <Users className="h-4 w-4 text-primary" />
          Active Rooms
        </CardTitle>
        <div className="flex gap-1">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onRefresh} disabled={isLoading}>
            <RefreshCw className={cn('h-3.5 w-3.5', isLoading && 'animate-spin')} />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {rooms.length === 0 && !isLoading && (
          <div className="text-center py-6">
            <Users className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">No active rooms</p>
            <p className="text-xs text-muted-foreground/60">Create a room to get started</p>
          </div>
        )}

        {isLoading && (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-16 w-full rounded-lg" />
            ))}
          </div>
        )}

        {rooms.map((room, i) => {
          const isInProgress = room.status === 'in-progress';
          const statusColor = isInProgress ? 'text-yellow-400' : 'text-green-400';
          const statusLabel = isInProgress ? 'In Progress' : 'Waiting';

          return (
            <motion.div
              key={room.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <div className="flex items-center gap-3 rounded-lg border border-white/5 bg-white/[0.02] p-3 hover:bg-white/[0.04] transition-colors group">
                <div className={cn('h-2 w-2 rounded-full shrink-0', isInProgress ? 'bg-yellow-400' : 'bg-green-400')} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium truncate">{room.title || 'Unnamed Room'}</span>
                    <Badge variant="outline" className={cn('text-[9px] px-1', statusColor)}>{statusLabel}</Badge>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Users className="h-3 w-3" />
                      {room.players.length}/{room.maxPlayers}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {formatTime(room.duration)}
                    </span>
                    <div className="flex -space-x-1.5">
                      {room.players.slice(0, 4).map((p) => (
                        <Avatar key={p.userId} className="h-5 w-5 border border-background">
                          {p.avatarUrl ? <AvatarImage src={p.avatarUrl} /> : null}
                          <AvatarFallback className="text-[7px]">{getInitials(p.displayName || p.username)}</AvatarFallback>
                        </Avatar>
                      ))}
                      {room.players.length > 4 && (
                        <span className="text-[9px] text-muted-foreground ml-1">+{room.players.length - 4}</span>
                      )}
                    </div>
                  </div>
                </div>
                {!isInProgress && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity h-8"
                    onClick={() => onJoin(room.id)}
                  >
                    Join
                  </Button>
                )}
              </div>
            </motion.div>
          );
        })}
      </CardContent>
    </Card>
  );
}

function ArenaStatsSection({ stats, isLoading }: { stats: ArenaStats | null; isLoading: boolean }) {
  if (isLoading) {
    return (
      <Card className="border-white/5">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <Medal className="h-4 w-4 text-primary" />
            Your Stats
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-2">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-16 rounded-lg" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!stats) return null;

  const rankColors: Record<string, string> = {
    'Bronze': 'text-orange-600',
    'Silver': 'text-gray-400',
    'Gold': 'text-yellow-400',
    'Platinum': 'text-cyan-400',
    'Diamond': 'text-blue-400',
    'Master': 'text-purple-400',
    'Grandmaster': 'text-red-400',
  };

  return (
    <Card className="border-white/5">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm flex items-center gap-2">
          <Medal className="h-4 w-4 text-primary" />
          Your Stats
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-2">
          <StatCard icon={Swords} label="Matches" value={stats.matchesPlayed} />
          <StatCard icon={Target} label="Win Rate" value={`${stats.winRate}%`} />
          <StatCard icon={Zap} label="Best WPM" value={stats.bestWpm} />
          <StatCard icon={Crown} label="Avg WPM" value={stats.avgWpm} />
          <StatCard icon={Shield} label="Rank" value={stats.rank} sub={`Rating: ${stats.rating}`} color={rankColors[stats.rank] || 'text-yellow-400'} />
        </div>
      </CardContent>
    </Card>
  );
}

function RecentMatchesSection({ matches, isLoading }: { matches: RecentMatch[]; isLoading: boolean }) {
  if (isLoading) {
    return (
      <Card className="border-white/5">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <Clock className="h-4 w-4 text-primary" />
            Recent Matches
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-12 w-full rounded-lg" />
          ))}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-white/5">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm flex items-center gap-2">
          <Clock className="h-4 w-4 text-primary" />
          Recent Matches
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-1">
        {matches.length === 0 && (
          <div className="text-center py-6">
            <AlertCircle className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">No matches played yet</p>
            <p className="text-xs text-muted-foreground/60">Jump into a match to see your history</p>
          </div>
        )}

        {matches.map((match, i) => (
          <motion.div
            key={match.id}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.05 }}
            className="flex items-center gap-3 rounded-lg p-2.5 hover:bg-white/[0.03] transition-colors"
          >
            <div className={cn(
              'h-8 w-8 rounded-full flex items-center justify-center text-sm shrink-0',
              match.won ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400',
            )}>
              {match.won ? 'W' : 'L'}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">vs {match.opponentName}</span>
                <Badge variant="outline" className={cn('text-[9px] px-1', match.won ? 'text-green-400 border-green-500/20' : 'text-red-400 border-red-500/20')}>
                  {match.won ? 'Won' : 'Lost'}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                {match.yourWpm} vs {match.opponentWpm} WPM
              </p>
            </div>
            <span className="text-[10px] text-muted-foreground shrink-0">
              {getTimeAgo(match.finishedAt)}
            </span>
          </motion.div>
        ))}
      </CardContent>
    </Card>
  );
}

function getTimeAgo(dateStr: string): string {
  const now = Date.now();
  const diff = now - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export default function ArenaPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [myUserId, setMyUserId] = useState('');
  const [queueOpen, setQueueOpen] = useState(false);
  const [queueMode, setQueueMode] = useState<'quick' | 'ranked' | 'custom'>('quick');
  const [createRoomOpen, setCreateRoomOpen] = useState(false);

  useEffect(() => {
    const token = getAccessToken();
    if (!token) return;
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      setMyUserId(payload.sub);
    } catch { /* ignore */ }
  }, []);

  const roomsQuery = useQuery({
    queryKey: ['arena-rooms'],
    queryFn: () => multiplayerApi.listMatches({ limit: 20 }),
    refetchInterval: 15000,
  });

  const rooms: Room[] = roomsQuery.data?.data?.data || [];
  const roomsLoading = roomsQuery.isLoading;

  const statsQuery = useQuery({
    queryKey: ['arena-stats'],
    queryFn: async () => {
      const token = getAccessToken();
      if (!token) throw new Error('No auth');
      const userId = JSON.parse(atob(token.split('.')[1])).sub;
      const res = await multiplayerApi.listMatches({ limit: 100 });
      const matches: any[] = res?.data?.data || [];
      const completed = matches.filter((m: any) => m.status === 'finished');
      const myMatches = completed.filter((m: any) =>
        m.players?.some((p: any) => p.userId === userId && p.rank != null)
      );
      const wins = myMatches.filter((m: any) => {
        const me = m.players?.find((p: any) => p.userId === userId);
        return me?.rank === 1;
      });
      const myWpms = myMatches.flatMap((m: any) =>
        m.players?.filter((p: any) => p.userId === userId).map((p: any) => p.wpm || 0) || []
      );
      const bestWpm = myWpms.length > 0 ? Math.max(...myWpms) : 0;
      const avgWpm = myWpms.length > 0 ? Math.round(myWpms.reduce((a: number, b: number) => a + b, 0) / myWpms.length) : 0;
      return {
        matchesPlayed: myMatches.length,
        winRate: myMatches.length > 0 ? Math.round((wins.length / myMatches.length) * 100) : 0,
        bestWpm: Math.round(bestWpm),
        avgWpm,
        rank: myMatches.length > 10 ? (avgWpm > 85 ? 'Gold III' : avgWpm > 70 ? 'Silver II' : 'Bronze I') : 'Unranked',
        rating: Math.max(0, 1000 + wins.length * 25 - (myMatches.length - wins.length) * 10),
      } as ArenaStats;
    },
    staleTime: 30000,
  });

  const recentQuery = useQuery({
    queryKey: ['arena-recent'],
    queryFn: async () => {
      const token = getAccessToken();
      if (!token) throw new Error('No auth');
      const userId = JSON.parse(atob(token.split('.')[1])).sub;
      const res = await multiplayerApi.listMatches({ limit: 20 });
      const matches: any[] = res?.data?.data || [];
      const completed = matches.filter((m: any) => m.status === 'finished' && m.players?.length > 1);
      return completed.slice(0, 10).map((m: any) => {
        const sorted = [...(m.players || [])].sort((a: any, b: any) => (a.rank || 99) - (b.rank || 99));
        const me = m.players?.find((p: any) => p.userId === userId);
        const winner = sorted[0];
        const opponent = m.players?.find((p: any) => p.userId !== userId);
        return {
          id: m.id,
          won: me?.rank === 1,
          opponentName: opponent?.displayName || opponent?.username || 'Unknown',
          yourWpm: Math.round(me?.wpm || 0),
          opponentWpm: Math.round(opponent?.wpm || 0),
          finishedAt: m.finishedAt || m.createdAt,
        } as RecentMatch;
      });
    },
    staleTime: 30000,
  });

  const joinMutation = useMutation({
    mutationFn: (id: string) => multiplayerApi.joinMatch(id),
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: ['arena-rooms'] });
      router.push(`/arena/match/${id}`);
    },
    onError: (err: any) => toast.error(err?.response?.data?.error?.message || 'Failed to join'),
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => multiplayerApi.createMatch(data),
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['arena-rooms'] });
      setCreateRoomOpen(false);
      const matchId = data?.data?.data?.id;
      if (matchId) router.push(`/arena/match/${matchId}`);
    },
    onError: (err: any) => toast.error(err?.response?.data?.error?.message || 'Failed to create room'),
  });

  const handleQuickPlay = () => {
    setQueueMode('quick');
    setQueueOpen(true);
  };

  const handleRankedPlay = () => {
    setQueueMode('ranked');
    setQueueOpen(true);
  };

  const handleCustomCreate = () => {
    setCreateRoomOpen(true);
  };

  const handleMatchFound = async () => {
    setQueueOpen(false);
    try {
      const res = await multiplayerApi.listMatches({ status: 'waiting', limit: 1 });
      const matches = res?.data?.data || [];
      if (matches.length > 0) {
        await multiplayerApi.joinMatch(matches[0].id);
        router.push(`/arena/match/${matches[0].id}`);
      }
    } catch {
      toast.error('No matches available, creating a new one...');
      try {
        const res = await multiplayerApi.createMatch({ type: 'race', maxPlayers: 4, duration: 60 });
        const matchId = res?.data?.data?.id;
        if (matchId) router.push(`/arena/match/${matchId}`);
      } catch {
        toast.error('Failed to create match');
      }
    }
  };

  const handleCreateRoom = (data: any) => {
    createMutation.mutate({
      type: 'race',
      maxPlayers: data.maxPlayers,
      duration: data.timeLimit || 60,
      title: data.title,
      isPrivate: data.isPrivate,
      roomCode: data.password,
    });
  };

  const handleJoinRoom = (id: string) => {
    joinMutation.mutate(id);
  };

  const handleRefreshRooms = () => {
    queryClient.invalidateQueries({ queryKey: ['arena-rooms'] });
  };

  const handlePlayAgain = () => {
    handleQuickPlay();
  };

  const handleBackToLobby = () => {
    router.push('/arena');
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Swords className="h-6 w-6 text-primary" />
              Arena
            </h1>
            <Badge variant="secondary" className="text-[10px] bg-yellow-500/10 text-yellow-500 border-yellow-500/20">
              Ranked: Top 5%
            </Badge>
          </div>
          <p className="text-muted-foreground text-sm mt-1">Real-time typing races against challengers</p>
        </div>
        <Button
          variant="outline"
          onClick={handleCustomCreate}
          className="border-white/10 hover:bg-white/5 gap-2"
        >
          <Plus className="h-4 w-4" />
          Create Room
        </Button>
      </div>

      <QuickPlaySection
        onQuickPlay={handleQuickPlay}
        onRankedPlay={handleRankedPlay}
        onCustom={handleCustomCreate}
      />

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <ActiveRoomsSection
            rooms={rooms}
            onRefresh={handleRefreshRooms}
            onJoin={handleJoinRoom}
            isLoading={roomsLoading}
          />
        </div>
        <div className="space-y-6">
          <ArenaStatsSection stats={statsQuery.data ?? null} isLoading={statsQuery.isLoading} />
          <RecentMatchesSection matches={recentQuery.data ?? []} isLoading={recentQuery.isLoading} />
        </div>
      </div>

      <MatchmakingQueue
        mode={queueMode}
        open={queueOpen}
        onCancel={() => setQueueOpen(false)}
        onMatchFound={handleMatchFound}
      />

      <CreateRoomModal
        open={createRoomOpen}
        onOpenChange={setCreateRoomOpen}
        onCreate={handleCreateRoom}
        isCreating={createMutation.isPending}
      />
    </div>
  );
}
