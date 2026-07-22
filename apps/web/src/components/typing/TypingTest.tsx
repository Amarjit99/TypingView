'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import { motion } from 'framer-motion';
import { AlertCircle, RefreshCw, Keyboard } from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface TypingChartPoint {
  second: number;
  wpm: number;
  accuracy: number;
}

export interface TypingErrorEntry {
  expected: string;
  typed: string;
  index: number;
}

export interface TypingResult {
  wpm: number;
  rawWpm: number;
  accuracy: number;
  consistency: number;
  duration: number;
  characters: { total: number; correct: number; incorrect: number; missed: number };
  words: { total: number; correct: number };
  errors: TypingErrorEntry[];
  chartData: TypingChartPoint[];
  typedChars: string[];
  startTime: number;
  endTime: number;
}

interface TypingTestProps {
  text: string;
  mode?: 'timed' | 'words' | 'quote' | 'code' | 'custom';
  duration?: number;
  onComplete: (result: TypingResult) => void;
  onStatsUpdate?: (stats: {
    wpm: number;
    rawWpm: number;
    accuracy: number;
    progress: number;
    elapsed: number;
    errors: number;
    totalTyped: number;
    correct: number;
  }) => void;
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}

type CharStatus = 'pending' | 'current' | 'correct' | 'incorrect';

interface CharInfo {
  char: string;
  status: CharStatus;
}

export function TypingTest({
  text,
  mode = 'timed',
  duration = 15,
  onComplete,
  onStatsUpdate,
  isLoading = false,
  error = null,
  onRetry,
}: TypingTestProps) {
  const [currentPosition, setCurrentPosition] = useState(0);
  const [typedChars, setTypedChars] = useState<string[]>([]);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [isActive, setIsActive] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [chartData, setChartData] = useState<TypingChartPoint[]>([]);
  const [elapsed, setElapsed] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const statsIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const chartIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const currentPositionRef = useRef(0);
  const typedCharsRef = useRef<string[]>([]);
  const isFinishedRef = useRef(false);
  const finishTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chartDataRef = useRef<TypingChartPoint[]>([]);

  const resetState = useCallback(() => {
    setCurrentPosition(0);
    setTypedChars([]);
    setStartTime(null);
    setIsActive(false);
    setIsFinished(false);
    setChartData([]);
    setElapsed(0);
    currentPositionRef.current = 0;
    typedCharsRef.current = [];
    startTimeRef.current = null;
    isFinishedRef.current = false;
    chartDataRef.current = [];
    if (timerRef.current) clearInterval(timerRef.current);
    if (statsIntervalRef.current) clearInterval(statsIntervalRef.current);
    if (chartIntervalRef.current) clearInterval(chartIntervalRef.current);
    if (finishTimeoutRef.current) clearTimeout(finishTimeoutRef.current);
    timerRef.current = null;
    statsIntervalRef.current = null;
    chartIntervalRef.current = null;
    finishTimeoutRef.current = null;
  }, []);

  useEffect(() => {
    resetState();
  }, [text, resetState]);

  useEffect(() => {
    if (!isLoading && !error && text && containerRef.current && !isActive) {
      containerRef.current.focus();
    }
  }, [text, isLoading, error, isActive]);

  const chars = useMemo<CharInfo[]>(() => {
    return Array.from(text).map((char, i) => {
      let status: CharStatus = 'pending';
      if (isFinished) {
        if (i < currentPosition) {
          status = typedChars[i] === char ? 'correct' : 'incorrect';
        }
      } else if (i === currentPosition) {
        status = 'current';
      } else if (i < currentPosition) {
        status = typedChars[i] === char ? 'correct' : 'incorrect';
      }
      return { char, status };
    });
  }, [text, currentPosition, typedChars, isFinished]);

  const calculateStats = useCallback(() => {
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
    const rawWpm = (totalTyped / 5) / elapsedMinutes;
    const accuracy = totalTyped > 0 ? (correct / totalTyped) * 100 : 100;
    const progress = text.length > 0 ? (pos / text.length) * 100 : 0;

    return { wpm, rawWpm, accuracy, progress, elapsed: elapsedMinutes * 60, errors, totalTyped, correct };
  }, [text]);

  const finishTest = useCallback(() => {
    if (isFinishedRef.current) return;

    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    if (statsIntervalRef.current) { clearInterval(statsIntervalRef.current); statsIntervalRef.current = null; }
    if (chartIntervalRef.current) { clearInterval(chartIntervalRef.current); chartIntervalRef.current = null; }
    if (finishTimeoutRef.current) { clearTimeout(finishTimeoutRef.current); finishTimeoutRef.current = null; }

    isFinishedRef.current = true;
    setIsFinished(true);
    setIsActive(false);

    const stats = calculateStats();
    const missed = mode === 'timed' ? Math.max(0, text.length - currentPositionRef.current) : 0;

    const errorEntries: TypingErrorEntry[] = [];
    const typed = typedCharsRef.current;
    for (let i = 0; i < currentPositionRef.current && i < text.length; i++) {
      if (typed[i] !== text[i]) {
        errorEntries.push({ expected: text[i], typed: typed[i] || '', index: i });
      }
    }
    for (let i = text.length; i < currentPositionRef.current; i++) {
      errorEntries.push({ expected: '', typed: typed[i] || '', index: i });
    }

    const words = text.split(/\s+/).filter(Boolean);
    let correctWords = 0;
    let charOffset = 0;
    for (let wi = 0; wi < words.length; wi++) {
      const word = words[wi];
      let wordCorrect = true;
      for (let j = 0; j < word.length; j++) {
        const idx = charOffset + j;
        if (idx >= currentPositionRef.current || typed[idx] !== text[idx]) {
          wordCorrect = false;
          break;
        }
      }
      if (wordCorrect) correctWords++;
      charOffset += word.length + 1;
    }

    const finalChartData = chartDataRef.current;
    const wpmValues = finalChartData.map(d => d.wpm).filter(v => v > 0);
    const meanWpm = wpmValues.length > 0 ? wpmValues.reduce((a, b) => a + b, 0) / wpmValues.length : 0;
    const stdDev = wpmValues.length > 0
      ? Math.sqrt(wpmValues.reduce((sq, v) => sq + (v - meanWpm) ** 2, 0) / wpmValues.length)
      : 0;
    const consistency = meanWpm > 0 ? Math.max(0, 100 - (stdDev / meanWpm) * 100) : 100;

    const endTime = Date.now();

    onComplete({
      wpm: Math.round(stats.wpm * 10) / 10,
      rawWpm: Math.round(stats.rawWpm * 10) / 10,
      accuracy: Math.round(stats.accuracy * 10) / 10,
      consistency: Math.round(consistency * 10) / 10,
      duration: stats.elapsed,
      characters: { total: stats.totalTyped, correct: stats.correct, incorrect: stats.errors, missed },
      words: { total: words.length, correct: correctWords },
      errors: errorEntries,
      chartData: finalChartData,
      typedChars: [...typed],
      startTime: startTimeRef.current || 0,
      endTime,
    });
  }, [text, mode, onComplete, calculateStats]);

  const startTimers = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (statsIntervalRef.current) clearInterval(statsIntervalRef.current);
    if (chartIntervalRef.current) clearInterval(chartIntervalRef.current);
    if (finishTimeoutRef.current) clearTimeout(finishTimeoutRef.current);

    timerRef.current = setInterval(() => {
      if (startTimeRef.current) {
        setElapsed((Date.now() - startTimeRef.current) / 1000);
      }
    }, 100);

    statsIntervalRef.current = setInterval(() => {
      if (startTimeRef.current && onStatsUpdate) {
        onStatsUpdate(calculateStats());
      }
    }, 200);

    chartIntervalRef.current = setInterval(() => {
      if (startTimeRef.current) {
        const stats = calculateStats();
        const seconds = (Date.now() - startTimeRef.current) / 1000;
        const point: TypingChartPoint = {
          second: Math.floor(seconds),
          wpm: Math.round(stats.wpm * 10) / 10,
          accuracy: Math.round(stats.accuracy * 10) / 10,
        };
        chartDataRef.current = [...chartDataRef.current, point];
        setChartData(prev => [...prev, point]);
      }
    }, 1000);

    if (mode === 'timed') {
      finishTimeoutRef.current = setTimeout(finishTest, duration * 1000);
    }
  }, [mode, duration, onStatsUpdate, calculateStats, finishTest]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (isFinishedRef.current) return;

    if (e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt' || e.key === 'Meta' ||
        e.key === 'CapsLock' || e.key === 'Tab' || e.key === 'Escape') {
      return;
    }

    if (!startTimeRef.current && (e.key.length === 1 || e.key === 'Backspace' || e.key === 'Enter')) {
      const now = Date.now();
      startTimeRef.current = now;
      setStartTime(now);
      setIsActive(true);
      startTimers();
    }

    if (e.key === 'Backspace') {
      e.preventDefault();
      if (currentPositionRef.current > 0) {
        const newPos = currentPositionRef.current - 1;
        currentPositionRef.current = newPos;
        setCurrentPosition(newPos);
        typedCharsRef.current = typedCharsRef.current.slice(0, newPos);
        setTypedChars([...typedCharsRef.current]);
      }
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      if (mode !== 'code') return;
      const newPos = currentPositionRef.current + 1;
      currentPositionRef.current = newPos;
      typedCharsRef.current = [...typedCharsRef.current, '\n'];
      setCurrentPosition(newPos);
      setTypedChars([...typedCharsRef.current]);
      if (newPos >= text.length) {
        finishTimeoutRef.current = setTimeout(finishTest, 50);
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
      if (mode !== 'timed' && newPos >= text.length) {
        finishTimeoutRef.current = setTimeout(finishTest, 50);
      }
    }
  }, [text, mode, startTimers, finishTest]);

  const handleContainerClick = useCallback(() => {
    containerRef.current?.focus();
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (statsIntervalRef.current) clearInterval(statsIntervalRef.current);
      if (chartIntervalRef.current) clearInterval(chartIntervalRef.current);
      if (finishTimeoutRef.current) clearTimeout(finishTimeoutRef.current);
    };
  }, []);

  if (isLoading) {
    return (
      <div className="space-y-4 p-6">
        <Skeleton className="h-6 w-3/4" />
        <Skeleton className="h-6 w-full" />
        <Skeleton className="h-6 w-2/3" />
        <Skeleton className="h-6 w-5/6" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 p-12 text-center">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 200 }}>
          <AlertCircle className="h-12 w-12 text-destructive" />
        </motion.div>
        <p className="text-lg font-medium">Failed to load text</p>
        <p className="text-sm text-muted-foreground">{error}</p>
        {onRetry && (
          <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            <Button variant="outline" onClick={onRetry} className="gap-2">
              <RefreshCw className="h-4 w-4" />
              Retry
            </Button>
          </motion.div>
        )}
      </div>
    );
  }

  if (!text) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 p-12 text-center">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 200, delay: 0.1 }}
        >
          <Keyboard className="h-12 w-12 text-muted-foreground/50" />
        </motion.div>
        <p className="text-lg font-medium text-muted-foreground">Select a mode to begin</p>
        <p className="text-sm text-muted-foreground/60">Choose a mode above and press Start to begin typing</p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      role="textbox"
      aria-label="Typing test input area"
      aria-multiline="true"
      className={cn(
        'relative cursor-text select-none rounded-lg border bg-card p-6 font-mono text-lg leading-relaxed outline-none transition-colors min-h-[160px]',
        'focus:border-primary/50 focus:ring-1 focus:ring-primary/20',
        'whitespace-pre-wrap break-all',
        isActive && 'border-primary/30',
      )}
      onKeyDown={handleKeyDown}
      onClick={handleContainerClick}
    >
      {chars.map((c, i) => (
        <span
          key={i}
          className={cn(
            'relative rounded-sm transition-colors duration-75',
            c.status === 'current' && !isFinished && 'bg-primary/20 text-foreground border-l-[2px] border-primary',
            c.status === 'correct' && 'text-foreground',
            c.status === 'incorrect' && 'text-destructive bg-destructive/15',
            c.status === 'pending' && 'text-muted-foreground/30',
          )}
        >
          {c.char === ' ' ? '\u00A0' : c.char === '\n' ? '\u00B6' : c.char}
        </span>
      ))}
    </div>
  );
}
