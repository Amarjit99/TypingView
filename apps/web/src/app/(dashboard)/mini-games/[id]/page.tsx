'use client';

import { use, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { useQuery, useMutation } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { miniGameApi } from '@/lib/api';
import { GameAudioProvider } from '@/components/game/GameAudioProvider';
import { SkeletonGameCard } from '@/components/game/SkeletonGameCard';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Loader2 } from 'lucide-react';
import type { GameStats } from '@/components/game/GameOverlay';
import { toast } from 'sonner';

const GAME_COMPONENTS: Record<string, ReturnType<typeof dynamic>> = {
  WORD_BLAST: dynamic(() => import('@/components/game/WordBlast'), {
    loading: () => <SkeletonGameCard />,
    ssr: false,
  }),
  KEYBOARD_NINJA: dynamic(() => import('@/components/game/KeyboardNinja'), {
    loading: () => <SkeletonGameCard />,
    ssr: false,
  }),
  SPEED_RUN: dynamic(() => import('@/components/game/SpeedRun'), {
    loading: () => <SkeletonGameCard />,
    ssr: false,
  }),
  LETTER_RAIN: dynamic(() => import('@/components/game/LetterRain'), {
    loading: () => <SkeletonGameCard />,
    ssr: false,
  }),
  TYPE_RUSH: dynamic(() => import('@/components/game/TypeRush'), {
    loading: () => <SkeletonGameCard />,
    ssr: false,
  }),
  MEMORY_MATCH: dynamic(() => import('@/components/game/MemoryMatch'), {
    loading: () => <SkeletonGameCard />,
    ssr: false,
  }),
  TYPING_TRIVIA: dynamic(() => import('@/components/game/TypingTrivia'), {
    loading: () => <SkeletonGameCard />,
    ssr: false,
  }),
  KEYBOARD_KATA: dynamic(() => import('@/components/game/KeyboardKata'), {
    loading: () => <SkeletonGameCard />,
    ssr: false,
  }),
};

export default function MiniGamePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();

  const { data: gameData, isLoading, error } = useQuery({
    queryKey: ['mini-game', id],
    queryFn: () => miniGameApi.start(id),
  });

  const submitMutation = useMutation({
    mutationFn: (stats: GameStats) => miniGameApi.submitScore(id, {
      score: stats.score,
      wpm: stats.wpm,
      accuracy: stats.accuracy,
    }),
    onSuccess: (res) => {
      const result = res?.data?.data || res?.data;
      if (result?.xpEarned) {
        toast.success(`+${result.xpEarned} XP earned!`);
      }
    },
    onError: () => {
      toast.error('Failed to submit score');
    },
  });

  const handleComplete = useCallback((stats: GameStats) => {
    submitMutation.mutate(stats);
  }, [submitMutation]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 text-cyan-400 animate-spin" />
          <p className="text-muted-foreground">Loading game...</p>
        </div>
      </div>
    );
  }

  if (error || !gameData) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center space-y-4">
          <p className="text-red-400">Failed to load game</p>
          <Button variant="outline" onClick={() => router.push('/mini-games')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Mini-Games
          </Button>
        </div>
      </div>
    );
  }

  const data = gameData?.data?.data || gameData?.data || gameData;
  const game = data?.game || data;
  const gameType = game?.type || game?.gameType || 'WORD_BLAST';
  const duration = game?.duration || 30;

  const GameComponent = GAME_COMPONENTS[gameType];

  if (!GameComponent) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center space-y-4">
          <p className="text-yellow-400">Game type not supported: {gameType}</p>
          <Button variant="outline" onClick={() => router.push('/mini-games')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Mini-Games
          </Button>
        </div>
      </div>
    );
  }

  return (
    <GameAudioProvider>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-4"
      >
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push('/mini-games')}
            className="text-muted-foreground hover:text-white"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <h1 className="pixel-text text-sm text-cyan-400">
            {game?.name || 'Mini-Game'}
          </h1>
          <div className="w-20" />
        </div>

        <GameComponent
          gameId={id}
          duration={duration}
          onComplete={handleComplete}
        />
      </motion.div>
    </GameAudioProvider>
  );
}
