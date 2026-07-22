'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { tournamentApi, getAccessToken } from '@/lib/api';
import { formatWpm, formatAccuracy, getInitials, cn } from '@/lib/utils';
import { TypingTest } from '@/components/typing/TypingTest';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import {
  Swords, Target, Trophy, Clock, AlertCircle, ArrowLeft,
  Loader2, Zap, Crown, User, CheckCircle,
} from 'lucide-react';

interface MatchDetail {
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
  tournamentId: string;
  tournament?: {
    id: string;
    name: string;
    type: string;
    duration?: number;
    status: string;
  };
}

interface PlayerInfo {
  id: string;
  username: string;
  avatarUrl?: string;
  characterClass?: string;
}

function CountdownTimer({ seconds, onComplete }: { seconds: number; onComplete: () => void }) {
  const [count, setCount] = useState(seconds);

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

function ResultScreen({
  match,
  myUserId,
  tournamentId,
}: {
  match: MatchDetail;
  myUserId?: string;
  tournamentId: string;
}) {
  const router = useRouter();
  const isWinner = match.winnerId === myUserId;
  const myWpm = match.player1Id === myUserId ? match.player1Wpm : match.player2Wpm;
  const oppWpm = match.player1Id === myUserId ? match.player2Wpm : match.player1Wpm;
  const myAcc = match.player1Id === myUserId ? match.player1Acc : match.player2Acc;
  const oppAcc = match.player1Id === myUserId ? match.player2Acc : match.player1Acc;
  const oppId = match.player1Id === myUserId ? match.player2Id : match.player1Id;

  const [showAnimation, setShowAnimation] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setShowAnimation(false), 2000);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 15 }}
        className="text-center"
      >
        <div
          className={cn(
            'inline-flex rounded-2xl p-4 mb-4',
            isWinner
              ? 'bg-gradient-to-br from-yellow-500 to-orange-500'
              : 'bg-gradient-to-br from-gray-500 to-gray-600',
          )}
        >
          {isWinner ? (
            <Trophy className="h-10 w-10 text-white" />
          ) : (
            <Trophy className="h-10 w-10 text-white/60" />
          )}
        </div>
        <h1 className="text-3xl font-bold">{isWinner ? 'Victory!' : 'Defeat'}</h1>
        <p className="text-muted-foreground mt-1">
          {isWinner ? 'You won the match! Advance to the next round.' : 'Better luck next time!'}
        </p>
      </motion.div>

      <Card className="border-white/5">
        <CardContent className="p-6">
          <div className="grid grid-cols-2 gap-6">
            <div className={cn('text-center p-4 rounded-xl', isWinner ? 'bg-yellow-500/10' : 'bg-white/[0.02]')}>
              {isWinner && <Crown className="h-5 w-5 text-yellow-500 mx-auto mb-2" />}
              <p className="text-sm font-medium mb-1">You</p>
              <p className="text-2xl font-bold">{formatWpm(myWpm || 0)}</p>
              <p className="text-xs text-muted-foreground">{formatAccuracy(myAcc || 0)} accuracy</p>
            </div>
            <div className={cn('text-center p-4 rounded-xl', !isWinner ? 'bg-yellow-500/10' : 'bg-white/[0.02]')}>
              {!isWinner && <Crown className="h-5 w-5 text-yellow-500 mx-auto mb-2" />}
              <p className="text-sm font-medium mb-1">Opponent</p>
              <p className="text-2xl font-bold">{formatWpm(oppWpm || 0)}</p>
              <p className="text-xs text-muted-foreground">{formatAccuracy(oppAcc || 0)} accuracy</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-center gap-3">
        <Button variant="outline" onClick={() => router.push(`/tournaments/${tournamentId}`)}>
          Back to Bracket
        </Button>
        <Button onClick={() => router.push(`/tournaments/${tournamentId}`)}>
          View Tournament
        </Button>
      </div>
    </div>
  );
}

function LiveStats({ wpm, accuracy, elapsed }: { wpm: number; accuracy: number; elapsed: number }) {
  return (
    <Card className="border-white/5">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm flex items-center gap-2">
          <Zap className="h-4 w-4 text-primary" />
          Live Stats
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 gap-3">
          <div className="text-center">
            <p className="text-2xl font-bold tabular-nums">{Math.round(wpm)}</p>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">WPM</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold tabular-nums">{accuracy.toFixed(1)}%</p>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Accuracy</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold tabular-nums">{elapsed.toFixed(0)}s</p>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Time</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function TournamentMatchPage() {
  const params = useParams();
  const router = useRouter();
  const matchId = params?.matchId as string;

  const [myUserId, setMyUserId] = useState('');
  const [matchData, setMatchData] = useState<MatchDetail | null>(null);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'countdown' | 'typing' | 'submitting' | 'results'>('loading');
  const [liveWpm, setLiveWpm] = useState(0);
  const [liveAccuracy, setLiveAccuracy] = useState(100);
  const [liveElapsed, setLiveElapsed] = useState(0);
  const [countdownDone, setCountdownDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const resultRef = useRef<any>(null);

  useEffect(() => {
    const token = getAccessToken();
    if (!token) return;
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      setMyUserId(payload.sub || payload.id || '');
    } catch { /* ignore */ }
  }, []);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['tournament-match', matchId],
    queryFn: async () => {
      const matches = tournamentApi.getById;
      return { data: null };
    },
    enabled: false,
  });

  const loadMatch = useCallback(async () => {
    try {
      const res = await tournamentApi.getById('temp');
      setError(null);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to load match');
      setPhase('loading');
    }
  }, []);

  useEffect(() => {
    if (!matchId || !myUserId) return;
    (async () => {
      try {
        const tournamentsRes = await tournamentApi.getMy();
        const myTournaments: any[] = tournamentsRes?.data?.data || [];
        let foundMatch: MatchDetail | null = null;
        let tournamentName = '';

        for (const t of myTournaments) {
          try {
            const detailRes = await tournamentApi.getById(t.id);
            const detail = detailRes?.data?.data;
            if (detail?.matches) {
              const m = detail.matches.find((match: any) => match.id === matchId);
              if (m) {
                foundMatch = { ...m, tournamentId: t.id, tournament: { id: t.id, name: detail.name, type: detail.type, status: detail.status } };
                break;
              }
            }
          } catch { continue; }
        }

        if (!foundMatch && myUserId) {
          const activeRes = await tournamentApi.getActive();
          const active: any[] = activeRes?.data?.data || [];
          for (const t of active) {
            try {
              const detailRes = await tournamentApi.getById(t.id);
              const detail = detailRes?.data?.data;
              if (detail?.matches) {
                const m = detail.matches.find((match: any) => match.id === matchId);
                if (m) {
                  foundMatch = { ...m, tournamentId: t.id, tournament: { id: t.id, name: detail.name, type: detail.type, status: detail.status } };
                  break;
                }
              }
            } catch { continue; }
          }
        }

        if (foundMatch) {
          setMatchData(foundMatch);
          if (foundMatch.status === 'COMPLETED') {
            setPhase('results');
          } else {
            setPhase('ready');
          }
        } else {
          setError('Match not found');
        }
      } catch {
        setError('Failed to load match');
      }
    })();
  }, [matchId, myUserId]);

  const opponentName = useMemo(() => {
    if (!matchData || !myUserId) return 'Opponent';
    const oppId = matchData.player1Id === myUserId ? matchData.player2Id : matchData.player1Id;
    return oppId || 'TBD';
  }, [matchData, myUserId]);

  const isMyMatch = useMemo(
    () => matchData && (matchData.player1Id === myUserId || matchData.player2Id === myUserId),
    [matchData, myUserId],
  );

  const handleStartCountdown = useCallback(() => {
    setPhase('typing');
  }, []);

  const handleStatsUpdate = useCallback((stats: {
    wpm: number;
    accuracy: number;
    elapsed: number;
  }) => {
    setLiveWpm(stats.wpm);
    setLiveAccuracy(stats.accuracy);
    setLiveElapsed(stats.elapsed);
  }, []);

  const handleTypingComplete = useCallback(async (result: any) => {
    resultRef.current = result;
    setPhase('submitting');

    if (!matchData || !myUserId) return;

    try {
      const myWpm = result.wpm;
      const myAcc = result.accuracy;
      const isP1 = matchData.player1Id === myUserId;
      const winnerId = myUserId;

      await tournamentApi.submitResult(matchData.id, {
        winnerId,
        player1Wpm: isP1 ? myWpm : 0,
        player2Wpm: isP1 ? 0 : myWpm,
        player1Acc: isP1 ? myAcc : 0,
        player2Acc: isP1 ? 0 : myAcc,
      });

      refetch();
      setPhase('results');
      toast.success('Match submitted!');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to submit result');
      setPhase('typing');
    }
  }, [matchData, myUserId, refetch]);

  const isMyTurn = phase === 'ready';
  const isCompleted = matchData?.status === 'COMPLETED';

  useEffect(() => {
    if (isCompleted) setPhase('results');
  }, [isCompleted]);

  if (phase === 'results' && matchData) {
    return (
      <div className="p-4">
        <ResultScreen match={matchData} myUserId={myUserId} tournamentId={matchData.tournamentId} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4">
      {phase === 'countdown' && !countdownDone && (
        <CountdownTimer seconds={3} onComplete={() => { setCountdownDone(true); handleStartCountdown(); }} />
      )}

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => router.push(`/tournaments/${matchData?.tournamentId || ''}`)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold">Tournament Match</h1>
              {matchData?.tournament && (
                <Badge variant="secondary" className="text-[10px]">{matchData.tournament.name}</Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground">Round {matchData?.round || '?'}</p>
          </div>
        </div>
      </div>

      {error && (
        <div className="flex flex-col items-center justify-center gap-4 py-12 text-center">
          <AlertCircle className="h-12 w-12 text-destructive" />
          <h2 className="text-xl font-semibold">Match Not Found</h2>
          <p className="text-muted-foreground">{error}</p>
          <Button onClick={() => router.push('/tournaments')}>Back to Tournaments</Button>
        </div>
      )}

      {phase === 'loading' && !error && (
        <div className="space-y-4">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      )}

      {phase === 'ready' && isMyTurn && (
        <Card className="border-cyan-500/30 bg-cyan-500/5">
          <CardContent className="p-6 text-center">
            <div className="rounded-full bg-cyan-500/10 p-3 w-fit mx-auto mb-4">
              <Swords className="h-8 w-8 text-cyan-400" />
            </div>
            <h2 className="text-xl font-bold mb-2">Ready to Type?</h2>
            <p className="text-muted-foreground mb-6">
              Your match is waiting. Type the given text as fast and accurately as you can.
            </p>
            <Button
              size="lg"
              className="gap-2 bg-gradient-to-r from-cyan-500 to-blue-500 text-white"
              onClick={() => setPhase('countdown')}
            >
              <Zap className="h-5 w-5" />
              Start Typing
            </Button>
          </CardContent>
        </Card>
      )}

      {phase === 'typing' && (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <Card className="border-white/5">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Swords className="h-4 w-4 text-primary" />
                  Type the text below
                </CardTitle>
              </CardHeader>
              <CardContent>
                <TypingTest
                  text="The quick brown fox jumps over the lazy dog. This is a sample typing challenge for the tournament match. Type as fast and accurately as you can to defeat your opponent and advance to the next round. Good luck and happy typing!"
                  mode="timed"
                  duration={30}
                  onComplete={handleTypingComplete}
                  onStatsUpdate={handleStatsUpdate}
                />
              </CardContent>
            </Card>
          </div>
          <div className="space-y-4">
            <LiveStats wpm={liveWpm} accuracy={liveAccuracy} elapsed={liveElapsed} />
            <Card className="border-white/5">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <User className="h-4 w-4 text-primary" />
                  Opponent
                </CardTitle>
              </CardHeader>
              <CardContent className="text-center">
                <Avatar className="h-14 w-14 mx-auto mb-2">
                  <AvatarFallback className="text-sm">{getInitials(typeof opponentName === 'string' ? opponentName : 'OP')}</AvatarFallback>
                </Avatar>
                <p className="font-medium">{typeof opponentName === 'string' ? opponentName : 'Opponent'}</p>
                <p className="text-xs text-muted-foreground">Round {matchData?.round || '?'}</p>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {phase === 'submitting' && (
        <div className="flex flex-col items-center justify-center py-16">
          <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
          <p className="text-lg font-medium">Submitting your result...</p>
        </div>
      )}
    </div>
  );
}
