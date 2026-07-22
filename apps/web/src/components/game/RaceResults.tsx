'use client';

import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { AnimatedCounter } from './AnimatedCounter';
import { formatWpm, formatAccuracy, formatTime, getInitials, cn } from '@/lib/utils';
import {
  Trophy, Crown, Medal, Target, Zap, Clock, ArrowUp, ArrowDown,
  Gauge, Swords, Send, Sparkles, ArrowLeft, RotateCcw,
} from 'lucide-react';

interface PlayerResult {
  userId: string;
  username: string;
  displayName?: string;
  avatarUrl?: string;
  wpm: number;
  accuracy: number;
  progress: number;
  score: number;
  rank: number;
}

interface RaceResultsProps {
  results: PlayerResult[];
  myUserId?: string;
  myStats?: {
    wpm: number;
    accuracy: number;
    streak: number;
    powerUpsUsed: number;
    characters: { total: number; correct: number; incorrect: number };
    time: number;
    xpEarned: number;
    goldEarned: number;
    gemsEarned: number;
  };
  onPlayAgain: () => void;
  onBackToLobby: () => void;
  onRematch: () => void;
}

const medalColors = [
  'from-yellow-400 to-yellow-600 shadow-yellow-500/30',
  'from-gray-300 to-gray-500 shadow-gray-400/30',
  'from-orange-400 to-orange-600 shadow-orange-500/30',
];

const medalIcons = [Crown, Medal, Medal];

function Confetti() {
  const pieces = useMemo(() =>
    Array.from({ length: 40 }).map((_, i) => ({
      id: i,
      x: Math.random() * 100,
      delay: Math.random() * 0.5,
      duration: 1 + Math.random() * 1.5,
      size: 4 + Math.random() * 8,
      color: ['#ffd700', '#ff6b6b', '#00d4ff', '#7c3aed', '#22ff66', '#ff3366'][Math.floor(Math.random() * 6)],
      rotation: Math.random() * 360,
    })),
  []);

  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      {pieces.map((piece) => (
        <motion.div
          key={piece.id}
          initial={{ x: `${piece.x}vw`, y: -20, rotate: 0, opacity: 1 }}
          animate={{ y: '100vh', rotate: piece.rotation + 360, opacity: 0 }}
          transition={{ duration: piece.duration, delay: piece.delay, ease: 'easeIn' }}
          className="absolute"
          style={{ width: piece.size, height: piece.size * 0.6, backgroundColor: piece.color, borderRadius: 2 }}
        />
      ))}
    </div>
  );
}

export function RaceResults({
  results,
  myUserId,
  myStats,
  onPlayAgain,
  onBackToLobby,
  onRematch,
}: RaceResultsProps) {
  const sorted = useMemo(() => [...results].sort((a, b) => a.rank - b.rank), [results]);
  const winner = sorted[0];
  const isWinner = winner?.userId === myUserId;
  const [showConfetti, setShowConfetti] = useState(true);
  const [chatMessage, setChatMessage] = useState('');
  const [chatSent, setChatSent] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setShowConfetti(false), 4000);
    return () => clearTimeout(t);
  }, []);

  const ratingChange = useMemo(() => {
    return sorted.map((p) => {
      if (p.rank === 1) return { userId: p.userId, change: '+25', positive: true };
      if (p.rank === 2) return { userId: p.userId, change: '+12', positive: true };
      if (p.rank === 3) return { userId: p.userId, change: '+5', positive: true };
      return { userId: p.userId, change: '-10', positive: false };
    });
  }, [sorted]);

  const me = sorted.find((p) => p.userId === myUserId);
  const comparisonData = useMemo(() => {
    if (!me || !winner) return null;
    return {
      speed: { mine: me.wpm, winner: winner.wpm, label: 'Speed', icon: Zap, max: Math.max(me.wpm, winner.wpm) * 1.2 },
      accuracy: { mine: me.accuracy, winner: winner.accuracy, label: 'Acc.', icon: Target, max: 100 },
      time: { mine: myStats?.time || 0, winner: 0, label: 'Time', icon: Clock, max: Math.max(myStats?.time || 0, 1) * 1.2 },
    };
  }, [me, winner, myStats]);

  const handleSendGG = () => {
    if (!chatMessage.trim()) return;
    setChatSent(true);
  };

  return (
    <>
      {showConfetti && isWinner && <Confetti />}

      <div className="max-w-2xl mx-auto space-y-6">
        <motion.div
          initial={{ scale: 0, y: -40 }}
          animate={{ scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 200, damping: 14 }}
          className="text-center space-y-2"
        >
          <div className="flex justify-center">
            <div className={`rounded-2xl bg-gradient-to-br ${isWinner ? 'from-yellow-400 to-yellow-600' : 'from-indigo-500 to-purple-500'} p-4 shadow-lg`}>
              <Trophy className="h-10 w-10 text-white" />
            </div>
          </div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-white to-white/60 bg-clip-text text-transparent">
            {isWinner ? 'Victory!' : 'Race Complete!'}
          </h1>
          <p className="text-muted-foreground">
            {isWinner ? 'You dominated the competition!' : `${winner?.displayName || winner?.username} takes the crown`}
          </p>
        </motion.div>

        <div className="space-y-2">
          {sorted.map((player, i) => {
            const isMe = player.userId === myUserId;
            const rc = ratingChange.find((r) => r.userId === player.userId);
            const isTop3 = i < 3;
            const MedalIcon = medalIcons[i] || Trophy;

            return (
              <motion.div
                key={player.userId}
                initial={{ opacity: 0, x: -30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 + i * 0.1, duration: 0.3 }}
              >
                <Card className={cn(
                  'border-white/5 overflow-hidden',
                  isMe && 'border-primary/40 bg-primary/[0.03]',
                  isTop3 && 'shadow-lg',
                  i === 0 && medalColors[0].split(' ')[1]?.startsWith('shadow') ? 'shadow-yellow-500/10' : '',
                )}>
                  <div className="p-4">
                    <div className="flex items-center gap-4">
                      <div className="flex flex-col items-center w-10">
                        {isTop3 ? (
                          <div className={cn(
                            'rounded-full bg-gradient-to-br p-1.5',
                            medalColors[i],
                          )}>
                            <MedalIcon className="h-5 w-5 text-white" />
                          </div>
                        ) : (
                          <span className="text-lg font-bold text-muted-foreground">#{player.rank}</span>
                        )}
                      </div>

                      <Avatar className="h-10 w-10 border-2 border-background shrink-0">
                        {player.avatarUrl ? <AvatarImage src={player.avatarUrl} /> : null}
                        <AvatarFallback>{getInitials(player.displayName || player.username)}</AvatarFallback>
                      </Avatar>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium truncate">{player.displayName || player.username}</span>
                          {isMe && <Badge variant="secondary" className="text-[10px] px-1.5">You</Badge>}
                        </div>
                        <div className="flex items-center gap-3 text-xs text-muted-foreground mt-0.5">
                          <span className="flex items-center gap-1">
                            <Zap className="h-3 w-3 text-yellow-500" />
                            {formatWpm(player.wpm || 0)}
                          </span>
                          <span className="flex items-center gap-1">
                            <Target className="h-3 w-3 text-green-500" />
                            {formatAccuracy(player.accuracy || 0)}
                          </span>
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-lg font-bold">{player.score || 0}</div>
                        <div className={cn(
                          'text-xs flex items-center gap-0.5 justify-end',
                          rc?.positive ? 'text-green-400' : 'text-red-400',
                        )}>
                          {rc?.positive ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />}
                          {rc?.change} RP
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </div>

        {myStats && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
          >
            <Card className="border-white/5">
              <div className="p-4">
                <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                  <Gauge className="h-4 w-4 text-primary" />
                  Your Stats
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="text-center">
                    <p className="text-2xl font-bold text-yellow-400">
                      <AnimatedCounter target={Math.round(myStats.wpm)} duration={1500} />
                    </p>
                    <p className="text-xs text-muted-foreground">WPM</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-green-400">
                      <AnimatedCounter target={Math.round(myStats.accuracy * 10) / 10} duration={1500} decimals={1} suffix="%" />
                    </p>
                    <p className="text-xs text-muted-foreground">Accuracy</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-purple-400">
                      <AnimatedCounter target={myStats.streak} duration={1200} />
                    </p>
                    <p className="text-xs text-muted-foreground">Streak</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-cyan-400">
                      <AnimatedCounter target={myStats.characters.correct} duration={1500} />
                    </p>
                    <p className="text-xs text-muted-foreground">Chars</p>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-4 pt-3 border-t border-white/5">
                  <div className="text-center">
                    <p className="text-sm font-semibold">
                      +<AnimatedCounter target={myStats.xpEarned} duration={1000} />
                    </p>
                    <p className="text-[10px] text-muted-foreground">XP Earned</p>
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-semibold text-yellow-500">
                      +<AnimatedCounter target={myStats.goldEarned} duration={1000} />
                    </p>
                    <p className="text-[10px] text-muted-foreground">Gold</p>
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-semibold text-cyan-400">
                      +<AnimatedCounter target={myStats.gemsEarned} duration={1000} />
                    </p>
                    <p className="text-[10px] text-muted-foreground">Gems</p>
                  </div>
                </div>
              </div>
            </Card>
          </motion.div>
        )}

        {comparisonData && me && winner && me.userId !== winner.userId && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.0 }}
          >
            <Card className="border-white/5">
              <div className="p-4">
                <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                  <Swords className="h-4 w-4 text-primary" />
                  Comparison vs Winner
                </h3>
                <div className="space-y-3">
                  {Object.values(comparisonData).map((stat) => {
                    const StatIcon = stat.icon;
                    const minePct = (stat.mine / stat.max) * 100;
                    const winnerPct = (stat.winner / stat.max) * 100;
                    return (
                      <div key={stat.label}>
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="flex items-center gap-1 text-muted-foreground">
                            <StatIcon className="h-3 w-3" />
                            {stat.label}
                          </span>
                          <span className="flex items-center gap-2">
                            <span className="text-foreground">{stat.label === 'Time' ? formatTime(stat.mine) : Math.round(stat.mine)}</span>
                            <span className="text-muted-foreground">vs</span>
                            <span className="text-yellow-400">{stat.label === 'Time' ? formatTime(stat.winner) || '—' : Math.round(stat.winner)}</span>
                          </span>
                        </div>
                        <div className="flex gap-0.5 h-2">
                          <div
                            className="bg-foreground/30 rounded-l-full transition-all"
                            style={{ width: `${minePct}%` }}
                          />
                          <div
                            className="bg-yellow-500/50 rounded-r-full transition-all"
                            style={{ width: `${winnerPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </Card>
          </motion.div>
        )}

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.2 }}
          className="flex items-center gap-2"
        >
          <Input
            placeholder={chatSent ? "GG message sent!" : "Type 'gg!' or a message..."}
            value={chatMessage}
            onChange={(e) => setChatMessage(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSendGG()}
            className="bg-white/5 border-white/10"
            disabled={chatSent}
          />
          <Button
            size="icon"
            onClick={handleSendGG}
            disabled={!chatMessage.trim() || chatSent}
            className="shrink-0"
          >
            <Send className="h-4 w-4" />
          </Button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.4 }}
          className="flex flex-col sm:flex-row gap-3 justify-center"
        >
          <Button
            variant="outline"
            onClick={onBackToLobby}
            className="border-white/10 hover:bg-white/5 gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Lobby
          </Button>
          <Button
            onClick={onPlayAgain}
            className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 gap-2"
          >
            <RotateCcw className="h-4 w-4" />
            Play Again
          </Button>
          <Button
            variant="outline"
            onClick={onRematch}
            className="border-white/10 hover:bg-white/5 gap-2"
          >
            <Swords className="h-4 w-4" />
            Rematch
          </Button>
        </motion.div>
      </div>
    </>
  );
}
