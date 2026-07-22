'use client';

import { useState, useEffect, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { tournamentApi, getAccessToken } from '@/lib/api';
import { cn, formatDate } from '@/lib/utils';
import { BracketView } from '@/components/game/BracketView';
import type { BracketMatchData } from '@/components/game/BracketMatch';
import {
  Trophy, Users, Clock, Swords, Coins, CalendarDays,
  ArrowLeft, Play, Loader2, Medal, Crown, Shield,
} from 'lucide-react';
import { toast } from 'sonner';

interface TournamentDetail {
  id: string;
  name: string;
  description: string;
  type: string;
  status: string;
  maxPlayers: number;
  minPlayers: number;
  entryFee: number;
  prizePool: number;
  prizeDistribution: { rank: number; gold: number }[];
  rules: any;
  startDate: string;
  registrationEnd: string;
  createdBy: string;
  registered: number;
  _count: { participants: number };
  participants: {
    id: string;
    userId: string;
    seed: number;
    joinedAt: string;
    eliminatedAt: string | null;
    user: { id: string; username: string; avatarUrl?: string; characterClass?: string };
  }[];
  matches: {
    id: string;
    round: number;
    matchIndex: number;
    player1Id: string | null;
    player2Id: string | null;
    winnerId: string | null;
    player1Wpm: number | null;
    player2Wpm: number | null;
    player1Acc: number | null;
    player2Acc: number | null;
    status: string;
    completedAt: string | null;
  }[];
}

function Countdown({ targetDate }: { targetDate: string }) {
  const [remaining, setRemaining] = useState('');

  useEffect(() => {
    function update() {
      const diff = new Date(targetDate).getTime() - Date.now();
      if (diff <= 0) return setRemaining('Started');
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      setRemaining(d > 0 ? `${d}d ${h}h ${m}m` : `${h}h ${m}m`);
    }
    update();
    const interval = setInterval(update, 60000);
    return () => clearInterval(interval);
  }, [targetDate]);

  return <span>{remaining}</span>;
}

export default function TournamentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const tournamentId = params?.id as string;

  const [myUserId, setMyUserId] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const token = getAccessToken();
    if (!token) return;
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      setMyUserId(payload.sub || payload.id || '');
      setIsAdmin(payload.role === 'ADMIN' || payload.role === 'SUPER_ADMIN');
    } catch { /* ignore */ }
  }, []);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['tournament', tournamentId],
    queryFn: () => tournamentApi.getById(tournamentId),
    enabled: !!tournamentId,
    refetchInterval: 30000,
  });

  const tournament: TournamentDetail | undefined = data?.data?.data;

  const joinMutation = useMutation({
    mutationFn: () => tournamentApi.join(tournamentId),
    onSuccess: () => {
      toast.success('Joined tournament!');
      queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId] });
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || 'Failed to join'),
  });

  const leaveMutation = useMutation({
    mutationFn: () => tournamentApi.leave(tournamentId),
    onSuccess: () => {
      toast.success('Left tournament');
      queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId] });
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || 'Failed to leave'),
  });

  const startMutation = useMutation({
    mutationFn: () => tournamentApi.start(tournamentId),
    onSuccess: () => {
      toast.success('Tournament started!');
      queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId] });
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || 'Failed to start'),
  });

  const bracketMatches = useMemo((): BracketMatchData[] => {
    if (!tournament?.matches) return [];
    const userMap = new Map<string, string>();
    for (const p of tournament.participants) {
      userMap.set(p.userId, p.user.username);
    }
    return tournament.matches.map((m) => ({
      id: m.id,
      round: m.round,
      matchIndex: m.matchIndex,
      player1Id: m.player1Id,
      player2Id: m.player2Id,
      winnerId: m.winnerId,
      player1Wpm: m.player1Wpm,
      player2Wpm: m.player2Wpm,
      player1Acc: m.player1Acc,
      player2Acc: m.player2Acc,
      status: m.status,
      player1Username: m.player1Id ? userMap.get(m.player1Id) : undefined,
      player2Username: m.player2Id ? userMap.get(m.player2Id) : undefined,
    }));
  }, [tournament]);

  const myNextMatch = useMemo(() => {
    if (!tournament?.matches || !myUserId) return null;
    return tournament.matches.find(
      (m) =>
        m.status === 'PENDING' &&
        (m.player1Id === myUserId || m.player2Id === myUserId) &&
        m.player1Id &&
        m.player2Id,
    ) || null;
  }, [tournament, myUserId]);

  const isParticipant = useMemo(
    () => tournament?.participants?.some((p) => p.userId === myUserId) || false,
    [tournament, myUserId],
  );
  const isCreator = tournament?.createdBy === myUserId;
  const canRegister =
    tournament?.status === 'REGISTRATION' &&
    !isParticipant &&
    new Date(tournament.registrationEnd) > new Date();

  const sortedParticipants = useMemo(
    () => [...(tournament?.participants || [])].sort((a, b) => (a.seed || 999) - (b.seed || 999)),
    [tournament],
  );

  const sortedPrizes = useMemo(
    () => [...(tournament?.prizeDistribution || [])].sort((a, b) => a.rank - b.rank),
    [tournament],
  );

  if (isLoading) {
    return (
      <div className="space-y-4 max-w-6xl mx-auto">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-48 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (isError || !tournament) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 p-12 text-center max-w-md mx-auto">
        <Trophy className="h-12 w-12 text-destructive" />
        <h2 className="text-xl font-semibold">Tournament Not Found</h2>
        <p className="text-muted-foreground">This tournament doesn&apos;t exist or has been removed.</p>
        <div className="flex gap-3">
          <Button variant="outline" onClick={() => refetch()}>Retry</Button>
          <Button onClick={() => router.push('/tournaments')}>Back to Tournaments</Button>
        </div>
      </div>
    );
  }

  const statusConfig: Record<string, { label: string; variant: 'destructive' | 'warning' | 'success' }> = {
    REGISTRATION: { label: 'Registration Open', variant: 'destructive' },
    IN_PROGRESS: { label: 'In Progress', variant: 'warning' },
    COMPLETED: { label: 'Completed', variant: 'success' },
  };
  const statusInfo = statusConfig[tournament.status] || { label: tournament.status, variant: 'secondary' as const };

  const opponentName = myNextMatch
    ? tournament.participants.find((p) => p.userId === (myNextMatch.player1Id === myUserId ? myNextMatch.player2Id : myNextMatch.player1Id))?.user?.username
    : null;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.push('/tournaments')}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold">{tournament.name}</h1>
            <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">{tournament.description}</p>
        </div>
        {isCreator && tournament.status === 'REGISTRATION' && (
          <Button
            onClick={() => startMutation.mutate()}
            disabled={startMutation.isPending || tournament.participants.length < tournament.minPlayers}
            className="gap-2"
          >
            {startMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Play className="h-4 w-4" />
            )}
            Start Tournament
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <Users className="h-4 w-4" />
          {tournament.registered}/{tournament.maxPlayers} Players
        </span>
        {tournament.entryFee > 0 && (
          <span className="flex items-center gap-1.5">
            <Coins className="h-4 w-4 text-yellow-500" />
            Entry: {tournament.entryFee}
          </span>
        )}
        {tournament.prizePool > 0 && (
          <span className="flex items-center gap-1.5">
            <Trophy className="h-4 w-4 text-yellow-500" />
            Prize Pool: {tournament.prizePool}
          </span>
        )}
        <span className="flex items-center gap-1.5">
          <CalendarDays className="h-4 w-4" />
          {formatDate(tournament.startDate)}
        </span>
        {tournament.status === 'REGISTRATION' && (
          <span className="flex items-center gap-1.5">
            <Clock className="h-4 w-4" />
            <Countdown targetDate={tournament.startDate} />
          </span>
        )}
      </div>

      <Card className="border-white/5">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <Swords className="h-4 w-4 text-primary" />
            Bracket
          </CardTitle>
        </CardHeader>
        <CardContent>
          <BracketView
            matches={bracketMatches}
            userId={myUserId}
            onMatchClick={(matchId) => {
              const match = bracketMatches.find((m) => m.id === matchId);
              if (
                match &&
                match.status === 'PENDING' &&
                match.player1Id &&
                match.player2Id &&
                (match.player1Id === myUserId || match.player2Id === myUserId)
              ) {
                router.push(`/tournaments/match/${matchId}`);
              }
            }}
          />
        </CardContent>
      </Card>

      {myNextMatch && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="border-cyan-500/30 bg-cyan-500/5">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="rounded-full bg-cyan-500/10 p-2.5">
                    <Swords className="h-5 w-5 text-cyan-400" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">Your Next Match</p>
                    <p className="text-lg font-bold">
                      vs {opponentName || 'TBD'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Round {myNextMatch.round}
                    </p>
                  </div>
                </div>
                <Button
                  className="gap-2 bg-gradient-to-r from-cyan-500 to-blue-500 text-white"
                  onClick={() => router.push(`/tournaments/match/${myNextMatch.id}`)}
                >
                  <Play className="h-4 w-4" />
                  Start Match
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="border-white/5">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Users className="h-4 w-4 text-primary" />
              Participants ({sortedParticipants.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {sortedParticipants.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No participants yet</p>
            ) : (
              <div className="space-y-1">
                {sortedParticipants.map((p, i) => {
                  const isMe = p.userId === myUserId;
                  const isEliminated = !!p.eliminatedAt;
                  return (
                    <div
                      key={p.id}
                      className={cn(
                        'flex items-center gap-3 rounded-lg px-3 py-2 text-sm',
                        isMe ? 'bg-cyan-500/5' : 'hover:bg-white/[0.02]',
                        isEliminated && 'opacity-40',
                      )}
                    >
                      <span className="w-6 text-xs font-bold text-muted-foreground text-center">
                        {p.seed ? `#${p.seed}` : '-'}
                      </span>
                      <div className="flex-1 min-w-0">
                        <span className={cn('truncate', isMe && 'text-cyan-400 font-medium')}>
                          {p.user.username}
                        </span>
                      </div>
                      {isMe && (
                        <Badge variant="outline" className="text-[9px] px-1">You</Badge>
                      )}
                      {isEliminated && (
                        <Badge variant="outline" className="text-[9px] px-1 text-red-400 border-red-500/20">Eliminated</Badge>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
            {canRegister && (
              <Button
                className="w-full mt-4 gap-2"
                onClick={() => joinMutation.mutate()}
                disabled={joinMutation.isPending}
              >
                {joinMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Register for Tournament
              </Button>
            )}
            {isParticipant && tournament.status === 'REGISTRATION' && !isCreator && (
              <Button
                variant="destructive"
                className="w-full mt-4"
                onClick={() => leaveMutation.mutate()}
                disabled={leaveMutation.isPending}
              >
                Leave Tournament
              </Button>
            )}
          </CardContent>
        </Card>

        <Card className="border-white/5">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Medal className="h-4 w-4 text-yellow-500" />
              Prize Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            {sortedPrizes.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No prize distribution set</p>
            ) : (
              <div className="space-y-2">
                {sortedPrizes.map((prize) => {
                  const rankColors = ['text-yellow-500', 'text-gray-400', 'text-orange-500'];
                  const rankIcons = [Crown, Shield, Medal];
                  const Icon = rankIcons[prize.rank - 1] || Medal;
                  return (
                    <div
                      key={prize.rank}
                      className="flex items-center justify-between rounded-lg border border-white/5 bg-white/[0.02] px-4 py-3"
                    >
                      <div className="flex items-center gap-3">
                        <Icon className={cn('h-5 w-5', rankColors[prize.rank - 1] || 'text-muted-foreground')} />
                        <span className="font-medium">
                          {prize.rank === 1 ? '1st' : prize.rank === 2 ? '2nd' : prize.rank === 3 ? '3rd' : `${prize.rank}th`}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Coins className="h-4 w-4 text-yellow-500" />
                        <span className="font-bold">{prize.gold}</span>
                      </div>
                    </div>
                  );
                })}
                {tournament.prizePool > 0 && (
                  <div className="flex items-center justify-between rounded-lg bg-yellow-500/5 px-4 py-3 mt-2">
                    <span className="text-sm font-medium">Total Prize Pool</span>
                    <span className="font-bold text-yellow-400">{tournament.prizePool}</span>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
