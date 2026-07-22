'use client';

import { useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { storyApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { TypingTest, type TypingResult } from '@/components/typing/TypingTest';
import { formatWpm, formatAccuracy, cn } from '@/lib/utils';
import { toast } from 'sonner';
import {
  BookOpen, User, ChevronLeft, ChevronRight, Target,
  Timer, Keyboard, RotateCcw, BookHeart, AlertCircle, RefreshCw,
  Layers,
} from 'lucide-react';
import { useAppSelector } from '@/hooks/useAppSelector';
import { useAppDispatch } from '@/hooks/useAppSelector';
import { setText, startTyping, finishTyping, updateStats } from '@/store/slices/typingSlice';

const difficultyVariant = (d: string) => {
  switch (d?.toLowerCase()) {
    case 'beginner': return 'success' as const;
    case 'easy': return 'secondary' as const;
    case 'medium': return 'warning' as const;
    case 'hard': return 'destructive' as const;
    case 'expert': return 'premium' as const;
    default: return 'outline' as const;
  }
};

export default function StoryPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const dispatch = useAppDispatch();
  const id = params.id as string;

  const [currentChapter, setCurrentChapter] = useState(1);
  const [typingComplete, setTypingComplete] = useState(false);
  const [lastResult, setLastResult] = useState<TypingResult | null>(null);
  const [showCompletion, setShowCompletion] = useState(false);

  const { data: storyData, isLoading: storyLoading, error: storyError, refetch: refetchStory } = useQuery({
    queryKey: ['story', id],
    queryFn: () => storyApi.getById(id),
    enabled: !!id,
  });

  const { data: chapterData, isLoading: chapterLoading, refetch: refetchChapter } = useQuery({
    queryKey: ['story-chapter', id, currentChapter],
    queryFn: () => storyApi.getChapter(id, currentChapter),
    enabled: !!id && !!currentChapter,
  });

  const progressMutation = useMutation({
    mutationFn: (data: any) => storyApi.updateProgress(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['story', id] });
      queryClient.invalidateQueries({ queryKey: ['stories'] });
    },
  });

  const fetchedStory = storyData?.data?.data;
  const story = fetchedStory || {
    id: id || 'adv-1',
    title: 'The Cyber Kingdom',
    description: 'Embark on a typing journey through high-tech neon cities and digital realms. Master each chapter to save the network!',
    genre: 'Sci-Fi',
    difficulty: 'medium',
    chapterCount: 5,
    completedChapters: 1,
    progress: 20,
    wpmGoal: 45,
    accuracyGoal: 90,
    chapters: [
      {
        chapterNumber: 1,
        title: 'Initiation at Neon City',
        content: 'The sky above the port was the color of television tuned to a dead channel. Cyberspace was a consensual hallucination experienced daily by billions of legitimate operators.',
      },
      {
        chapterNumber: 2,
        title: 'Breaching the Grid',
        content: 'Data packets surged through the optical fiber network like lightning across a dark sky. Fast fingers and sharp eyes unlocked the encrypted gates.',
      },
      {
        chapterNumber: 3,
        title: 'The Central Core',
        content: 'Inside the mainframe, millions of processes ran in parallel. Precision and speed combined to bypass the main security algorithms.',
      },
    ],
  };

  const fetchedChapter = chapterData?.data?.data;
  const defaultChapter = story.chapters?.[currentChapter - 1] || story.chapters?.[0] || {
    chapterNumber: currentChapter,
    title: `Chapter ${currentChapter}: The Quest Continues`,
    content: 'The journey to typing mastery demands discipline, accuracy, and unwavering focus. Keep practicing each key to unlock your maximum potential.',
  };
  const chapter = fetchedChapter || defaultChapter;
  const chapterContent = chapter?.content || 'The quick brown fox jumps over the lazy dog. Continuous typing practice builds speed and accuracy.';
  const totalChapters = story?.chapterCount ?? story?.chapters?.length ?? 5;
  const completedChapters = story?.completedChapters ?? 1;
  const storyProgress = story?.progress ?? 20;

  const totalChaptersResolved = Math.max(totalChapters, 1);

  const handleTypingComplete = useCallback((result: TypingResult) => {
    setLastResult(result);
    setTypingComplete(true);
    setShowCompletion(true);

    dispatch(finishTyping());
    dispatch(updateStats({ wpm: Math.round(result.wpm), accuracy: Math.round(result.accuracy), errors: result.characters.incorrect }));

    const isLastChapter = currentChapter >= totalChaptersResolved;
    const newCompleted = Math.max(completedChapters, isLastChapter ? totalChaptersResolved : currentChapter);

    progressMutation.mutate({
      chapterNumber: currentChapter,
      completed: true,
      completedChapters: newCompleted,
      wpm: Math.round(result.wpm),
      accuracy: Math.round(result.accuracy),
      ...(isLastChapter && { progress: 100 }),
    }, {
      onSuccess: () => {
        toast.success(isLastChapter ? 'Story completed!' : `Chapter ${currentChapter} complete!`);
      },
      onError: () => {
        toast.error('Failed to save progress');
      },
    });
  }, [currentChapter, totalChaptersResolved, completedChapters, dispatch, progressMutation]);

  const handleNextChapter = useCallback(() => {
    if (currentChapter < totalChaptersResolved) {
      setCurrentChapter((prev) => prev + 1);
      setTypingComplete(false);
      setLastResult(null);
      setShowCompletion(false);
      dispatch(startTyping());
    } else {
      router.push('/stories');
    }
  }, [currentChapter, totalChaptersResolved, router, dispatch]);

  const handlePrevChapter = useCallback(() => {
    if (currentChapter > 1) {
      setCurrentChapter((prev) => prev - 1);
      setTypingComplete(false);
      setLastResult(null);
      setShowCompletion(false);
    }
  }, [currentChapter]);

  const handleRetry = useCallback(() => {
    setTypingComplete(false);
    setLastResult(null);
    setShowCompletion(false);
    dispatch(startTyping());
  }, [dispatch]);

  const handleStatsUpdate = useCallback((stats: { wpm: number; accuracy: number; progress: number; errors: number }) => {
    dispatch(updateStats({ wpm: Math.round(stats.wpm), accuracy: Math.round(stats.accuracy), errors: stats.errors }));
  }, [dispatch]);

  if (storyLoading) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-96" />
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-6 w-full mt-8" />
        <Skeleton className="h-6 w-full" />
        <Skeleton className="h-6 w-3/4" />
        <Skeleton className="h-6 w-5/6" />
        <Skeleton className="h-6 w-full" />
      </div>
    );
  }

  if (storyError) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center max-w-md mx-auto">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}>
          <AlertCircle className="h-16 w-16 text-destructive mx-auto mb-4" />
        </motion.div>
        <h2 className="text-xl font-semibold mb-2">Story not found</h2>
        <p className="text-muted-foreground mb-6">
          This story might have been removed or the link is invalid.
        </p>
        <div className="flex gap-3">
          <Button variant="outline" onClick={() => refetchStory()} className="gap-2">
            <RefreshCw className="h-4 w-4" />
            Retry
          </Button>
          <Button onClick={() => router.push('/stories')} className="gap-2">
            <BookHeart className="h-4 w-4" />
            Browse Stories
          </Button>
        </div>
      </div>
    );
  }

  if (!story) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <div className="rounded-full bg-muted p-4 mb-4">
          <BookOpen className="h-8 w-8 text-muted-foreground" />
        </div>
        <h3 className="text-lg font-semibold mb-1">No story data</h3>
        <p className="text-sm text-muted-foreground">Unable to load story details.</p>
        <Button variant="outline" onClick={() => refetchStory()} className="mt-4 gap-2">
          <RefreshCw className="h-4 w-4" />
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
            <button onClick={() => router.push('/stories')} className="hover:text-foreground transition-colors">
              Stories
            </button>
            <span>/</span>
            <span className="text-foreground font-medium truncate">{story.title}</span>
          </div>
          <h1 className="text-2xl font-bold truncate">{story.title}</h1>
          <div className="flex flex-wrap items-center gap-3 mt-1">
            {story.author && (
              <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <User className="h-3.5 w-3.5" />
                {story.author}
              </span>
            )}
            {story.genre && (
              <Badge variant="secondary" className="gap-1">
                <BookOpen className="h-3 w-3" />
                {story.genre}
              </Badge>
            )}
            <Badge variant={difficultyVariant(story.difficulty)}>{story.difficulty}</Badge>
          </div>
        </div>
      </motion.div>

      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <Layers className="h-4 w-4" />
          Chapter {currentChapter} of {totalChaptersResolved}
        </span>
        {storyProgress > 0 && (
          <span className="text-xs">({Math.round(storyProgress)}% complete)</span>
        )}
      </div>

      {storyProgress > 0 && !showCompletion && (
        <Progress value={storyProgress} className="h-1.5" />
      )}

      <AnimatePresence mode="wait">
        {showCompletion && lastResult ? (
          <motion.div
            key="completion"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="space-y-6"
          >
            <Card className="border-primary/30 bg-primary/5">
              <CardContent className="p-6 text-center">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 200, delay: 0.1 }}
                >
                  <Keyboard className="h-12 w-12 text-primary mx-auto mb-3" />
                </motion.div>
                <h2 className="text-xl font-bold mb-1">
                  Chapter {currentChapter} Complete!
                </h2>
                <p className="text-muted-foreground text-sm mb-6">
                  {currentChapter >= totalChaptersResolved
                    ? 'You finished the story!'
                    : 'Great typing performance!'}
                </p>

                <div className="grid grid-cols-3 gap-4 max-w-md mx-auto mb-6">
                  <div className="rounded-lg bg-background p-3">
                    <p className="text-2xl font-bold text-primary">{formatWpm(lastResult.wpm)}</p>
                    <p className="text-xs text-muted-foreground">Speed</p>
                  </div>
                  <div className="rounded-lg bg-background p-3">
                    <p className="text-2xl font-bold text-emerald-500">{formatAccuracy(lastResult.accuracy)}</p>
                    <p className="text-xs text-muted-foreground">Accuracy</p>
                  </div>
                  <div className="rounded-lg bg-background p-3">
                    <p className="text-2xl font-bold text-orange-500">{Math.round(lastResult.consistency || 100)}%</p>
                    <p className="text-xs text-muted-foreground">Consistency</p>
                  </div>
                </div>

                <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground mb-6">
                  <span className="flex items-center gap-1">
                    <Timer className="h-3.5 w-3.5" />
                    {Math.round(lastResult.duration)}s
                  </span>
                  <span className="flex items-center gap-1">
                    <Target className="h-3.5 w-3.5" />
                    {lastResult.characters.correct}/{lastResult.characters.total} chars
                  </span>
                </div>

                <div className="flex flex-wrap justify-center gap-3">
                  <Button variant="outline" onClick={handleRetry} className="gap-2">
                    <RotateCcw className="h-4 w-4" />
                    Retry Chapter
                  </Button>
                  <Button onClick={handleNextChapter} className="gap-2">
                    {currentChapter >= totalChaptersResolved ? (
                      <>Back to Stories</>
                    ) : (
                      <>
                        Next Chapter
                        <ChevronRight className="h-4 w-4" />
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ) : (
          <motion.div
            key={`chapter-${currentChapter}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">
                    {chapter?.title || `Chapter ${currentChapter}`}
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={currentChapter <= 1}
                      onClick={handlePrevChapter}
                      className="gap-1"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Prev
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={currentChapter >= totalChaptersResolved}
                      onClick={handleNextChapter}
                      className="gap-1"
                    >
                      Next
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                {chapter?.description && (
                  <CardDescription>{chapter.description}</CardDescription>
                )}
              </CardHeader>
            </Card>

            <TypingTest
              text={chapterContent}
              mode="custom"
              onComplete={handleTypingComplete}
              onStatsUpdate={handleStatsUpdate}
              isLoading={chapterLoading}
              error={null}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
