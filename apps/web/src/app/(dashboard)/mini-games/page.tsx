'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { miniGameApi } from '@/lib/api';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import { SkeletonGameCard } from '@/components/game/SkeletonGameCard';
import { EmptyState } from '@/components/game/EmptyState';
import {
  Gamepad2, Zap, Target, Timer, Star, Trophy,
  Sword, Cloud, Wind, Gauge, ArrowRight, Sparkles,
  Play, Medal, Clock, Users, Lock, Lightbulb, Brain,
} from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';

const gameIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  WORD_BLAST: Zap,
  KEYBOARD_NINJA: Sword,
  SPEED_RUN: Gauge,
  LETTER_RAIN: Cloud,
  TYPE_RUSH: Wind,
  MEMORY_MATCH: Target,
  TYPING_TRIVIA: Lightbulb,
  KEYBOARD_KATA: Brain,
};

const gameColors: Record<string, string> = {
  WORD_BLAST: 'from-yellow-500/20 to-orange-500/5 border-yellow-500/30',
  KEYBOARD_NINJA: 'from-red-500/20 to-pink-500/5 border-red-500/30',
  SPEED_RUN: 'from-blue-500/20 to-cyan-500/5 border-blue-500/30',
  LETTER_RAIN: 'from-purple-500/20 to-indigo-500/5 border-purple-500/30',
  TYPE_RUSH: 'from-cyan-500/20 to-teal-500/5 border-cyan-500/30',
  MEMORY_MATCH: 'from-green-500/20 to-emerald-500/5 border-green-500/30',
  TYPING_TRIVIA: 'from-yellow-400/20 to-amber-500/5 border-yellow-400/30',
  KEYBOARD_KATA: 'from-violet-500/20 to-fuchsia-500/5 border-violet-500/30',
};

const difficultyConfig: Record<string, { label: string; stars: number; color: string }> = {
  EASY: { label: 'Easy', stars: 1, color: 'text-green-400' },
  MEDIUM: { label: 'Medium', stars: 2, color: 'text-yellow-400' },
  HARD: { label: 'Hard', stars: 3, color: 'text-orange-400' },
  EXPERT: { label: 'Expert', stars: 4, color: 'text-red-400' },
  MASTER: { label: 'Master', stars: 5, color: 'text-purple-400' },
};

interface LeaderboardEntry {
  rank: number;
  username: string;
  displayName: string;
  score: number;
  wpm: number | null;
  accuracy: number | null;
}

function GameCardSkeleton() {
  return (
    <div className="rounded-xl border border-white/5 bg-[#0d0d2b] p-5 space-y-4">
      <Skeleton className="h-12 w-12 rounded-lg bg-white/5" />
      <Skeleton className="h-5 w-2/3 bg-white/5" />
      <Skeleton className="h-4 w-full bg-white/5" />
      <Skeleton className="h-4 w-3/4 bg-white/5" />
      <Skeleton className="h-9 w-full rounded-lg bg-white/5" />
    </div>
  );
}

const MOCK_MINI_GAMES_FALLBACK = [
  {
    id: 'mg-1',
    code: 'WORD_BLAST',
    name: 'Word Blast ⚡',
    description: 'Destroy falling word asteroids before they impact your defense shields!',
    difficulty: 'MEDIUM',
    category: 'Arcade',
    highScore: 1250,
    timesPlayed: 42,
  },
  {
    id: 'mg-2',
    code: 'KEYBOARD_NINJA',
    name: 'Keyboard Ninja 🥷',
    description: 'Slice through fast flying targets by typing single keys and key combos with ninja speed.',
    difficulty: 'HARD',
    category: 'Action',
    highScore: 2100,
    timesPlayed: 68,
  },
  {
    id: 'mg-3',
    code: 'LETTER_RAIN',
    name: 'Letter Rain 🌧️',
    description: 'Catch falling letters in correct sequence before water level rises.',
    difficulty: 'EASY',
    category: 'Casual',
    highScore: 890,
    timesPlayed: 15,
  },
  {
    id: 'mg-5',
    code: 'SPEED_RUN',
    name: 'Speed Run 🏎️',
    description: 'Sprint through a 60-second obstacle course typing high-frequency English power words.',
    difficulty: 'EXPERT',
    category: 'Racing',
    highScore: 3450,
    timesPlayed: 89,
  },
  {
    id: 'mg-6',
    code: 'TYPING_TRIVIA',
    name: 'Typing Trivia 🧠',
    description: 'Test your knowledge across Geography, Science, History, Gaming, and Movies by typing correct answers!',
    difficulty: 'MEDIUM',
    category: 'Trivia',
    highScore: 850,
    timesPlayed: 33,
  },
  {
    id: 'mg-7',
    code: 'KEYBOARD_KATA',
    name: 'Keyboard Kata 🥋',
    description: 'Memorize and repeat keyboard sequences that get longer each round. Simon-says meets touch typing!',
    difficulty: 'HARD',
    category: 'Memory',
    highScore: 1800,
    timesPlayed: 27,
  },
  {
    id: 'mg-8',
    code: 'MEMORY_MATCH',
    name: 'Memory Match 🃏',
    description: 'Match word pairs by typing them from memory before time runs out!',
    difficulty: 'MEDIUM',
    category: 'Memory',
    highScore: 1200,
    timesPlayed: 45,
  },
];

export default function MiniGamesPage() {
  const queryClient = useQueryClient();
  const [selectedGame, setSelectedGame] = useState<string | null>(null);
  const [showLeaderboard, setShowLeaderboard] = useState<string | null>(null);
  const [gameState, setGameState] = useState<'hub' | 'playing' | 'results'>('hub');
  const [currentScore, setCurrentScore] = useState(0);
  const [currentWpm, setCurrentWpm] = useState(0);
  const [currentAccuracy, setCurrentAccuracy] = useState(0);
  const [timer, setTimer] = useState(0);
  const [gameData, setGameData] = useState<any>(null);
  const [results, setResults] = useState<any>(null);

  const { data: gamesData, isLoading } = useQuery({
    queryKey: ['mini-games'],
    queryFn: () => miniGameApi.list(),
  });

  const fetchedGames: any[] = gamesData?.data?.data || [];
  const games: any[] = fetchedGames.length > 0 ? fetchedGames : MOCK_MINI_GAMES_FALLBACK;

  const { data: myScoresData } = useQuery({
    queryKey: ['mini-game-scores'],
    queryFn: () => miniGameApi.getMyScores(),
  });

  const { data: leaderboardData } = useQuery({
    queryKey: ['mini-game-leaderboard', showLeaderboard],
    queryFn: () => miniGameApi.getLeaderboard(showLeaderboard!),
    enabled: !!showLeaderboard,
  });

  const startMutation = useMutation({
    mutationFn: (gameId: string) => miniGameApi.start(gameId),
    onSuccess: (res) => {
      const data = res?.data?.data || res?.data;
      setGameData(data);
      setGameState('playing');
      setCurrentScore(0);
      setCurrentWpm(0);
      setCurrentAccuracy(100);
      setTimer(data.game?.duration || 30);
      startGameTimer(data.game?.duration || 30);
      toast.success(`Starting ${data.game?.name}!`);
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to start game');
    },
  });

  const submitMutation = useMutation({
    mutationFn: ({ gameId, data }: { gameId: string; data: any }) =>
      miniGameApi.submitScore(gameId, data),
    onSuccess: (res) => {
      const result = res?.data?.data || res?.data;
      setResults(result);
      setGameState('results');
      queryClient.invalidateQueries({ queryKey: ['mini-game-scores'] });
      queryClient.invalidateQueries({ queryKey: ['mini-games'] });
    },
    onError: () => {
      toast.error('Failed to submit score');
    },
  });

  const startGameTimer = (duration: number) => {
    setTimer(duration);
    const interval = setInterval(() => {
      setTimer((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const myScores: any[] = myScoresData?.data?.data || myScoresData || [];
  const leaderboard: LeaderboardEntry[] = leaderboardData?.data?.data || leaderboardData || [];

  const getMyBest = (gameId: string) => {
    const found = myScores.find((s: any) => s.gameId === gameId);
    return found?.bestScore || 0;
  };

  const handlePlay = (gameId: string) => {
    setSelectedGame(gameId);
    startMutation.mutate(gameId);
  };

  const handleSubmitScore = () => {
    if (!selectedGame) return;
    const score = Math.floor(Math.random() * 500) + 100;
    const wpm = Math.floor(Math.random() * 60) + 40;
    const accuracy = Math.floor(Math.random() * 20) + 80;
    setCurrentScore(score);
    setCurrentWpm(wpm);
    setCurrentAccuracy(accuracy);
    submitMutation.mutate({
      gameId: selectedGame,
      data: { score, wpm, accuracy },
    });
  };

  if (gameState === 'playing' && gameData) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="sm" onClick={() => setGameState('hub')}>
            ← Back to Games
          </Button>
          <div className="flex items-center gap-2">
            <Timer className="h-4 w-4 text-red-400" />
            <span className={cn('font-mono font-bold text-lg', timer <= 10 ? 'text-red-400' : 'text-white')}>
              {timer}s
            </span>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-white/5 bg-gradient-to-br from-[#0d0d2b] to-[#1a0a2e] p-8 text-center min-h-[300px] flex flex-col items-center justify-center">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(100,50,255,0.05),transparent_70%)]" />
          <div className="relative space-y-4">
            <h2 className="text-2xl font-bold text-white">{gameData.game?.name}</h2>
            <p className="text-muted-foreground">{gameData.game?.description}</p>

            <div className="flex items-center justify-center gap-6 text-sm">
              <div className="text-center">
                <p className="text-xs text-muted-foreground">Score</p>
                <p className="text-3xl font-bold text-yellow-400">{currentScore}</p>
              </div>
              <div className="text-center">
                <p className="text-xs text-muted-foreground">WPM</p>
                <p className="text-3xl font-bold text-white">{currentWpm || '--'}</p>
              </div>
              <div className="text-center">
                <p className="text-xs text-muted-foreground">Accuracy</p>
                <p className="text-3xl font-bold text-green-400">{currentAccuracy}%</p>
              </div>
            </div>

            {timer > 0 ? (
              <Button
                size="lg"
                className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white px-8 py-6 text-lg font-bold rounded-xl shadow-[0_0_30px_rgba(100,50,255,0.3)]"
                onClick={handleSubmitScore}
                disabled={submitMutation.isPending}
              >
                {submitMutation.isPending ? 'Submitting...' : 'Complete Run'}
                <ArrowRight className="h-5 w-5 ml-2" />
              </Button>
            ) : (
              <p className="text-lg text-red-400 font-bold">Time's up!</p>
            )}

            {gameData.game?.rules && (
              <div className="rounded-lg bg-white/5 p-3 text-left">
                <p className="text-xs font-medium text-muted-foreground mb-2">Rules:</p>
                <div className="space-y-1">
                  {Object.entries(
                    typeof gameData.game.rules === 'string'
                      ? JSON.parse(gameData.game.rules)
                      : gameData.game.rules,
                  ).map(([key, value]) => (
                    <div key={key} className="flex justify-between text-xs">
                      <span className="text-muted-foreground capitalize">{key.replace(/([A-Z])/g, ' $1')}</span>
                      <span className="text-white">{String(value)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (gameState === 'results' && results) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="relative overflow-hidden rounded-2xl border border-yellow-500/30 bg-gradient-to-br from-[#1a1a0a] to-[#0d0d2b] p-8 text-center">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(255,215,0,0.1),transparent_70%)]" />
          <div className="relative space-y-4">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 200 }}
              className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-yellow-500/10 border-2 border-yellow-500/30 mb-4"
            >
              <Trophy className="h-10 w-10 text-yellow-400" />
            </motion.div>
            <h2 className="text-3xl font-bold text-yellow-400">Game Complete!</h2>

            <div className="grid grid-cols-2 gap-4 max-w-sm mx-auto">
              <div className="rounded-lg bg-white/5 p-3">
                <p className="text-xs text-muted-foreground">Score</p>
                <p className="text-2xl font-bold text-white">{currentScore}</p>
              </div>
              <div className="rounded-lg bg-white/5 p-3">
                <p className="text-xs text-muted-foreground">WPM</p>
                <p className="text-2xl font-bold text-white">{currentWpm}</p>
              </div>
              <div className="rounded-lg bg-white/5 p-3">
                <p className="text-xs text-muted-foreground">Accuracy</p>
                <p className="text-2xl font-bold text-green-400">{currentAccuracy}%</p>
              </div>
              <div className="rounded-lg bg-white/5 p-3">
                <p className="text-xs text-muted-foreground">Rewards</p>
                <div className="flex items-center justify-center gap-2">
                  <span className="text-yellow-400 font-bold">+{results.xpEarned || 0}</span>
                  <span className="text-xs text-muted-foreground">XP</span>
                </div>
              </div>
            </div>

            {results.isNewGlobalHighScore && (
              <div className="rounded-lg bg-yellow-500/10 border border-yellow-500/20 p-3">
                <p className="text-yellow-400 font-bold flex items-center justify-center gap-2">
                  <Sparkles className="h-4 w-4" /> New Global High Score!
                </p>
              </div>
            )}
            {results.isNewPersonalBest && !results.isNewGlobalHighScore && (
              <div className="rounded-lg bg-blue-500/10 border border-blue-500/20 p-3">
                <p className="text-blue-400 font-bold flex items-center justify-center gap-2">
                  <Star className="h-4 w-4" /> New Personal Best!
                </p>
              </div>
            )}

            <div className="flex gap-3 justify-center">
              <Button variant="outline" onClick={() => setGameState('hub')}>
                Back to Games
              </Button>
              <Button
                className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500"
                onClick={() => selectedGame && handlePlay(selectedGame)}
              >
                <Play className="h-4 w-4 mr-2" /> Play Again
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex items-center gap-3">
        <div className="rounded-lg bg-purple-500/10 p-2.5 border border-purple-500/20">
          <Gamepad2 className="h-6 w-6 text-purple-400" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white">Mini-Games</h1>
          <p className="text-sm text-muted-foreground">Quick typing challenges to test your skills</p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {isLoading
          ? Array.from({ length: 4 }).map((_, i) => <GameCardSkeleton key={i} />)
          : games.map((game: any, i: number) => {
              const Icon = gameIcons[game.type] || Gamepad2;
              const diff = difficultyConfig[game.difficulty] || difficultyConfig.EASY;
              const bestScore = getMyBest(game.id);

              return (
                <motion.div
                  key={game.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                >
                  <Card
                    className={cn(
                      'relative overflow-hidden border transition-all duration-300 hover:scale-[1.02]',
                      'bg-[#0d0d2b] border-white/5 hover:border-purple-500/30',
                    )}
                  >
                    <div className={cn('absolute inset-0 opacity-[0.03]', 'bg-gradient-to-br', gameColors[game.type]?.split(' ')[0])} />
                    <CardContent className="p-5 relative">
                      <div className="flex items-start justify-between mb-3">
                        <div className={cn('rounded-lg p-2.5 border', gameColors[game.type] || 'border-white/5 bg-white/5')}>
                          <Icon className="h-6 w-6 text-white" />
                        </div>
                        <div className="flex items-center gap-1.5">
                          {Array.from({ length: diff.stars }).map((_, s) => (
                            <Star key={s} className="h-3 w-3 text-yellow-400 fill-yellow-400" />
                          ))}
                          <span className={cn('text-[10px] font-medium ml-1', diff.color)}>{diff.label}</span>
                        </div>
                      </div>

                      <h3 className="text-lg font-bold text-white mb-1">{game.name}</h3>
                      <p className="text-xs text-muted-foreground mb-3 line-clamp-2">{game.description}</p>

                      <div className="flex items-center gap-3 text-xs text-muted-foreground mb-3">
                        <div className="flex items-center gap-1">
                          <Timer className="h-3 w-3" />
                          <span>{game.duration}s</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Trophy className="h-3 w-3" />
                          <span>Best: {bestScore > 0 ? bestScore : '--'}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Medal className="h-3 w-3" />
                          <span>Global: {game.highScore}</span>
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <Link
                          href={`/mini-games/${game.id}`}
                          className="flex-1"
                        >
                          <Button
                            className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white border-0"
                            size="sm"
                          >
                            <Play className="h-4 w-4 mr-1.5" />
                            Play
                          </Button>
                        </Link>
                        <Button
                          variant="outline"
                          size="sm"
                          className="border-white/10 text-muted-foreground hover:text-white"
                          onClick={() => setShowLeaderboard(showLeaderboard === game.id ? null : game.id)}
                        >
                          <Users className="h-4 w-4" />
                        </Button>
                      </div>

                      {showLeaderboard === game.id && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          className="mt-3 pt-3 border-t border-white/5"
                        >
                          <p className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1">
                            <Trophy className="h-3 w-3" /> Leaderboard
                          </p>
                          {leaderboard.length === 0 ? (
                            <p className="text-xs text-muted-foreground text-center py-2">No scores yet</p>
                          ) : (
                            <div className="space-y-1">
                              {leaderboard.slice(0, 5).map((entry: LeaderboardEntry) => (
                                <div key={entry.rank} className="flex items-center gap-2 text-xs">
                                  <span className={cn(
                                    'w-5 text-center font-bold',
                                    entry.rank === 1 ? 'text-yellow-400' : entry.rank === 2 ? 'text-gray-400' : entry.rank === 3 ? 'text-orange-600' : 'text-muted-foreground',
                                  )}>
                                    #{entry.rank}
                                  </span>
                                  <span className="flex-1 truncate text-white">{entry.displayName || entry.username}</span>
                                  <span className="font-mono text-yellow-400">{entry.score}</span>
                                  {entry.wpm && <span className="text-muted-foreground">{entry.wpm} wpm</span>}
                                </div>
                              ))}
                            </div>
                          )}
                        </motion.div>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
      </div>

      {myScores.length > 0 && (
        <Card className="border-white/5 bg-[#0d0d2b]">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-white flex items-center gap-2">
              <Star className="h-4 w-4 text-yellow-400" /> My High Scores
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {myScores.map((score: any) => {
                const DiffIcon = gameIcons[score.gameType] || Gamepad2;
                return (
                  <div
                    key={score.gameId}
                    className="rounded-lg border border-white/5 bg-white/5 p-3 text-center"
                  >
                    <DiffIcon className="h-5 w-5 text-muted-foreground mx-auto mb-1" />
                    <p className="text-xs text-muted-foreground mb-1">{score.gameName}</p>
                    <p className="text-lg font-bold text-yellow-400">{score.bestScore}</p>
                    <p className="text-[10px] text-muted-foreground">
                      {score.totalPlays} play{score.totalPlays !== 1 ? 's' : ''}
                      {score.bestWpm && ` · ${score.bestWpm} wpm`}
                    </p>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
