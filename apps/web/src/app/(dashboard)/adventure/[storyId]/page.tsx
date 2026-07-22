'use client';
import { useState, useCallback, useMemo, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { adventureApi } from '@/lib/api';
import { useAppSelector } from '@/hooks/useAppSelector';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { TypingTest, type TypingResult } from '@/components/typing/TypingTest';
import { Badge } from '@/components/ui/badge';
import { formatWpm, formatAccuracy, cn } from '@/lib/utils';
import { toast } from 'sonner';
import {
  BookOpen, ChevronLeft, ChevronRight, Star, Scroll,
  Sparkles, Crown, Swords, Zap, Shield, Timer,
  Target, RotateCcw, Map, Trophy,
} from 'lucide-react';

const NARRATIVE_MILESTONES = [
  { threshold: 0, text: 'The adventure begins... Type carefully!' },
  { threshold: 25, text: 'Good rhythm! The story unfolds before you.' },
  { threshold: 50, text: 'You\'re halfway there! The plot thickens...' },
  { threshold: 75, text: 'Almost there! The final challenge awaits!' },
  { threshold: 90, text: 'The climax approaches! Give it your all!' },
  { threshold: 100, text: 'Incredible! You\'ve conquered this chapter!' },
];

function ChapterCompleteScreen({
  chapter,
  result,
  stars,
  xpEarned,
  goldEarned,
  isLastChapter,
  onNext,
  onRetry,
  onMap,
}: {
  chapter: any;
  result: TypingResult;
  stars: number;
  xpEarned: number;
  goldEarned: number;
  isLastChapter: boolean;
  onNext: () => void;
  onRetry: () => void;
  onMap: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="space-y-6"
    >
      <Card className="border-emerald-500/30 bg-gradient-to-b from-emerald-500/10 to-transparent">
        <CardContent className="p-8 text-center">
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 200, delay: 0.1 }}>
            <Trophy className="h-16 w-16 text-yellow-400 mx-auto mb-4" />
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-2xl font-bold mb-2"
          >
            Chapter Complete!
          </motion.h2>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="flex items-center justify-center gap-1 mb-4"
          >
            {[1, 2, 3].map((s) => (
              <motion.div
                key={s}
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ delay: 0.4 + s * 0.15, type: 'spring' }}
              >
                <Star
                  className={cn(
                    'h-8 w-8',
                    s <= stars ? 'text-yellow-400 fill-yellow-400 drop-shadow-[0_0_8px_rgba(255,215,0,0.5)]' : 'text-gray-600',
                  )}
                />
              </motion.div>
            ))}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="grid grid-cols-3 gap-4 max-w-md mx-auto mb-6"
          >
            <div className="rounded-xl bg-black/20 p-3">
              <p className="text-2xl font-bold text-cyan-400">{formatWpm(result.wpm)}</p>
              <p className="text-xs text-muted-foreground">Speed</p>
            </div>
            <div className="rounded-xl bg-black/20 p-3">
              <p className="text-2xl font-bold text-emerald-400">{formatAccuracy(result.accuracy)}</p>
              <p className="text-xs text-muted-foreground">Accuracy</p>
            </div>
            <div className="rounded-xl bg-black/20 p-3">
              <p className="text-2xl font-bold text-orange-400">{Math.round(result.consistency || 100)}%</p>
              <p className="text-xs text-muted-foreground">Consistency</p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="flex items-center justify-center gap-4 mb-6"
          >
            <div className="flex items-center gap-1.5 text-sm bg-yellow-500/10 rounded-full px-4 py-1.5 border border-yellow-500/20">
              <Sparkles className="h-4 w-4 text-yellow-400" />
              <span className="text-yellow-300 font-semibold">+{xpEarned} XP</span>
            </div>
            <div className="flex items-center gap-1.5 text-sm bg-yellow-500/10 rounded-full px-4 py-1.5 border border-yellow-500/20">
              <Crown className="h-4 w-4 text-yellow-400" />
              <span className="text-yellow-300 font-semibold">+{goldEarned} Gold</span>
            </div>
          </motion.div>

          {chapter.summary && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.7 }}
              className="text-sm text-muted-foreground italic mb-6 max-w-md mx-auto"
            >
              &ldquo;{chapter.summary}&rdquo;
            </motion.p>
          )}

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
            className="flex flex-wrap justify-center gap-3"
          >
            <Button variant="outline" onClick={onRetry} className="gap-2">
              <RotateCcw className="h-4 w-4" />
              Retry
            </Button>
            {!isLastChapter && (
              <Button onClick={onNext} className="gap-2 bg-gradient-to-r from-cyan-500 to-purple-600 hover:from-cyan-400 hover:to-purple-500">
                Next Chapter
                <ChevronRight className="h-4 w-4" />
              </Button>
            )}
            <Button variant="ghost" onClick={onMap} className="gap-2">
              <Map className="h-4 w-4" />
              {isLastChapter ? 'Back to Map' : 'Map'}
            </Button>
          </motion.div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

export default function AdventureStoryPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAppSelector((state) => state.auth);
  const storyId = params.storyId as string;

  const [currentChapterIndex, setCurrentChapterIndex] = useState(0);
  const [typingComplete, setTypingComplete] = useState(false);
  const [lastResult, setLastResult] = useState<TypingResult | null>(null);
  const [submissionResult, setSubmissionResult] = useState<any>(null);
  const [showCompletion, setShowCompletion] = useState(false);
  const [progressPercent, setProgressPercent] = useState(0);
  const [currentStats, setCurrentStats] = useState({ wpm: 0, accuracy: 0 });

  const { data: storyData, isLoading: storyLoading } = useQuery({
    queryKey: ['adventure-story', storyId, user?.id],
    queryFn: () => adventureApi.getStory(storyId),
    enabled: !!storyId && !!user?.id,
  });

  const submitMutation = useMutation({
    mutationFn: (data: { chapterId: string; wpm: number; accuracy: number; completed: boolean }) =>
      adventureApi.submitChapter(data.chapterId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adventure-map'] });
      queryClient.invalidateQueries({ queryKey: ['adventure-story', storyId] });
    },
  });

  const story = (storyData as any)?.data;
  const chapters: any[] = story?.chapters || [];
  const currentChapter = chapters[currentChapterIndex];
  const isLastChapter = currentChapterIndex >= chapters.length - 1;

  const chapterContent = currentChapter?.content || '';

  const narrativeText = useMemo(() => {
    const milestone = [...NARRATIVE_MILESTONES].reverse().find((m) => progressPercent >= m.threshold);
    return milestone?.text || 'The adventure begins...';
  }, [progressPercent]);

  const handleTypingComplete = useCallback((result: TypingResult) => {
    setLastResult(result);
    setTypingComplete(true);

    const completed = result.accuracy >= 50;

    submitMutation.mutate(
      { chapterId: currentChapter.id, wpm: Math.round(result.wpm), accuracy: Math.round(result.accuracy), completed },
      {
        onSuccess: (res: any) => {
          const data = res?.data;
          setSubmissionResult(data);
          setShowCompletion(true);
          if (completed) {
            toast.success(`Chapter complete! ${data?.xpEarned || 0} XP earned`);
          }
        },
        onError: () => {
          toast.error('Failed to save progress');
          setSubmissionResult({ stars: 0, xpEarned: 10, goldEarned: 5 });
          setShowCompletion(true);
        },
      },
    );
  }, [currentChapter, submitMutation]);

  const handleStatsUpdate = useCallback((stats: { wpm: number; accuracy: number; progress: number }) => {
    setCurrentStats({ wpm: Math.round(stats.wpm), accuracy: Math.round(stats.accuracy) });
    setProgressPercent(stats.progress);
  }, []);

  const handleNextChapter = useCallback(() => {
    if (currentChapterIndex < chapters.length - 1) {
      setCurrentChapterIndex((prev) => prev + 1);
      setTypingComplete(false);
      setLastResult(null);
      setSubmissionResult(null);
      setShowCompletion(false);
      setProgressPercent(0);
      setCurrentStats({ wpm: 0, accuracy: 0 });
    }
  }, [currentChapterIndex, chapters.length]);

  const handleRetry = useCallback(() => {
    setTypingComplete(false);
    setLastResult(null);
    setSubmissionResult(null);
    setShowCompletion(false);
    setProgressPercent(0);
    setCurrentStats({ wpm: 0, accuracy: 0 });
  }, []);

  if (storyLoading) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-96" />
        <Skeleton className="h-6 w-full mt-8" />
        <Skeleton className="h-6 w-full" />
        <Skeleton className="h-6 w-3/4" />
        <Skeleton className="h-6 w-5/6" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (!story) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center max-w-md mx-auto">
        <Scroll className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
        <h2 className="text-xl font-bold mb-2">Story not found</h2>
        <p className="text-muted-foreground mb-6">This adventure may have been removed.</p>
        <Button onClick={() => router.push('/adventure')} className="gap-2">
          <Map className="h-4 w-4" />
          Back to Map
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
          <button onClick={() => router.push('/adventure')} className="hover:text-foreground transition-colors flex items-center gap-1">
            <Map className="h-3.5 w-3.5" />
            Adventure
          </button>
          <span>/</span>
          <span className="text-foreground font-medium truncate">{story.title}</span>
        </div>
        <h1 className="text-2xl font-bold flex items-center gap-3">
          <BookOpen className="h-6 w-6 text-cyan-400" />
          {story.title}
          <Badge variant="outline" className="text-xs ml-2">
            Chapter {currentChapterIndex + 1} of {chapters.length}
          </Badge>
        </h1>
      </motion.div>

      <AnimatePresence mode="wait">
        {showCompletion && lastResult ? (
          <ChapterCompleteScreen
            key="complete"
            chapter={currentChapter}
            result={lastResult}
            stars={submissionResult?.stars || 0}
            xpEarned={submissionResult?.xpEarned || 0}
            goldEarned={submissionResult?.goldEarned || 0}
            isLastChapter={isLastChapter}
            onNext={handleNextChapter}
            onRetry={handleRetry}
            onMap={() => router.push('/adventure')}
          />
        ) : (
          <motion.div
            key={`chapter-${currentChapterIndex}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            <Card className="bg-gradient-to-br from-cyan-500/5 to-purple-600/5 border-white/5">
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <div className="hidden md:flex h-10 w-10 rounded-full bg-cyan-500/20 items-center justify-center shrink-0">
                    <BookOpen className="h-5 w-5 text-cyan-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-semibold text-white mb-1">
                      {currentChapter?.title || `Chapter ${currentChapterIndex + 1}`}
                    </h3>
                    <p className="text-sm text-muted-foreground italic leading-relaxed">
                      &ldquo;{narrativeText}&rdquo;
                    </p>
                    {currentChapter?.requiredWpm && (
                      <div className="flex items-center gap-3 mt-3 text-xs">
                        <span className="flex items-center gap-1 text-orange-400">
                          <Target className="h-3.5 w-3.5" /> {currentChapter.requiredWpm} WPM
                        </span>
                        <span className="flex items-center gap-1 text-emerald-400">
                          <Shield className="h-3.5 w-3.5" /> {currentChapter.requiredAccuracy || 90}% Acc
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: 'WPM', value: `${currentStats.wpm}`, icon: Zap, color: 'text-cyan-400' },
                { label: 'Accuracy', value: `${currentStats.accuracy}%`, icon: Shield, color: 'text-emerald-400' },
                { label: 'Progress', value: `${Math.round(progressPercent)}%`, icon: Target, color: 'text-purple-400' },
                { label: 'Time', value: '--', icon: Timer, color: 'text-orange-400' },
              ].map((stat) => (
                <div key={stat.label} className="bg-white/5 rounded-xl p-3 flex items-center gap-2">
                  <stat.icon className={cn('h-4 w-4 shrink-0', stat.color)} />
                  <div>
                    <p className={cn('text-sm font-bold', stat.color)}>{stat.value}</p>
                    <p className="text-[10px] text-muted-foreground">{stat.label}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="relative">
              <Progress value={progressPercent} className="h-2 bg-white/5 [&>*]:bg-gradient-to-r [&>*]:from-cyan-500 [&>*]:to-purple-600" />
              <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
                <span>0%</span>
                <span>50%</span>
                <span>100%</span>
              </div>
            </div>

            <div className="relative">
              {progressPercent > 0 && progressPercent < 100 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="absolute -top-1 left-1/2 -translate-x-1/2 z-10 text-xs text-muted-foreground bg-[#0a0a1a] px-2 py-0.5 rounded-full border border-white/5"
                >
                  {narrativeText}
                </motion.div>
              )}
            </div>

            <div className="relative">
              {currentStats.wpm > 0 && currentStats.wpm >= (currentChapter?.requiredWpm || 60) && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-2 p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-300 text-center"
                >
                  <Sparkles className="h-3.5 w-3.5 inline mr-1" />
                  You&apos;re a natural! The key glows brighter.
                </motion.div>
              )}
              {currentStats.wpm > 0 && currentStats.wpm < (currentChapter?.requiredWpm || 60) && currentStats.wpm >= (currentChapter?.requiredWpm || 60) * 0.7 && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-2 p-2 rounded-lg bg-orange-500/10 border border-orange-500/20 text-xs text-orange-300 text-center"
                >
                  <Swords className="h-3.5 w-3.5 inline mr-1" />
                  Focus! The shadows grow darker.
                </motion.div>
              )}
              {currentStats.wpm > 0 && currentStats.wpm < (currentChapter?.requiredWpm || 60) * 0.7 && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-2 p-2 rounded-lg bg-red-500/10 border border-red-500/20 text-xs text-red-300 text-center"
                >
                  <Swords className="h-3.5 w-3.5 inline mr-1" />
                  The Grammar Golem is closing in!
                </motion.div>
              )}

              <TypingTest
                text={chapterContent}
                mode="custom"
                onComplete={handleTypingComplete}
                onStatsUpdate={handleStatsUpdate}
                isLoading={false}
                error={null}
              />
            </div>

            <div className="flex items-center justify-between">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => router.push('/adventure')}
                className="gap-1.5 text-xs"
              >
                <Map className="h-4 w-4" />
                Map
              </Button>
              <div className="flex gap-2">
                {currentChapterIndex > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setCurrentChapterIndex((prev) => prev - 1);
                      handleRetry();
                    }}
                    className="gap-1.5 text-xs"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </Button>
                )}
                {currentChapterIndex < chapters.length - 1 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setCurrentChapterIndex((prev) => prev + 1);
                      handleRetry();
                    }}
                    className="gap-1.5 text-xs"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
