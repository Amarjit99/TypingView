'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { multiplayerApi, getAccessToken } from '@/lib/api';
import { socketClient } from '@/lib/socket';
import { formatWpm, formatAccuracy, formatTime, getInitials, cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { RaceResults } from '@/components/game/RaceResults';
import {
  Swords, Target, Users, Clock, Crown, Loader2,
  AlertCircle, ArrowLeft, Zap, Trophy, Send,
  Flame, Shield, Snowflake, Gauge, Star,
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

interface ChatMessage {
  id: string;
  userId: string;
  username: string;
  displayName?: string;
  message: string;
  timestamp: number;
}

function ProgressBar({ value, color, isMe, showGlow }: {
  value: number;
  color: string;
  isMe?: boolean;
  showGlow?: boolean;
}) {
  return (
    <div className={cn('relative h-3 rounded-full overflow-hidden bg-white/5', isMe && 'ring-1 ring-primary/30')}>
      <motion.div
        className={cn('h-full rounded-full transition-all', color)}
        initial={{ width: 0 }}
        animate={{ width: `${Math.min(value, 100)}%` }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
      />
      {showGlow && value > 0 && value < 100 && (
        <motion.div
          className={cn('absolute top-0 h-full w-4 rounded-full blur-sm', color)}
          animate={{ left: [`${Math.min(value, 100) - 4}%`, `${Math.min(value, 100)}%`, `${Math.min(value, 100) - 4}%`] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        />
      )}
    </div>
  );
}

function RaceTrack({ players, myUserId, phase }: {
  players: MatchPlayer[];
  myUserId?: string;
  phase: string;
}) {
  const sorted = useMemo(
    () => [...players].sort((a, b) => (b.progress || 0) - (a.progress || 0)),
    [players],
  );

  const getProgressColor = (index: number, isMe?: boolean) => {
    if (isMe) return 'bg-gradient-to-r from-cyan-400 to-blue-500';
    if (index === 0) return 'bg-gradient-to-r from-yellow-400 to-yellow-600';
    if (index === 1) return 'bg-gradient-to-r from-gray-300 to-gray-500';
    if (index === 2) return 'bg-gradient-to-r from-orange-400 to-orange-600';
    return 'bg-gradient-to-r from-white/20 to-white/40';
  };

  const positionIcon = (index: number) => {
    if (index === 0) return <Crown className="h-4 w-4 text-yellow-400" />;
    if (index === 1) return <span className="text-xs font-bold text-gray-400">2nd</span>;
    if (index === 2) return <span className="text-xs font-bold text-orange-400">3rd</span>;
    return <span className="text-xs font-bold text-muted-foreground">{index + 1}th</span>;
  };

  return (
    <Card className="border-white/5">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm flex items-center gap-2">
          <Users className="h-4 w-4 text-primary" />
          Race Track
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {sorted.map((player, i) => {
          const isMe = player.userId === myUserId;
          const color = getProgressColor(i, isMe);
          return (
            <motion.div
              key={player.userId}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <div className={cn('flex items-center gap-3 mb-1')}>
                <div className="w-8 flex justify-center shrink-0">
                  {positionIcon(i)}
                </div>
                <Avatar className="h-7 w-7 shrink-0">
                  {player.avatarUrl ? <AvatarImage src={player.avatarUrl} /> : null}
                  <AvatarFallback className="text-[9px]">{getInitials(player.displayName || player.username)}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={cn('text-sm font-medium truncate', isMe && 'text-primary')}>
                      {player.displayName || player.username}
                      {isMe && <Badge variant="secondary" className="text-[9px] px-1 ml-1">You</Badge>}
                    </span>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-sm font-mono font-semibold">
                    {formatWpm(player.wpm || 0)}
                  </span>
                  <span className="text-[10px] text-muted-foreground ml-2">
                    {formatAccuracy(player.accuracy || 0)}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-8 shrink-0" />
                <div className="flex-1">
                  <ProgressBar
                    value={player.progress || 0}
                    color={color}
                    isMe={isMe}
                    showGlow={phase === 'typing' && !player.finishedAt}
                  />
                </div>
                <span className="text-[10px] text-muted-foreground w-10 text-right tabular-nums">
                  {Math.round(player.progress || 0)}%
                </span>
              </div>
            </motion.div>
          );
        })}

        {players.length === 0 && (
          <div className="text-center py-8 text-muted-foreground text-sm">
            Waiting for players...
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function TypingArea({ text, onComplete, onStatsUpdate, disabled, duration }: {
  text: string;
  onComplete: (result: any) => void;
  onStatsUpdate: (stats: any) => void;
  disabled?: boolean;
  duration: number;
}) {
  const [currentPosition, setCurrentPosition] = useState(0);
  const [typedChars, setTypedChars] = useState<string[]>([]);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [isActive, setIsActive] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const currentPositionRef = useRef(0);
  const typedCharsRef = useRef<string[]>([]);
  const startTimeRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const statsIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isFinishedRef = useRef(false);

  const resetState = useCallback(() => {
    setCurrentPosition(0);
    setTypedChars([]);
    setStartTime(null);
    setIsActive(false);
    setElapsed(0);
    currentPositionRef.current = 0;
    typedCharsRef.current = [];
    startTimeRef.current = null;
    isFinishedRef.current = false;
    if (timerRef.current) clearInterval(timerRef.current);
    if (statsIntervalRef.current) clearInterval(statsIntervalRef.current);
    timerRef.current = null;
    statsIntervalRef.current = null;
  }, []);

  useEffect(() => {
    resetState();
  }, [text, resetState]);

  const chars = useMemo(() => {
    return Array.from(text).map((char, i) => {
      let status: 'pending' | 'current' | 'correct' | 'incorrect' = 'pending';
      if (i === currentPosition && !isFinishedRef.current) status = 'current';
      else if (i < currentPosition) status = typedChars[i] === char ? 'correct' : 'incorrect';
      return { char, status };
    });
  }, [text, currentPosition, typedChars]);

  const calcStats = useCallback(() => {
    const now = startTimeRef.current ? Date.now() : 0;
    const elapsedMinutes = startTimeRef.current ? Math.max((now - startTimeRef.current) / 60000, 0.0001) : 0;
    let correct = 0;
    let errors = 0;
    const pos = currentPositionRef.current;
    const typed = typedCharsRef.current;
    for (let i = 0; i < pos && i < text.length; i++) {
      if (typed[i] === text[i]) correct++;
      else errors++;
    }
    const extra = pos > text.length ? pos - text.length : 0;
    errors += extra;
    const totalTyped = pos;
    const wpm = (correct / 5) / elapsedMinutes;
    const accuracy = totalTyped > 0 ? (correct / totalTyped) * 100 : 100;
    const progress = text.length > 0 ? (pos / text.length) * 100 : 0;
    return { wpm, accuracy, progress, elapsed: elapsedMinutes * 60, errors, totalTyped, correct };
  }, [text]);

  useEffect(() => {
    if (!isActive || disabled) return;

    timerRef.current = setInterval(() => {
      if (startTimeRef.current) setElapsed((Date.now() - startTimeRef.current) / 1000);
    }, 100);

    statsIntervalRef.current = setInterval(() => {
      if (startTimeRef.current) onStatsUpdate(calcStats());
    }, 200);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (statsIntervalRef.current) clearInterval(statsIntervalRef.current);
    };
  }, [isActive, disabled, onStatsUpdate, calcStats]);

  const finish = useCallback(() => {
    if (isFinishedRef.current) return;
    isFinishedRef.current = true;
    if (timerRef.current) clearInterval(timerRef.current);
    if (statsIntervalRef.current) clearInterval(statsIntervalRef.current);
    setIsActive(false);
    const stats = calcStats();
    onComplete({
      wpm: Math.round(stats.wpm * 10) / 10,
      accuracy: Math.round(stats.accuracy * 10) / 10,
      progress: 100,
      errors: stats.errors,
      characters: { total: stats.totalTyped, correct: stats.correct, incorrect: stats.errors },
      elapsed: stats.elapsed,
    });
  }, [calcStats, onComplete]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (isFinishedRef.current || disabled) return;
    if (e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt' || e.key === 'Meta' || e.key === 'CapsLock' || e.key === 'Tab' || e.key === 'Escape') return;

    if (!startTimeRef.current && (e.key.length === 1 || e.key === 'Backspace')) {
      startTimeRef.current = Date.now();
      setStartTime(startTimeRef.current);
      setIsActive(true);
    }

    if (e.key === 'Backspace') {
      e.preventDefault();
      if (currentPositionRef.current > 0) {
        currentPositionRef.current--;
        setCurrentPosition(currentPositionRef.current);
        typedCharsRef.current = typedCharsRef.current.slice(0, currentPositionRef.current);
        setTypedChars([...typedCharsRef.current]);
      }
      return;
    }

    if (e.key.length === 1) {
      e.preventDefault();
      const newPos = currentPositionRef.current + 1;
      currentPositionRef.current = newPos;
      typedCharsRef.current = [...typedCharsRef.current, e.key];
      setCurrentPosition(newPos);
      setTypedChars([...typedCharsRef.current]);
      if (newPos >= text.length) finish();
    }
  }, [text, disabled, finish]);

  useEffect(() => {
    if (!disabled && containerRef.current && !isActive) {
      containerRef.current.focus();
    }
  }, [text, disabled, isActive]);

  return (
    <div
      ref={containerRef}
      tabIndex={disabled ? -1 : 0}
      role="textbox"
      aria-label="Typing area"
      onKeyDown={handleKeyDown}
      onClick={() => containerRef.current?.focus()}
      className={cn(
        'relative cursor-text select-none rounded-lg border bg-card p-5 font-mono text-lg leading-relaxed outline-none min-h-[140px] transition-colors whitespace-pre-wrap break-all',
        'focus:border-primary/50 focus:ring-1 focus:ring-primary/20',
        isActive ? 'border-primary/30' : 'border-white/5',
        disabled && 'opacity-50 cursor-not-allowed',
      )}
    >
      {chars.map((c, i) => (
        <span
          key={i}
          className={cn(
            'relative rounded-sm transition-colors duration-75',
            c.status === 'current' && !isFinishedRef.current && 'bg-primary/20 text-foreground border-l-[2px] border-primary',
            c.status === 'correct' && 'text-foreground',
            c.status === 'incorrect' && 'text-destructive bg-destructive/15',
            c.status === 'pending' && 'text-muted-foreground/30',
          )}
        >
          {c.char === ' ' ? '\u00A0' : c.char}
        </span>
      ))}
      {!isActive && !disabled && text && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <p className="text-sm text-muted-foreground/50">Click here or start typing to begin...</p>
        </div>
      )}
    </div>
  );
}

function LiveStats({ wpm, accuracy, streak, progress, wpmTrend, powerUps, onActivatePowerUp }: {
  wpm: number;
  accuracy: number;
  streak: number;
  progress: number;
  wpmTrend?: 'up' | 'down' | 'stable';
  powerUps?: { id: string; name: string; icon: string; count: number; active?: boolean }[];
  onActivatePowerUp?: (id: string) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <Card className="border-white/5 col-span-1">
        <CardContent className="p-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">WPM</p>
              <p className="text-2xl font-bold tabular-nums">{Math.round(wpm)}</p>
            </div>
            <div className={cn(
              'flex items-center gap-0.5 text-xs',
              wpmTrend === 'up' ? 'text-green-400' : wpmTrend === 'down' ? 'text-red-400' : 'text-muted-foreground',
            )}>
              {wpmTrend === 'up' && '↑'}
              {wpmTrend === 'down' && '↓'}
              {wpmTrend === 'stable' && '→'}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-white/5 col-span-1">
        <CardContent className="p-3">
          <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Accuracy</p>
          <p className="text-2xl font-bold tabular-nums">{accuracy.toFixed(1)}%</p>
        </CardContent>
      </Card>

      <Card className="border-white/5 col-span-1">
        <CardContent className="p-3">
          <div className="flex items-center gap-1.5">
            <Flame className="h-3.5 w-3.5 text-orange-500" />
            <div>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Streak</p>
              <p className="text-lg font-bold tabular-nums">{streak}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-white/5 col-span-1">
        <CardContent className="p-3">
          <div className="flex items-center gap-1.5">
            <Gauge className="h-3.5 w-3.5 text-cyan-400" />
            <div>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Progress</p>
              <p className="text-lg font-bold tabular-nums">{Math.round(progress)}%</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {powerUps && powerUps.length > 0 && (
        <Card className="border-white/5 col-span-2">
          <CardContent className="p-3">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2">Power-ups</p>
            <div className="flex gap-2">
              {powerUps.map((pu) => (
                <button
                  key={pu.id}
                  onClick={() => onActivatePowerUp?.(pu.id)}
                  disabled={pu.count === 0 || pu.active}
                  className={cn(
                    'flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all',
                    pu.active
                      ? 'border-primary bg-primary/10 text-primary'
                      : pu.count > 0
                        ? 'border-white/10 hover:bg-white/5 hover:border-white/20'
                        : 'border-white/5 text-muted-foreground/50 cursor-not-allowed',
                  )}
                >
                  <Star className="h-3 w-3" />
                  {pu.name}
                  <span className="text-[10px] text-muted-foreground">x{pu.count}</span>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function ChatPanel({ messages, onSend, myUserId }: {
  messages: ChatMessage[];
  onSend: (msg: string) => void;
  myUserId?: string;
}) {
  const [input, setInput] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    if (!input.trim()) return;
    onSend(input.trim());
    setInput('');
  };

  return (
    <Card className="border-white/5 flex flex-col h-[300px]">
      <CardHeader className="pb-2 shrink-0">
        <CardTitle className="text-xs flex items-center gap-2">
          <Users className="h-3.5 w-3.5 text-primary" />
          Race Chat
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 overflow-y-auto space-y-1.5 px-3 py-0">
        <div className="min-h-0">
          {messages.map((msg) => {
            const isMe = msg.userId === myUserId;
            return (
              <div key={msg.id} className={cn('flex gap-1.5 text-xs', isMe && 'justify-end')}>
                <span className={cn(
                  'max-w-[80%] rounded-lg px-2 py-1',
                  isMe ? 'bg-primary/10 text-primary' : 'bg-white/5',
                )}>
                  {!isMe && (
                    <span className="font-medium text-muted-foreground mr-1">
                      {msg.displayName || msg.username}:
                    </span>
                  )}
                  {msg.message}
                </span>
              </div>
            );
          })}
          <div ref={chatEndRef} />
        </div>
      </CardContent>
      <div className="p-2 border-t border-white/5 shrink-0 flex gap-1.5">
        <Input
          placeholder="Chat..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          className="h-8 text-xs bg-white/5 border-white/10"
        />
        <Button size="icon" className="h-8 w-8 shrink-0" onClick={handleSend} disabled={!input.trim()}>
          <Send className="h-3.5 w-3.5" />
        </Button>
      </div>
    </Card>
  );
}

function CountdownOverlay({ count, onComplete }: { count: number; onComplete: () => void }) {
  useEffect(() => {
    if (count <= 0) { onComplete(); return; }
    const timer = setTimeout(onComplete, count * 1000);
    return () => clearTimeout(timer);
  }, [count, onComplete]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
    >
      <AnimatePresence mode="wait">
        {count > 0 && (
          <motion.div
            key={count}
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 1.5, opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="text-9xl font-bold tabular-nums"
          >
            {count}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default function ArenaMatchPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const matchId = params?.id as string;

  const [myUserId, setMyUserId] = useState('');
  const [matchData, setMatchData] = useState<Match | null>(null);
  const [phase, setPhase] = useState<'loading' | 'lobby' | 'countdown' | 'typing' | 'results'>('loading');
  const [countdown, setCountdown] = useState(3);
  const [error, setError] = useState<string | null>(null);

  const [myWpm, setMyWpm] = useState(0);
  const [myAccuracy, setMyAccuracy] = useState(100);
  const [myStreak, setMyStreak] = useState(0);
  const [myProgress, setMyProgress] = useState(0);
  const [wpmTrend, setWpmTrend] = useState<'up' | 'down' | 'stable'>('stable');
  const [myFinalStats, setMyFinalStats] = useState<any>(null);

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  const [results, setResults] = useState<any[]>([]);

  useEffect(() => {
    const token = getAccessToken();
    if (!token) return;
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      setMyUserId(payload.sub);
    } catch { /* ignore */ }
  }, []);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['arena-match', matchId],
    queryFn: () => multiplayerApi.getMatch(matchId),
    enabled: !!matchId,
    refetchInterval: phase === 'lobby' ? 3000 : phase === 'typing' ? 1000 : false,
  });

  useEffect(() => {
    if (data?.data?.data) {
      const match = data.data.data;
      setMatchData(match);
      if (match.status === 'in-progress' && (phase === 'loading' || phase === 'lobby'))
        setPhase('typing');
      if (match.status === 'finished')
        setPhase('results');
      if (match.status === 'waiting' && phase === 'loading')
        setPhase('lobby');
      setError(null);
    }
  }, [data, phase]);

  useEffect(() => {
    if (isError) setError('Failed to load match');
  }, [isError]);

  useEffect(() => {
    const token = getAccessToken();
    if (!token || !matchId) return;

    const socket = socketClient.connectTyping(token);
    socket.emit('join_match', { matchId });

    socket.on('player_joined', () => refetch());
    socket.on('player_left', () => refetch());
    socket.on('match_started', (payload: any) => {
      setCountdown(payload.countdown ?? 3);
      setPhase('countdown');
      refetch();
    });
    socket.on('match_ended', (payload: any) => {
      if (payload.results) setResults(payload.results);
      setPhase('results');
      refetch();
    });
    socket.on('player_progress', (payload: any) => {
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
      socket.off('match_started');
      socket.off('match_ended');
      socket.off('player_progress');
    };
  }, [matchId, refetch]);

  const prevWpmRef = useRef(0);
  const handleStatsUpdate = useCallback((stats: any) => {
    setMyWpm(stats.wpm);
    setMyAccuracy(stats.accuracy);
    setMyProgress(stats.progress);
    if (stats.wpm > prevWpmRef.current) setWpmTrend('up');
    else if (stats.wpm < prevWpmRef.current) setWpmTrend('down');
    else setWpmTrend('stable');
    prevWpmRef.current = stats.wpm;
    setMyStreak(Math.floor(stats.correct / 5));

    const socket = socketClient.getTyping();
    if (socket?.connected && matchId) {
      socket.emit('typing_progress', {
        matchId,
        wpm: Math.round(stats.wpm),
        accuracy: Math.round(stats.accuracy * 100) / 100,
        progress: stats.progress,
      });
    }
  }, [matchId]);

  const handleTypingComplete = useCallback(async (result: any) => {
    setMyFinalStats(result);
    try {
      const res = await multiplayerApi.submitResult(matchId, {
        wpm: result.wpm,
        accuracy: result.accuracy,
        progress: 100,
        errors: result.errors,
      });
      const socket = socketClient.getTyping();
      if (socket?.connected) {
        socket.emit('typing_progress', {
          matchId,
          wpm: result.wpm,
          accuracy: result.accuracy,
          progress: 100,
        });
      }
      setPhase('results');
    } catch {
      toast.error('Failed to submit result');
    }
  }, [matchId]);

  const handleCountdownComplete = () => {
    setPhase('typing');
  };

  const handleSendChat = useCallback((msg: string) => {
    const chatMsg: ChatMessage = {
      id: `${Date.now()}-${Math.random()}`,
      userId: myUserId,
      username: '',
      message: msg,
      timestamp: Date.now(),
    };
    setChatMessages((prev) => [...prev, chatMsg]);

    const socket = socketClient.getTyping();
    if (socket?.connected) {
      socket.emit('match:chat', { matchId, message: msg });
    }
  }, [myUserId, matchId]);

  const isParticipant = matchData?.players?.some((p) => p.userId === myUserId);
  const isHost = matchData?.players?.[0]?.userId === myUserId;

  const handleJoinMatch = async () => {
    try {
      await multiplayerApi.joinMatch(matchId);
      refetch();
    } catch {
      toast.error('Failed to join match');
    }
  };

  const handleStartMatch = async () => {
    try {
      const socket = socketClient.getTyping();
      if (socket?.connected) {
        socket.emit('match_start', {
          matchId,
          countdown: 3,
          text: matchData?.text || 'The quick brown fox jumps over the lazy dog. Typing races test your speed and accuracy. Stay focused and type each word carefully. Every keystroke counts in the battle for the top spot!',
        });
      }
      setPhase('countdown');
    } catch {
      toast.error('Only the host can start the match');
    }
  };

  const powerUps = [
    { id: 'frenzy', name: 'Frenzy', icon: '🔥', count: 2 },
    { id: 'slowmo', name: 'SlowMo', icon: '❄️', count: 1 },
    { id: 'shield', name: 'Shield', icon: '🛡️', count: 1 },
  ];

  const resultsPlayers = useMemo(() => {
    if (results.length > 0) return results;
    if (!matchData?.players) return [];
    return matchData.players
      .filter((p) => p.rank != null)
      .sort((a, b) => (a.rank || 0) - (b.rank || 0))
      .map((p) => ({
        userId: p.userId,
        username: p.username,
        displayName: p.displayName,
        avatarUrl: p.avatarUrl,
        wpm: p.wpm || 0,
        accuracy: p.accuracy || 0,
        progress: p.progress || 0,
        score: p.score || 0,
        rank: p.rank || 0,
      }));
  }, [results, matchData]);

  const isAllFinished = useMemo(() => {
    if (!matchData?.players) return false;
    return matchData.players.length > 0 && matchData.players.every((p) => p.finishedAt);
  }, [matchData]);

  if (isLoading || (!matchData && !error)) {
    return (
      <div className="space-y-4 max-w-6xl mx-auto p-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-48 w-full rounded-xl" />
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
        <Button onClick={() => router.push('/arena')}>Back to Arena</Button>
      </div>
    );
  }

  if (phase === 'results') {
    return (
      <div className="p-4">
        <RaceResults
          results={resultsPlayers}
          myUserId={myUserId}
          myStats={myFinalStats ? {
            wpm: myFinalStats.wpm,
            accuracy: myFinalStats.accuracy,
            streak: myStreak,
            powerUpsUsed: 0,
            characters: myFinalStats.characters || { total: 0, correct: 0, incorrect: 0 },
            time: myFinalStats.elapsed || 0,
            xpEarned: 150,
            goldEarned: 25,
            gemsEarned: 5,
          } : undefined}
          onPlayAgain={() => router.push('/arena')}
          onBackToLobby={() => router.push('/arena')}
          onRematch={() => router.push('/arena')}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4 max-w-6xl mx-auto p-4">
      <AnimatePresence>
        {phase === 'countdown' && (
          <CountdownOverlay count={countdown} onComplete={handleCountdownComplete} />
        )}
      </AnimatePresence>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => router.push('/arena')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold">{matchData?.title || 'Arena Match'}</h1>
              <Badge variant={phase === 'typing' ? 'default' : 'secondary'} className="text-[10px]">
                {phase === 'typing' ? 'In Progress' : 'Waiting'}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              {matchData?.players?.length || 0}/{matchData?.maxPlayers || 6} players
              {matchData?.duration ? ` · ${formatTime(matchData.duration)}` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {phase === 'lobby' && !isParticipant && (
            <Button size="sm" onClick={handleJoinMatch}>
              Join Match
            </Button>
          )}
          {phase === 'lobby' && isHost && (
            <Button size="sm" onClick={handleStartMatch} className="gap-1.5">
              <Zap className="h-3.5 w-3.5" />
              Start Race
            </Button>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          {phase === 'lobby' && (
            <Card className="border-white/5">
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <Users className="h-4 w-4 text-primary" />
                  Players ({matchData?.players?.length || 0}/{matchData?.maxPlayers || 6})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-2">
                  {matchData?.players?.map((player, i) => {
                    const isMe = player.userId === myUserId;
                    const isHostPlayer = i === 0;
                    return (
                      <div key={player.userId} className={cn('flex items-center gap-2 rounded-lg border p-3', isMe && 'border-primary/30')}>
                        <Avatar className="h-8 w-8">
                          {player.avatarUrl ? <AvatarImage src={player.avatarUrl} /> : null}
                          <AvatarFallback className="text-[9px]">{getInitials(player.displayName || player.username)}</AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium truncate">
                            {player.displayName || player.username}
                            {isMe && <span className="text-[9px] text-primary ml-1">(You)</span>}
                            {isHostPlayer && <Crown className="h-2.5 w-2.5 text-yellow-500 inline ml-1" />}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {(phase === 'typing' || phase === 'lobby') && (
            <RaceTrack players={matchData?.players || []} myUserId={myUserId} phase={phase} />
          )}

          {phase === 'typing' && (
            <div>
              <TypingArea
                text={matchData?.text || 'The quick brown fox jumps over the lazy dog. Typing races test your speed and accuracy. Stay focused and type each word carefully.'}
                onComplete={handleTypingComplete}
                onStatsUpdate={handleStatsUpdate}
                disabled={phase !== 'typing'}
                duration={matchData?.duration || 60}
              />
            </div>
          )}
        </div>

        <div className="space-y-4">
          {phase === 'typing' && (
            <>
              <LiveStats
                wpm={myWpm}
                accuracy={myAccuracy}
                streak={myStreak}
                progress={myProgress}
                wpmTrend={wpmTrend}
                powerUps={powerUps}
                onActivatePowerUp={(id) => toast.info(`Activated ${id}`)}
              />
              <ChatPanel
                messages={chatMessages}
                onSend={handleSendChat}
                myUserId={myUserId}
              />
            </>
          )}

          {phase === 'lobby' && (
            <Card className="border-white/5">
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <Clock className="h-4 w-4 text-primary" />
                  Ready Check
                </CardTitle>
              </CardHeader>
              <CardContent className="text-center py-6 text-sm text-muted-foreground">
                {isHost
                  ? 'Press "Start Race" when all players are ready'
                  : 'Waiting for the host to start the race...'}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
