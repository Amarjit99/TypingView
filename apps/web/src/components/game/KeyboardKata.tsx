'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { GameOverlay, GameStats } from './GameOverlay';
import { useAudio } from '@/components/game/GameAudioProvider';
import { Brain, RotateCcw, Zap } from 'lucide-react';

type FingerRow = 'home' | 'upper' | 'lower';

interface LevelConfig {
  sequenceLength: number;
  rows: FingerRow[];
  label: string;
}

const LEVELS: LevelConfig[] = [
  { sequenceLength: 3, rows: ['home'], label: 'Home Row Basics' },
  { sequenceLength: 4, rows: ['home', 'upper'], label: 'Adding Upper Row' },
  { sequenceLength: 5, rows: ['home', 'upper'], label: 'Mixed Rows' },
  { sequenceLength: 5, rows: ['upper', 'lower'], label: 'Upper & Lower' },
  { sequenceLength: 6, rows: ['home', 'upper', 'lower'], label: 'Full Keyboard' },
  { sequenceLength: 7, rows: ['home', 'upper', 'lower'], label: 'Extended Patterns' },
  { sequenceLength: 8, rows: ['home', 'upper', 'lower'], label: 'Long Sequences' },
  { sequenceLength: 10, rows: ['home', 'upper', 'lower'], label: 'Expert Patterns' },
];

const HOME_ROW = ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'];
const UPPER_ROW = ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'];
const LOWER_ROW = ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/'];

const KEYBOARD_ROWS = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/'],
];

function getKeyStyle(key: string, highlighted: boolean, correct: boolean | null, wrong: boolean) {
  if (wrong) return 'bg-red-500/30 border-red-500/60 text-red-300 scale-90 shadow-[0_0_12px_rgba(255,51,102,0.4)]';
  if (correct) return 'bg-green-500/30 border-green-500/60 text-green-300 shadow-[0_0_12px_rgba(74,222,128,0.4)]';
  if (highlighted) return 'bg-cyan-500/30 border-cyan-400/60 text-white scale-110 shadow-[0_0_16px_rgba(0,212,255,0.5)] animate-pulse';
  return 'bg-white/5 border-white/10 text-muted-foreground';
}

function generatePattern(length: number, rows: FingerRow[]): string[] {
  const pool: string[] = [];
  if (rows.includes('home')) pool.push(...HOME_ROW);
  if (rows.includes('upper')) pool.push(...UPPER_ROW);
  if (rows.includes('lower')) pool.push(...LOWER_ROW);

  const pattern: string[] = [];
  for (let i = 0; i < length; i++) {
    pattern.push(pool[Math.floor(Math.random() * pool.length)]);
  }
  return pattern;
}

interface KeyboardKataProps {
  gameId: string;
  duration: number;
  onComplete: (stats: GameStats) => void;
}

export function KeyboardKata({ gameId, duration, onComplete }: KeyboardKataProps) {
  const [levelIndex, setLevelIndex] = useState(0);
  const [sequence, setSequence] = useState<string[]>([]);
  const [displayPhase, setDisplayPhase] = useState(true);
  const [displayCountdown, setDisplayCountdown] = useState(3);
  const [typedSequence, setTypedSequence] = useState<string[]>([]);
  const [currentInputIndex, setCurrentInputIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [showOverlay, setShowOverlay] = useState(false);
  const [isVictory, setIsVictory] = useState(false);
  const [finalStats, setFinalStats] = useState<GameStats>({ score: 0, wpm: 0, accuracy: 0 });
  const [totalKeystrokes, setTotalKeystrokes] = useState(0);
  const [correctKeystrokes, setCorrectKeystrokes] = useState(0);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [lastKeyCorrect, setLastKeyCorrect] = useState<boolean | null>(null);
  const [perfectRun, setPerfectRun] = useState(true);
  const [totalPerfects, setTotalPerfects] = useState(0);
  const [showSequenceAgain, setShowSequenceAgain] = useState(false);
  const [startTime, setStartTime] = useState(0);
  const audio = useAudio();
  const displayTimerRef = useRef<NodeJS.Timeout | null>(null);
  const showTimerRef = useRef<NodeJS.Timeout | null>(null);
  const flashTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const currentLevel = LEVELS[Math.min(levelIndex, LEVELS.length - 1)];

  const startNewRound = useCallback(() => {
    const level = LEVELS[Math.min(levelIndex, LEVELS.length - 1)];
    const newSeq = generatePattern(level.sequenceLength, level.rows);
    setSequence(newSeq);
    setTypedSequence([]);
    setCurrentInputIndex(0);
    setDisplayPhase(true);
    setShowSequenceAgain(false);
    setPerfectRun(true);
    setLastKeyCorrect(null);
    setDisplayCountdown(3);
    setHighlightedIndex(-1);
  }, [levelIndex]);

  useEffect(() => {
    startNewRound();
  }, [startNewRound]);

  useEffect(() => {
    if (!displayPhase || sequence.length === 0) return;

    let idx = 0;
    setHighlightedIndex(0);

    displayTimerRef.current = setInterval(() => {
      idx++;
      if (idx >= sequence.length) {
        clearInterval(displayTimerRef.current!);
        setHighlightedIndex(-1);
        setDisplayPhase(false);
        setStartTime(Date.now());
        return;
      }
      setHighlightedIndex(idx);
    }, 800);

    return () => {
      if (displayTimerRef.current) clearInterval(displayTimerRef.current);
    };
  }, [displayPhase, sequence]);

  const endGame = useCallback((victory: boolean) => {
    const elapsed = startTime > 0 ? (Date.now() - startTime) / 1000 : 1;
    const wpm = totalKeystrokes > 0 ? Math.floor((correctKeystrokes / 5) / (elapsed / 60)) : 0;
    const accuracy = totalKeystrokes > 0 ? Math.round((correctKeystrokes / totalKeystrokes) * 100) : 100;

    setFinalStats({
      score,
      wpm: Math.max(0, wpm),
      accuracy,
      xpEarned: Math.floor(score / 10),
      coinsEarned: Math.floor(score / 50),
    });
    setIsVictory(victory);
    setShowOverlay(true);
  }, [score, totalKeystrokes, correctKeystrokes, startTime]);

  useEffect(() => {
    if (showOverlay) {
      onComplete(finalStats);
    }
  }, [showOverlay, finalStats, onComplete]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (showOverlay || displayPhase || sequence.length === 0) return;

      const key = e.key.toLowerCase();
      if (key.length !== 1 || key === ' ') return;

      setTotalKeystrokes((k) => k + 1);

      if (currentInputIndex >= sequence.length) return;

      const expected = sequence[currentInputIndex];
      const isCorrect = key === expected;

      if (isCorrect) {
        audio.playCorrect();
        setCorrectKeystrokes((k) => k + 1);
        setTypedSequence((prev) => [...prev, key]);
        setCurrentInputIndex((i) => i + 1);
        setLastKeyCorrect(true);

        if (flashTimeoutRef.current) clearTimeout(flashTimeoutRef.current);
        flashTimeoutRef.current = setTimeout(() => setLastKeyCorrect(null), 200);

        if (currentInputIndex + 1 >= sequence.length) {
          const elapsed = startTime > 0 ? (Date.now() - startTime) / 1000 : 1;
          const baseScore = sequence.length * 50;
          const speedBonus = elapsed < 5 ? Math.floor((5 - elapsed) * 20) : 0;
          const perfectBonus = perfectRun ? 200 : 0;
          const totalRoundScore = baseScore + speedBonus + perfectBonus;

          setScore((s) => s + totalRoundScore);

          if (perfectRun) {
            setTotalPerfects((p) => p + 1);
            audio.playPowerUp();
          }

          setLevelIndex((idx) => idx + 1);

          if (levelIndex + 1 >= LEVELS.length) {
            endGame(true);
            return;
          }

          setShowSequenceAgain(true);
          if (showTimerRef.current) clearTimeout(showTimerRef.current);
          showTimerRef.current = setTimeout(() => {
            startNewRound();
          }, 1500);
        }
      } else {
        audio.playWrong();
        setPerfectRun(false);
        setLastKeyCorrect(false);
        setLives((l) => {
          const newLives = l - 1;
          if (newLives <= 0) {
            setTimeout(() => endGame(false), 300);
            return 0;
          }
          return newLives;
        });

        if (flashTimeoutRef.current) clearTimeout(flashTimeoutRef.current);
        flashTimeoutRef.current = setTimeout(() => setLastKeyCorrect(null), 400);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (flashTimeoutRef.current) clearTimeout(flashTimeoutRef.current);
      if (showTimerRef.current) clearTimeout(showTimerRef.current);
    };
  }, [showOverlay, displayPhase, sequence, currentInputIndex, perfectRun, levelIndex, startTime, audio, startNewRound, endGame]);

  const displayedSequence = showSequenceAgain ? typedSequence : sequence;

  return (
    <>
      <div className="flex flex-col items-center gap-4 w-full max-w-2xl mx-auto">
        <div className="flex items-center justify-between w-full px-2">
          <div className="flex items-center gap-2">
            <Brain className="h-4 w-4 text-purple-400" />
            <span className="text-sm font-medium text-white">Keyboard Kata</span>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <div className="text-center">
              <p className="text-xs text-muted-foreground">Score</p>
              <p className="font-bold font-mono text-yellow-400">{score}</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-muted-foreground">Level</p>
              <p className="font-bold font-mono text-cyan-400">{levelIndex + 1}/{LEVELS.length}</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-muted-foreground">Lives</p>
              <p className="font-bold font-mono">{'❤️'.repeat(Math.max(0, lives))}{'🖤'.repeat(Math.max(0, 3 - lives))}</p>
            </div>
          </div>
        </div>

        <div className="w-full rounded-xl border border-white/5 bg-gradient-to-br from-[#0d0d1a] to-[#1a0a2e] p-6">
          <div className="text-center space-y-3">
            <div className="inline-block px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10">
              <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                {currentLevel.label} · {currentLevel.sequenceLength} keys
              </span>
            </div>

            {totalPerfects > 0 && (
              <div className="flex items-center justify-center gap-1.5">
                {Array.from({ length: Math.min(totalPerfects, 5) }).map((_, i) => (
                  <span key={i} className="text-yellow-400 text-sm">⭐</span>
                ))}
                {totalPerfects > 5 && (
                  <span className="text-xs text-yellow-400">+{totalPerfects - 5}</span>
                )}
              </div>
            )}

            {displayPhase ? (
              <div className="flex items-center justify-center gap-2 py-2">
                {displayedSequence.map((key, i) => (
                  <span
                    key={i}
                    className={`inline-flex items-center justify-center w-10 h-10 rounded-lg border-2 font-mono text-lg font-bold transition-all duration-200 ${
                      i === highlightedIndex
                        ? 'bg-cyan-500/30 border-cyan-400/60 text-white scale-110 shadow-[0_0_16px_rgba(0,212,255,0.5)]'
                        : i < highlightedIndex
                        ? 'bg-white/10 border-white/20 text-white/60'
                        : 'bg-white/5 border-white/10 text-muted-foreground'
                    }`}
                  >
                    {key.toUpperCase()}
                  </span>
                ))}
              </div>
            ) : showSequenceAgain ? (
              <div className="space-y-2">
                <p className="text-sm text-green-400 font-bold flex items-center justify-center gap-2">
                  <Zap className="h-4 w-4" /> Sequence Complete!
                </p>
                <div className="flex items-center justify-center gap-1.5 py-1">
                  {typedSequence.map((key, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-green-500/30 bg-green-500/10 text-green-400 font-mono text-sm font-bold"
                    >
                      {key.toUpperCase()}
                    </span>
                  ))}
                </div>
                {perfectRun && (
                  <p className="text-xs text-yellow-400 font-bold">PERFECT! +200 bonus!</p>
                )}
                <p className="text-xs text-muted-foreground">Next round starting...</p>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground">
                  Type the sequence from memory
                </p>
                <div className="flex items-center justify-center gap-1.5">
                  {sequence.map((key, i) => {
                    let keyStyle = 'bg-white/5 border-white/10 text-muted-foreground';
                    if (i < currentInputIndex) {
                      keyStyle = 'bg-green-500/10 border-green-500/30 text-green-400';
                    } else if (i === currentInputIndex) {
                      keyStyle = 'bg-cyan-500/20 border-cyan-400/40 text-cyan-300 animate-pulse';
                    }
                    return (
                      <span
                        key={i}
                        className={`inline-flex items-center justify-center w-9 h-9 rounded-lg border font-mono text-sm font-bold transition-all duration-150 ${keyStyle}`}
                      >
                        {i < currentInputIndex ? key.toUpperCase() : '?'}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="w-full rounded-xl border border-white/5 bg-[#0d0d2b] p-4">
          <div className="flex flex-col items-center gap-1">
            {KEYBOARD_ROWS.map((row, ri) => (
              <div key={ri} className="flex gap-1">
                {row.map((key) => {
                  const seqIdx = sequence.indexOf(key);
                  const isHighlighted = displayPhase && seqIdx >= 0 && seqIdx === highlightedIndex;
                  const wasTyped = typedSequence.includes(key);
                  const isWrong = lastKeyCorrect === false && key === sequence[currentInputIndex - 1];

                  return (
                    <span
                      key={key}
                      className={`inline-flex items-center justify-center w-9 h-9 rounded-md border text-xs font-mono font-bold transition-all duration-150 ${getKeyStyle(
                        key, isHighlighted, wasTyped && !isWrong, isWrong,
                      )}`}
                    >
                      {key.toUpperCase()}
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {lastKeyCorrect !== null && (
          <div className={`text-xs font-bold ${lastKeyCorrect ? 'text-green-400' : 'text-red-400'}`}>
            {lastKeyCorrect ? 'Correct!' : 'Wrong key!'}
          </div>
        )}

        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <RotateCcw className="h-3 w-3" />
            <span>Round: {levelIndex + 1}/{LEVELS.length}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Zap className="h-3 w-3 text-yellow-400" />
            <span>Perfects: {totalPerfects}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-green-500/60" />
            <span>Typed: {currentInputIndex}/{sequence.length}</span>
          </div>
        </div>
      </div>

      <GameOverlay
        isOpen={showOverlay}
        isVictory={isVictory}
        stats={finalStats}
        onRestart={() => window.location.reload()}
        onExit={() => (window.location.href = '/mini-games')}
      />
    </>
  );
}
