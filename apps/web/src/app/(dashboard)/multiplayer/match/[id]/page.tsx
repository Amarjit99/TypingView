'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { multiplayerApi, getAccessToken } from '@/lib/api';
import { socketClient } from '@/lib/socket';
import { formatWpm, formatAccuracy, formatTime, getInitials, cn } from '@/lib/utils';
import { TypingTest } from '@/components/typing/TypingTest';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import {
  Swords, Target, Gamepad2, Users, Clock, Crown, Loader2,
  AlertCircle, ArrowLeft, CheckCircle, XCircle, Trophy,
  Zap, Play, Castle,
} from 'lucide-react';

interface MatchPlayer {
  userId: string;
  username: string;
  displayName?: string;
  avatarUrl?: string;
  wpm?: number;
  accuracy?: number;
  progress?: number;
  isReady: boolean;
  isSpectator: boolean;
  finishedAt?: string;
  rank?: number;
  score?: number;
}

interface Match {
  id: string;
  type: string;
  status: string;
  text?: string;
  duration: number;
  startedAt?: string;
  finishedAt?: string;
  maxPlayers: number;
  minWpm: number;
  maxWpm: number;
  roomCode?: string;
  title?: string;
  players: MatchPlayer[];
}

const typeConfig: Record<string, { label: string; icon: any; color: string }> = {
  race: { label: 'Race', icon: Swords, color: 'from-indigo-500 to-purple-500' },
  accuracy: { label: 'Accuracy', icon: Target, color: 'from-emerald-500 to-teal-500' },
  zen: { label: 'Zen', icon: Gamepad2, color: 'from-orange-500 to-red-500' },
};

function Countdown({ onComplete }: { onComplete: () => void }) {
  const [count, setCount] = useState(5);

  useEffect(() => {
    if (count <= 0) { onComplete(); return; }
    const timer = setTimeout(() => setCount((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [count, onComplete]);

  if (count <= 0) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
      <motion.div
        key={count}
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 1.5, opacity: 0 }}
        transition={{ duration: 0.4 }}
        className="text-8xl font-bold"
      >
        {count}
      </motion.div>
    </div>
  );
}

function ResultScreen({ match, myUserId }: { match: Match; myUserId?: string }) {
  const finished = [...match.players]
    .filter((p) => p.rank != null)
    .sort((a, b) => (a.rank || 0) - (b.rank || 0));

  const cfg = typeConfig[match.type] || typeConfig.race;
  const [showAnimation, setShowAnimation] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setShowAnimation(false), 1500);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 15 }}
        className="text-center"
      >
        <div className={`inline-flex rounded-2xl bg-gradient-to-br ${cfg.color} p-4 mb-4`}>
          <Trophy className="h-10 w-10 text-white" />
        </div>
        <h1 className="text-3xl font-bold">Race Complete!</h1>
        <p className="text-muted-foreground mt-1">
          {finished[0]?.displayName || finished[0]?.username} takes the crown
        </p>
      </motion.div>

      <div className="space-y-2">
        {finished.map((player, i) => {
          const isMe = player.userId === myUserId;
          const rankColors = ['text-yellow-500', 'text-gray-400', 'text-orange-600'];
          const rowDelay = i * 0.1;

          return (
            <motion.div
              key={player.userId}
              initial={{ opacity: 0, x: showAnimation ? (isMe ? 0 : -20) : 0 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: rowDelay, duration: 0.3 }}
            >
              <Card className={cn(isMe && 'border-primary/50 bg-primary/5')}>
                <CardContent className="p-4">
                  <div className="flex items-center gap-4">
                    <div className="flex flex-col items-center w-10">
                      {i < 3 ? (
                        <Crown className={cn('h-6 w-6', rankColors[i])} />
                      ) : (
                        <span className="text-lg font-bold text-muted-foreground">#{player.rank}</span>
                      )}
                    </div>
                    <Avatar className="h-10 w-10 border-2 border-background">
                      {player.avatarUrl ? <AvatarImage src={player.avatarUrl} /> : null}
                      <AvatarFallback>{getInitials(player.displayName || player.username)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate flex items-center gap-2">
                        {player.displayName || player.username}
                        {isMe && <Badge variant="secondary" className="text-[10px]">You</Badge>}
                      </p>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><Zap className="h-3 w-3" />{formatWpm(player.wpm || 0)}</span>
                        <span className="flex items-center gap-1"><Target className="h-3 w-3" />{formatAccuracy(player.accuracy || 0)}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold">{player.score || 0}</p>
                      <p className="text-[10px] text-muted-foreground">score</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      <div className="flex justify-center gap-3">
        <Button variant="outline" onClick={() => window.location.href = '/multiplayer'}>
          Back to Lobby
        </Button>
        <Button onClick={() => window.location.href = '/multiplayer'}>
          Play Again
        </Button>
      </div>
    </div>
  );
}

function LiveStandings({ players, myUserId }: { players: MatchPlayer[]; myUserId?: string }) {
  const sorted = useMemo(
    () => [...players].sort((a, b) => (b.progress || 0) - (a.progress || 0)),
    [players],
  );

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm flex items-center gap-2">
          <Users className="h-4 w-4 text-primary" />
          Live Standings
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {sorted.map((player, i) => {
          const isMe = player.userId === myUserId;
          return (
            <div key={player.userId} className={cn('rounded-lg p-3 transition-colors', isMe && 'bg-primary/5')}>
              <div className="flex items-center gap-3 mb-1.5">
                <span className="w-5 text-xs font-bold text-muted-foreground text-center">#{i + 1}</span>
                <Avatar className="h-7 w-7">
                  {player.avatarUrl ? <AvatarImage src={player.avatarUrl} /> : null}
                  <AvatarFallback className="text-[9px]">{getInitials(player.displayName || player.username)}</AvatarFallback>
                </Avatar>
                <span className="flex-1 text-sm font-medium truncate">{player.displayName || player.username}</span>
                <span className="text-sm font-mono font-medium">{formatWpm(player.wpm || 0)}</span>
              </div>
              <Progress value={player.progress || 0} className="h-1.5" />
              <div className="flex justify-between mt-0.5">
                <span className="text-[10px] text-muted-foreground">{Math.round(player.progress || 0)}%</span>
                {player.accuracy != null && (
                  <span className="text-[10px] text-muted-foreground">{formatAccuracy(player.accuracy)}</span>
                )}
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

export default function MatchPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const matchId = params?.id as string;

  const [myUserId, setMyUserId] = useState<string>('');
  const [matchData, setMatchData] = useState<Match | null>(null);
  const [phase, setPhase] = useState<'loading' | 'waiting' | 'countdown' | 'typing' | 'results'>('loading');
  const [countdownDone, setCountdownDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['match', matchId],
    queryFn: () => multiplayerApi.getMatch(matchId),
    enabled: !!matchId,
    refetchInterval: phase === 'waiting' ? 3000 : false,
  });

  useEffect(() => {
    if (data?.data?.data) {
      setMatchData(data.data.data);
      const match = data.data.data;
      if (match.status === 'in-progress' && phase === 'waiting') setPhase('countdown');
      if (match.status === 'finished' && phase !== 'results') setPhase('results');
      if (match.status === 'waiting' && phase === 'loading') setPhase('waiting');
      setError(null);
    }
  }, [data, phase]);

  useEffect(() => {
    if (isError) setError('Failed to load match details');
  }, [isError]);

  useEffect(() => {
    const token = getAccessToken();
    if (!token || !matchId) return;

    const socket = socketClient.connectTyping(token);
    socket.emit('match:join', { matchId });

    socket.on('player_joined', (payload: { userId: string }) => {
      refetch();
      toast.info('A player joined the match');
    });

    socket.on('player_left', (payload: { userId: string }) => {
      refetch();
      toast.info('A player left the match');
    });

    socket.on('match_start', () => {
      setPhase('countdown');
      refetch();
    });

    socket.on('match_end', (payload: { match: Match }) => {
      setMatchData(payload.match);
      setPhase('results');
      queryClient.invalidateQueries({ queryKey: ['match', matchId] });
    });

    socket.on('progress_update', (payload: { userId: string; wpm: number; accuracy: number; progress: number }) => {
      setMatchData((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          players: prev.players.map((p) =>
            p.userId === payload.userId
              ? { ...p, wpm: payload.wpm, accuracy: payload.accuracy, progress: payload.progress }
              : p,
          ),
        };
      });
    });

    return () => {
      socket.off('player_joined');
      socket.off('player_left');
      socket.off('match_start');
      socket.off('match_end');
      socket.off('progress_update');
      socket.emit('match:leave', { matchId });
    };
  }, [matchId, refetch, queryClient]);

  useEffect(() => {
    const token = getAccessToken();
    if (!token) return;
    const payload = JSON.parse(atob(token.split('.')[1]));
    setMyUserId(payload.sub);
  }, []);

  const hostUserId = matchData?.players?.[0]?.userId;

  const joinMutation = useMutation({
    mutationFn: () => multiplayerApi.joinMatch(matchId),
    onSuccess: () => refetch(),
    onError: (err: any) => toast.error(err?.response?.data?.error?.message || 'Failed to join'),
  });

  const startMutation = useMutation({
    mutationFn: () => multiplayerApi.submitResult(matchId, { wpm: 0, accuracy: 0, progress: 0, errors: 0 }),
    onSuccess: () => refetch(),
    onError: (err: any) => toast.error(err?.response?.data?.error?.message || 'Failed to start'),
  });

  const handleStartMatch = useCallback(async () => {
    try {
      const res = await multiplayerApi.submitResult(matchId, { wpm: 0, accuracy: 0, progress: 0, errors: 0 });
      setPhase('countdown');
    } catch {
      toast.error('Only the host can start the match');
    }
  }, [matchId]);

  const handleTypingComplete = useCallback(async (result: any) => {
    try {
      await multiplayerApi.submitResult(matchId, {
        wpm: result.wpm,
        accuracy: result.accuracy,
        progress: 100,
        errors: result.characters.incorrect,
      });
      const socket = socketClient.getTyping();
      if (socket) {
        socket.emit('progress_update', {
          matchId,
          wpm: result.wpm,
          accuracy: result.accuracy,
          progress: 100,
        });
      }
    } catch {
      toast.error('Failed to submit result');
    }
  }, [matchId]);

  const handleStartCountdown = useCallback(async () => {
    setPhase('typing');
  }, []);

  const isParticipant = useMemo(
    () => matchData?.players?.some((p) => p.userId === myUserId),
    [matchData, myUserId],
  );
  const isHost = useMemo(() => hostUserId === myUserId, [hostUserId, myUserId]);
  const allReady = useMemo(
    () => matchData?.players?.every((p) => p.isReady) && (matchData?.players?.length || 0) >= 2,
    [matchData],
  );
  const matchDuration = matchData?.duration || 60;

  if (isLoading || (!matchData && !error)) {
    return (
      <div className="space-y-4 max-w-4xl mx-auto p-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 p-12 text-center max-w-md mx-auto">
        <AlertCircle className="h-12 w-12 text-destructive" />
        <h2 className="text-xl font-semibold">Match Not Found</h2>
        <p className="text-muted-foreground">{error}</p>
        <div className="flex gap-3">
          <Button variant="outline" onClick={() => refetch()}>Retry</Button>
          <Button onClick={() => router.push('/multiplayer')}>Back to Lobby</Button>
        </div>
      </div>
    );
  }

  if (phase === 'results') {
    return (
      <div className="p-4">
        <ResultScreen match={matchData!} myUserId={myUserId} />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto p-4">
      {phase === 'countdown' && !countdownDone && (
        <Countdown onComplete={() => { setCountdownDone(true); handleStartCountdown(); }} />
      )}

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => router.push('/multiplayer')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold">{matchData?.title || 'Match Room'}</h1>
              {matchData && (
                <Badge variant={matchData.status === 'in-progress' ? 'success' : 'default'}>
                  {matchData.status === 'in-progress' ? 'In Progress' : 'Waiting'}
                </Badge>
              )}
            </div>
            {matchData && (
              <p className="text-sm text-muted-foreground">
                {typeConfig[matchData.type]?.label} · {matchData.players?.length || 0}/{matchData.maxPlayers} players · {formatTime(matchDuration)}
              </p>
            )}
          </div>
        </div>

        {phase === 'waiting' && !isParticipant && (
          <Button onClick={() => joinMutation.mutate()} disabled={joinMutation.isPending} className="gap-2">
            {joinMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Join Match
          </Button>
        )}

        {phase === 'waiting' && isHost && (
          <Button
            onClick={handleStartMatch}
            disabled={!allReady || startMutation.isPending}
            className="gap-2"
          >
            {startMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            Start Match
          </Button>
        )}
      </div>

      {phase === 'waiting' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-4 w-4 text-primary" />
              Players ({matchData?.players.length || 0}/{matchData?.maxPlayers})
            </CardTitle>
            <CardDescription>Waiting for players to join and ready up</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
              {matchData?.players.map((player, i) => {
                const isMe = player.userId === myUserId;
                const isHostPlayer = i === 0;
                return (
                  <motion.div
                    key={player.userId}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                  >
                    <Card className={cn(isMe && 'border-primary/30')}>
                      <CardContent className="p-4 flex items-center gap-3">
                        <Avatar className="h-10 w-10">
                          {player.avatarUrl ? <AvatarImage src={player.avatarUrl} /> : null}
                          <AvatarFallback>{getInitials(player.displayName || player.username)}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate flex items-center gap-1.5">
                            {player.displayName || player.username}
                            {isMe && <Badge variant="outline" className="text-[9px] px-1">You</Badge>}
                            {isHostPlayer && <Castle className="h-3 w-3 text-yellow-500" />}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {player.isReady ? 'Ready' : 'Not Ready'}
                          </p>
                        </div>
                        {player.isReady && <CheckCircle className="h-5 w-5 text-emerald-500 shrink-0" />}
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </div>

            {(!matchData?.players || matchData.players.length === 0) && (
              <div className="text-center py-8">
                <Users className="h-10 w-10 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm font-medium">No players yet</p>
                <p className="text-xs text-muted-foreground">Share the room code with friends</p>
                {matchData?.roomCode && (
                  <Badge variant="outline" className="mt-2 text-base px-4 py-1 tracking-widest">
                    {matchData.roomCode}
                  </Badge>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {phase === 'typing' && (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Gamepad2 className="h-4 w-4 text-primary" />
                  Type the text below
                </CardTitle>
              </CardHeader>
              <CardContent>
                <TypingTest
                  text={matchData?.text || 'The quick brown fox jumps over the lazy dog. This is a sample text for the multiplayer typing race. Type as fast and accurately as you can to beat your opponents!'}
                  mode="timed"
                  duration={matchDuration}
                  onComplete={handleTypingComplete}
                />
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-1">
            <LiveStandings players={matchData?.players || []} myUserId={myUserId} />
          </div>
        </div>
      )}
    </div>
  );
}
