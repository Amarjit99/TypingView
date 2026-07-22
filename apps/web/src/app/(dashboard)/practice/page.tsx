'use client';

import { useState, useCallback, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Timer,
  Keyboard,
  Target,
  Activity,
  RefreshCw,
  BarChart3,
  Play,
  CheckCircle2,
  XCircle,
  TrendingUp,
  Zap,
  Sparkles,
  BookOpen,
  Code2,
  Quote,
  PenLine,
  Gauge,
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { cn, formatWpm, formatAccuracy, formatTime } from '@/lib/utils';
import { typingApi } from '@/lib/api';
import { useAppSelector, useAppDispatch } from '@/hooks/useAppSelector';
import {
  setText,
  setMode,
  setDuration,
  startTyping,
  finishTyping,
  updateStats,
  resetTyping,
} from '@/store/slices/typingSlice';
import { TypingTest, type TypingResult } from '@/components/typing/TypingTest';

type PracticeMode = 'timed' | 'words' | 'quote' | 'code' | 'custom';
type Phase = 'setup' | 'playing' | 'completed';

const DURATION_OPTIONS = [15, 30, 60, 120];
const WORD_COUNT_OPTIONS = [10, 25, 50];

const MODE_CONFIG: Record<PracticeMode, { icon: typeof Timer; label: string; description: string }> = {
  timed: { icon: Timer, label: 'Timed', description: 'Race against the clock' },
  words: { icon: BookOpen, label: 'Words', description: 'Fixed word count' },
  quote: { icon: Quote, label: 'Quote', description: 'Famous quotes' },
  code: { icon: Code2, label: 'Code', description: 'Code snippets' },
  custom: { icon: PenLine, label: 'Custom', description: 'Your own text' },
};

const SAMPLE_TEXTS: Record<string, string[]> = {
  timed: [
    'The quick brown fox jumps over the lazy dog. Pack my box with five dozen liquor jugs. How vexingly quick daft zebras jump! The five boxing wizards jump quickly. Sphinx of black quartz, judge my vow.',
    'Typing is the process of writing or inputting text by pressing keys on a typewriter, computer keyboard, mobile phone, or calculator. It can be distinguished from other means of text input, such as handwriting and speech recognition.',
    'Practice makes perfect. The more you type, the faster and more accurate you will become. Focus on proper finger placement and avoid looking at the keyboard. With consistent practice, you can achieve remarkable typing speeds.',
  ],
  words: [
    'the quick brown fox jumps over the lazy dog',
    'a journey of a thousand miles begins with a single step',
    'to be or not to be that is the question',
  ],
  quote: [
    'The only way to do great work is to love what you do. - Steve Jobs',
    'In the middle of difficulty lies opportunity. - Albert Einstein',
    'Success is not final, failure is not fatal: it is the courage to continue that counts. - Winston Churchill',
    'The future belongs to those who believe in the beauty of their dreams. - Eleanor Roosevelt',
    'Be yourself; everyone else is already taken. - Oscar Wilde',
  ],
  code: [
    `function fibonacci(n: number): number {
  if (n <= 1) return n;
  return fibonacci(n - 1) + fibonacci(n - 2);
}

const result = fibonacci(10);
console.log(result);`,
    `const double = (x: number): number => x * 2;
const numbers = [1, 2, 3, 4, 5];
const doubled = numbers.map(double);
console.log(doubled);`,
    `interface User {
  id: string;
  name: string;
  email: string;
}

async function fetchUser(id: string): Promise<User> {
  const response = await fetch(\`/api/users/\${id}\`);
  return response.json();
}`,
  ],
};

const KEYBOARD_ROWS = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', '[', ']', '\\'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';', "'"],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/'],
];

function getFallbackText(mode: PracticeMode, duration?: number, wordCount?: number): string {
  const pool = SAMPLE_TEXTS[mode] || SAMPLE_TEXTS.timed;
  const text = pool[Math.floor(Math.random() * pool.length)];
  if (mode === 'words' && wordCount) {
    return text.split(/\s+/).slice(0, wordCount).join(' ');
  }
  return text;
}

function calculateXp(result: TypingResult): number {
  const base = Math.round(result.wpm * 2);
  const accuracyBonus = result.accuracy >= 95 ? 1.5 : result.accuracy >= 85 ? 1.2 : 1;
  const speedBonus = result.wpm >= 100 ? 50 : result.wpm >= 75 ? 25 : 0;
  const consistencyBonus = result.consistency >= 90 ? 20 : 0;
  return Math.round(base * accuracyBonus + speedBonus + consistencyBonus);
}

function KeyboardHeatmap({ errors }: { errors: TypingResult['errors'] }) {
  const errorCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const err of errors) {
      const char = err.expected.toLowerCase();
      counts.set(char, (counts.get(char) || 0) + 1);
    }
    return counts;
  }, [errors]);

  const maxCount = Math.max(...Array.from(errorCounts.values()), 1);

  function getIntensity(char: string): string {
    const count = errorCounts.get(char) || 0;
    if (count === 0) return 'bg-muted/30 text-muted-foreground/40';
    const ratio = count / maxCount;
    if (ratio > 0.66) return 'bg-destructive/30 text-destructive font-bold';
    if (ratio > 0.33) return 'bg-orange-500/25 text-orange-600 dark:text-orange-400 font-medium';
    return 'bg-yellow-500/20 text-yellow-700 dark:text-yellow-400';
  }

  return (
    <div className="space-y-1.5">
      {KEYBOARD_ROWS.map((row, ri) => (
        <div key={ri} className={cn('flex justify-center gap-1', ri === 1 && 'ml-4', ri === 2 && 'ml-8')}>
          {row.map((key) => (
            <div
              key={key}
              className={cn(
                'flex h-8 w-8 items-center justify-center rounded text-xs transition-colors duration-200',
                getIntensity(key),
              )}
              title={`${key.toUpperCase()}: ${errorCounts.get(key) || 0} errors`}
            >
              {key}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function WpmChart({ data }: { data: TypingResult['chartData'] }) {
  if (data.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">
        No data available
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={200}>
      <LineChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
        <XAxis dataKey="second" stroke="hsl(var(--muted-foreground))" fontSize={12} />
        <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
        <Tooltip
          contentStyle={{
            backgroundColor: 'hsl(var(--card))',
            border: '1px solid hsl(var(--border))',
            borderRadius: '8px',
            color: 'hsl(var(--card-foreground))',
          }}
          formatter={(value: any) => [Math.round(Number(value) || 0), 'WPM']}
          labelFormatter={(label) => `${label}s`}
        />
        <Line
          type="monotone"
          dataKey="wpm"
          stroke="hsl(var(--primary))"
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 4, strokeWidth: 2 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

function ErrorDistribution({ errors }: { errors: TypingResult['errors'] }) {
  const charCounts = useMemo(() => {
    const counts = new Map<string, { correct: string; count: number }>();
    for (const err of errors) {
      const key = err.expected || '(extra)';
      const existing = counts.get(key);
      if (existing) {
        existing.count++;
      } else {
        counts.set(key, { correct: err.expected, count: 1 });
      }
    }
    return Array.from(counts.entries())
      .map(([_, v]) => v)
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }, [errors]);

  if (charCounts.length === 0) return null;

  const maxCount = Math.max(...charCounts.map(c => c.count), 1);

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-muted-foreground mb-3">Most Missed Characters</p>
      {charCounts.map((entry) => (
        <div key={entry.correct} className="flex items-center gap-3">
          <span className="w-6 text-center font-mono text-sm font-bold">
            {entry.correct || '↵'}
          </span>
          <div className="flex-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground mb-0.5">
              <span>{entry.count} error{entry.count > 1 ? 's' : ''}</span>
              <span>{Math.round((entry.count / errors.length) * 100)}%</span>
            </div>
            <Progress value={(entry.count / maxCount) * 100} className="h-1.5" />
          </div>
        </div>
      ))}
    </div>
  );
}

function StatItem({ icon: Icon, label, value, color }: {
  icon: typeof Zap;
  label: string;
  value: string;
  color: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center gap-1 p-3 rounded-lg bg-muted/50"
    >
      <Icon className={cn('h-4 w-4', color)} />
      <span className="text-xl font-bold tabular-nums">{value}</span>
      <span className="text-[10px] text-muted-foreground uppercase tracking-wide">{label}</span>
    </motion.div>
  );
}

export default function PracticePage() {
  const dispatch = useAppDispatch();
  const typingState = useAppSelector((state) => state.typing);

  const [phase, setPhase] = useState<Phase>('setup');
  const [activeMode, setActiveMode] = useState<PracticeMode>('timed');
  const [activeDuration, setActiveDuration] = useState(15);
  const [activeWordCount, setActiveWordCount] = useState(25);
  const [customText, setCustomText] = useState('');
  const [currentText, setCurrentText] = useState('');
  const [result, setResult] = useState<TypingResult | null>(null);
  const [isLoadingText, setIsLoadingText] = useState(false);
  const [textError, setTextError] = useState<string | null>(null);
  const [liveStats, setLiveStats] = useState({
    wpm: 0,
    rawWpm: 0,
    accuracy: 100,
    progress: 0,
    elapsed: 0,
    errors: 0,
  });

  const retryCountRef = useRef(0);

  const handleModeChange = useCallback((mode: PracticeMode) => {
    if (phase === 'playing') return;
    setActiveMode(mode);
    dispatch(setMode(mode));
    setResult(null);
    setTextError(null);
    retryCountRef.current = 0;
  }, [phase, dispatch]);

  const fetchText = useCallback(async (): Promise<string> => {
    if (activeMode === 'custom') return customText;
    const fallback = getFallbackText(activeMode, activeDuration, activeWordCount);
    try {
      const params: Record<string, unknown> = { mode: activeMode };
      if (activeMode === 'timed') params.duration = activeDuration;
      if (activeMode === 'words') params.wordCount = activeWordCount;
      const apiPromise = typingApi.getText(params);
      const timeoutPromise = new Promise<null>((resolve) => setTimeout(() => resolve(null), 500));
      const res = await Promise.race([apiPromise, timeoutPromise]);
      if (res && (res as any)?.data?.data?.text) {
        return (res as any).data.data.text;
      }
    } catch {
      // offline / API down
    }
    return fallback;
  }, [activeMode, activeDuration, activeWordCount, customText]);

  const handleStart = useCallback(async () => {
    setIsLoadingText(true);
    setTextError(null);
    dispatch(startTyping());
    try {
      const text = await fetchText();
      setCurrentText(text);
      dispatch(setText(text));
      setPhase('playing');
    } catch {
      const fallback = getFallbackText(activeMode, activeDuration, activeWordCount);
      if (fallback) {
        setCurrentText(fallback);
        dispatch(setText(fallback));
        setPhase('playing');
      } else {
        setTextError('Could not load text. Please try again.');
      }
    } finally {
      setIsLoadingText(false);
    }
  }, [fetchText, activeMode, activeDuration, activeWordCount, dispatch]);

  const handleComplete = useCallback(async (typingResult: TypingResult) => {
    setResult(typingResult);
    setPhase('completed');
    dispatch(finishTyping());
    dispatch(updateStats({
      wpm: typingResult.wpm,
      accuracy: typingResult.accuracy,
      errors: typingResult.characters.incorrect,
    }));
    try {
      await typingApi.submitResult({
        wpm: typingResult.wpm,
        rawWpm: typingResult.rawWpm,
        accuracy: typingResult.accuracy,
        consistency: typingResult.consistency,
        duration: typingResult.duration,
        mode: activeMode,
        characters: typingResult.characters,
        words: typingResult.words,
        errorCount: typingResult.errors.length,
      });
    } catch {
      // silently fail submission
    }
  }, [dispatch, activeMode]);

  const handleReset = useCallback(() => {
    setPhase('setup');
    setResult(null);
    setCurrentText('');
    setTextError(null);
    setLiveStats({ wpm: 0, rawWpm: 0, accuracy: 100, progress: 0, elapsed: 0, errors: 0 });
    dispatch(resetTyping());
  }, [dispatch]);

  const handleRetry = useCallback(() => {
    retryCountRef.current += 1;
    handleReset();
  }, [handleReset]);

  const handleStatsUpdate = useCallback((stats: typeof liveStats) => {
    setLiveStats(stats);
    dispatch(updateStats({
      wpm: Math.round(stats.wpm),
      accuracy: stats.accuracy,
      errors: stats.errors,
    }));
  }, [dispatch]);

  const ModeIcon = MODE_CONFIG[activeMode].icon;

  const timedCompletion = useMemo(() => {
    if (activeMode !== 'timed' || phase !== 'playing') return 0;
    return Math.min(100, (liveStats.elapsed / activeDuration) * 100);
  }, [activeMode, phase, liveStats.elapsed, activeDuration]);

  const xpGained = useMemo(() => result ? calculateXp(result) : 0, [result]);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div>
          <h1 className="text-2xl font-bold">Practice</h1>
          <p className="text-sm text-muted-foreground">Improve your typing speed and accuracy</p>
        </div>
        {phase === 'completed' && (
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 200 }}>
            <Badge variant="premium" className="text-sm px-4 py-1.5 gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              +{xpGained} XP
            </Badge>
          </motion.div>
        )}
      </motion.div>

      {/* Mode Selector */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="space-y-3"
      >
        <div className="flex flex-wrap gap-2">
          {(Object.entries(MODE_CONFIG) as [PracticeMode, typeof MODE_CONFIG[PracticeMode]][]).map(([mode, config]) => {
            const Icon = config.icon;
            return (
              <button
                key={mode}
                disabled={phase === 'playing'}
                onClick={() => handleModeChange(mode)}
                className={cn(
                  'inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-all',
                  'disabled:opacity-50 disabled:cursor-not-allowed',
                  activeMode === mode && phase !== 'completed'
                    ? 'border-primary bg-primary/10 text-primary shadow-sm'
                    : 'border-border bg-card hover:bg-accent text-muted-foreground hover:text-foreground',
                )}
              >
                <Icon className="h-4 w-4" />
                {config.label}
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          {activeMode === 'timed' && (
            <motion.div
              key="duration"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="flex flex-wrap gap-2"
            >
              {DURATION_OPTIONS.map((d) => (
                <button
                  key={d}
                  disabled={phase === 'playing'}
                  onClick={() => { setActiveDuration(d); dispatch(setDuration(d)); }}
                  className={cn(
                    'rounded-lg border px-3 py-1.5 text-xs font-medium transition-all',
                    'disabled:opacity-50 disabled:cursor-not-allowed',
                    activeDuration === d
                      ? 'border-primary/50 bg-primary/5 text-primary'
                      : 'border-border text-muted-foreground hover:bg-accent',
                  )}
                >
                  {d}s
                </button>
              ))}
            </motion.div>
          )}

          {activeMode === 'words' && (
            <motion.div
              key="wordcount"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="flex flex-wrap gap-2"
            >
              {WORD_COUNT_OPTIONS.map((w) => (
                <button
                  key={w}
                  disabled={phase === 'playing'}
                  onClick={() => setActiveWordCount(w)}
                  className={cn(
                    'rounded-lg border px-3 py-1.5 text-xs font-medium transition-all',
                    'disabled:opacity-50 disabled:cursor-not-allowed',
                    activeWordCount === w
                      ? 'border-primary/50 bg-primary/5 text-primary'
                      : 'border-border text-muted-foreground hover:bg-accent',
                  )}
                >
                  {w} words
                </button>
              ))}
            </motion.div>
          )}

          {activeMode === 'custom' && (
            <motion.div
              key="custom"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
            >
              <textarea
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
                placeholder="Paste or type your own text here..."
                rows={3}
                className="w-full rounded-lg border border-border bg-background p-3 text-sm outline-none transition-colors focus:border-primary/50 focus:ring-1 focus:ring-primary/20 resize-none"
                disabled={phase === 'playing'}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Live Stats */}
      <AnimatePresence>
        {phase === 'playing' && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="grid grid-cols-5 gap-2"
          >
            <StatItem icon={Zap} label="WPM" value={formatWpm(Math.round(liveStats.wpm))} color="text-primary" />
            <StatItem icon={Target} label="Accuracy" value={formatAccuracy(liveStats.accuracy)} color="text-emerald-500" />
            <StatItem icon={Gauge} label="Raw" value={formatWpm(Math.round(liveStats.rawWpm))} color="text-orange-500" />
            <StatItem icon={Timer} label="Time" value={formatTime(Math.round(liveStats.elapsed))} color="text-violet-500" />
            <StatItem icon={Activity} label="Errors" value={String(liveStats.errors)} color="text-destructive" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Progress Bar */}
      <AnimatePresence>
        {phase === 'playing' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-1"
          >
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Progress</span>
              <span>{activeMode === 'timed' ? formatTime(Math.round(liveStats.elapsed)) : `${Math.round(liveStats.progress)}%`}</span>
            </div>
            <Progress
              value={activeMode === 'timed' ? timedCompletion : liveStats.progress}
              className={cn(
                'h-2',
                activeMode === 'timed' ? '[&>div]:bg-violet-500' : '[&>div]:bg-emerald-500',
              )}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Typing Test Area */}
      <motion.div
        layout
        transition={{ type: 'spring', stiffness: 200, damping: 30 }}
      >
        <AnimatePresence mode="wait">
          {phase === 'setup' && (
            <motion.div
              key="setup"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-4"
            >
              <Card className="overflow-hidden">
                <CardContent className="p-0">
                  <div className="flex flex-col items-center justify-center gap-4 p-12 text-center">
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 200, delay: 0.1 }}
                    >
                      <ModeIcon className="h-12 w-12 text-muted-foreground/50" />
                    </motion.div>
                    <div>
                      <p className="text-lg font-medium text-muted-foreground">
                        {activeMode === 'custom' && !customText
                          ? 'Enter your text above'
                          : 'Ready to type?'}
                      </p>
                      <p className="text-sm text-muted-foreground/60">
                        {activeMode === 'timed' && `You will type for ${activeDuration} seconds`}
                        {activeMode === 'words' && `You will type ${activeWordCount} words`}
                        {activeMode === 'quote' && 'Type a famous quote'}
                        {activeMode === 'code' && 'Type a code snippet'}
                        {activeMode === 'custom' && customText ? 'Type your custom text' : ''}
                      </p>
                    </div>
                    <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                      <Button
                        size="lg"
                        onClick={handleStart}
                        disabled={
                          isLoadingText ||
                          (activeMode === 'custom' && !customText)
                        }
                        className="gap-2"
                      >
                        {isLoadingText ? (
                          <>Loading...</>
                        ) : (
                          <>
                            <Play className="h-4 w-4" />
                            Start
                          </>
                        )}
                      </Button>
                    </motion.div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {phase === 'playing' && (
            <motion.div
              key="playing"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <TypingTest
                text={currentText}
                mode={activeMode}
                duration={activeDuration}
                onComplete={handleComplete}
                onStatsUpdate={handleStatsUpdate}
                isLoading={isLoadingText}
                error={textError}
                onRetry={handleRetry}
              />
              <div className="flex justify-center mt-4">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleReset}
                  className="gap-2 text-muted-foreground"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Cancel
                </Button>
              </div>
            </motion.div>
          )}

          {phase === 'completed' && result && (
            <motion.div
              key="completed"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <Card>
                <CardHeader className="text-center pb-2">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 200, delay: 0.1 }}
                  >
                    <Badge variant="success" className="mb-2 text-sm px-4 py-1">
                      <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                      Test Complete
                    </Badge>
                  </motion.div>
                  <CardTitle className="text-3xl font-bold">
                    {formatWpm(Math.round(result.wpm))}
                  </CardTitle>
                  <CardDescription>words per minute</CardDescription>
                </CardHeader>

                <CardContent className="space-y-6">
                  {/* Stats Grid */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="flex flex-col items-center gap-1 rounded-lg bg-muted/50 p-3">
                      <Target className="h-4 w-4 text-emerald-500" />
                      <span className="text-lg font-bold">{formatAccuracy(result.accuracy)}</span>
                      <span className="text-[10px] text-muted-foreground uppercase tracking-wide">Accuracy</span>
                    </div>
                    <div className="flex flex-col items-center gap-1 rounded-lg bg-muted/50 p-3">
                      <Activity className="h-4 w-4 text-orange-500" />
                      <span className="text-lg font-bold">{formatWpm(Math.round(result.rawWpm))}</span>
                      <span className="text-[10px] text-muted-foreground uppercase tracking-wide">Raw WPM</span>
                    </div>
                    <div className="flex flex-col items-center gap-1 rounded-lg bg-muted/50 p-3">
                      <BarChart3 className="h-4 w-4 text-violet-500" />
                      <span className="text-lg font-bold">{result.consistency.toFixed(0)}%</span>
                      <span className="text-[10px] text-muted-foreground uppercase tracking-wide">Consistency</span>
                    </div>
                    <div className="flex flex-col items-center gap-1 rounded-lg bg-muted/50 p-3">
                      <Sparkles className="h-4 w-4 text-yellow-500" />
                      <span className="text-lg font-bold">+{xpGained}</span>
                      <span className="text-[10px] text-muted-foreground uppercase tracking-wide">XP Earned</span>
                    </div>
                  </div>

                  {/* WPM Chart */}
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <TrendingUp className="h-4 w-4 text-primary" />
                        WPM Over Time
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <WpmChart data={result.chartData} />
                    </CardContent>
                  </Card>

                  {/* Heatmap + Errors */}
                  <div className="grid md:grid-cols-2 gap-4">
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm flex items-center gap-2">
                          <Keyboard className="h-4 w-4 text-primary" />
                          Keyboard Heatmap
                        </CardTitle>
                        <CardDescription>Error concentration by key</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <KeyboardHeatmap errors={result.errors} />
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm flex items-center gap-2">
                          <XCircle className="h-4 w-4 text-destructive" />
                          Error Analysis
                        </CardTitle>
                        <CardDescription>
                          {result.characters.incorrect} incorrect of {result.characters.total} typed
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <ErrorDistribution errors={result.errors} />
                        <div className="mt-4 pt-3 border-t space-y-1 text-xs text-muted-foreground">
                          <div className="flex justify-between">
                            <span>Characters typed</span>
                            <span className="font-mono">{result.characters.total}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Correct</span>
                            <span className="font-mono text-emerald-500">{result.characters.correct}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Incorrect</span>
                            <span className="font-mono text-destructive">{result.characters.incorrect}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Missed</span>
                            <span className="font-mono text-muted-foreground">{result.characters.missed}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Words correct</span>
                            <span className="font-mono">
                              {result.words.correct}/{result.words.total}
                            </span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Actions */}
                  <div className="flex justify-center gap-3">
                    <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                      <Button onClick={handleReset} size="lg" className="gap-2">
                        <RefreshCw className="h-4 w-4" />
                        Try Again
                      </Button>
                    </motion.div>
                    <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                      <Button variant="outline" size="lg" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
                        Back to Top
                      </Button>
                    </motion.div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
