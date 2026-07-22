'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { WifiOff, RotateCcw, Home, Save } from 'lucide-react';
import { GameOverlay, GameStats } from '@/components/game/GameOverlay';
import { saveOfflineResult, getUnsyncedResults, markResultsSynced } from '@/lib/offline';

const WORDS = [
  'keyboard', 'typing', 'speed', 'accuracy', 'combo', 'quest', 'adventure',
  'battle', 'castle', 'dragon', 'engine', 'falcon', 'galaxy', 'helmet',
  'island', 'jungle', 'knight', 'laser', 'master', 'ninja', 'oracle',
  'pixel', 'quantum', 'ranger', 'shadow', 'titan', 'ultra', 'vortex',
  'wizard', 'zenith', 'alpha', 'bravo', 'cipher', 'delta', 'echo',
];

function generateWords(count: number): string[] {
  const words: string[] = [];
  for (let i = 0; i < count; i++) {
    words.push(WORDS[Math.floor(Math.random() * WORDS.length)]);
  }
  return words;
}

export default function OfflineGamePage() {
  const [words] = useState(() => generateWords(30));
  const [typed, setTyped] = useState('');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [totalKeystrokes, setTotalKeystrokes] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [showOverlay, setShowOverlay] = useState(false);
  const [finalStats, setFinalStats] = useState<GameStats>({ score: 0, wpm: 0, accuracy: 0 });
  const [unsyncedCount, setUnsyncedCount] = useState(0);
  const [isOnline, setIsOnline] = useState(true);
  const inputRef = useRef<HTMLInputElement>(null);
  const startTimeRef = useRef(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    setIsOnline(navigator.onLine);
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    getUnsyncedResults().then((results) => setUnsyncedCount(results.length));
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const calculateStats = useCallback(() => {
    const minutes = elapsed / 60000;
    const wpm = minutes > 0 ? Math.floor((currentIndex / 5) / minutes) : 0;
    const accuracy = totalKeystrokes > 0 ? Math.round((correctCount / totalKeystrokes) * 100) : 100;
    return { wpm: Math.max(0, wpm), accuracy };
  }, [elapsed, currentIndex, correctCount, totalKeystrokes]);

  const finishGame = useCallback(async () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setFinished(true);
    const { wpm, accuracy } = calculateStats();
    const finalScore = score;
    setFinalStats({
      score: finalScore,
      wpm,
      accuracy,
      xpEarned: Math.floor(finalScore / 10),
    });
    setShowOverlay(true);

    await saveOfflineResult({
      wpm,
      accuracy,
      rawWpm: wpm,
      consistency: accuracy,
      duration: Math.floor(elapsed / 1000),
      mode: 'offline',
      characters: { total: totalKeystrokes, correct: correctCount, incorrect: totalKeystrokes - correctCount, missed: 0 },
      words: { total: words.length, correct: currentIndex },
      errorCount: totalKeystrokes - correctCount,
      completedAt: new Date().toISOString(),
    });
    setUnsyncedCount((c) => c + 1);
  }, [elapsed, calculateStats, score, totalKeystrokes, correctCount, words.length, currentIndex]);

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (finished) return;
    const val = e.target.value;
    setTotalKeystrokes((k) => k + 1);

    if (!started && val.length > 0) {
      setStarted(true);
      startTimeRef.current = Date.now();
      timerRef.current = setInterval(() => {
        setElapsed(Date.now() - startTimeRef.current);
      }, 100);
    }

    if (val.endsWith(' ') || val.endsWith('Enter')) {
      const typedWord = val.trim().toLowerCase();
      const targetWord = words[currentIndex];
      if (typedWord === targetWord) {
        setCorrectCount((c) => c + 1);
        setScore((s) => s + 10);
      }
      setCurrentIndex((i) => {
        const next = i + 1;
        if (next >= words.length) {
          return i;
        }
        return next;
      });
      setTyped('');
      if (currentIndex + 1 >= words.length) {
        finishGame();
      }
    } else {
      setTyped(val);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const targetWord = words[currentIndex];
      if (typed.trim().toLowerCase() === targetWord) {
        setCorrectCount((c) => c + 1);
        setScore((s) => s + 10);
      }
      setCurrentIndex((i) => i + 1);
      setTyped('');
      if (currentIndex + 1 >= words.length) {
        finishGame();
      }
    }
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const handleSyncResults = async () => {
    if (!navigator.onLine) return;
    const results = await getUnsyncedResults();
    const ids = results.map((r) => r.id!).filter(Boolean);
    if (ids.length > 0) {
      await markResultsSynced(ids);
      setUnsyncedCount(0);
    }
  };

  useEffect(() => {
    if (navigator.onLine && unsyncedCount > 0) {
      handleSyncResults();
    }
  }, [isOnline]);

  const wordProgress = `${currentIndex}/${words.length}`;

  return (
    <>
      <div className="flex flex-col items-center gap-4 w-full max-w-2xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3 rounded-xl bg-yellow-500/10 border border-yellow-500/20 px-4 py-2 w-full"
        >
          <WifiOff className="h-4 w-4 text-yellow-400 shrink-0" />
          <p className="text-yellow-400 text-sm font-medium">You&apos;re offline! Practice while you wait.</p>
        </motion.div>

        <div className="flex items-center justify-between w-full px-2">
          <div className="flex items-center gap-2">
            <div className="text-center">
              <p className="text-xs text-muted-foreground">Progress</p>
              <p className="font-bold font-mono text-white text-sm">{wordProgress}</p>
            </div>
          </div>
          <div className="flex items-center gap-4 text-sm">
            {unsyncedCount > 0 && (
              <button
                onClick={handleSyncResults}
                className="flex items-center gap-1 text-xs text-cyan-400 hover:text-cyan-300 transition-colors"
                title="Sync pending results"
              >
                <Save className="h-3 w-3" />
                <span>{unsyncedCount} pending</span>
              </button>
            )}
            <div className="text-center">
              <p className="text-xs text-muted-foreground">Score</p>
              <p className="font-bold text-yellow-400 font-mono">{score}</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-muted-foreground">Time</p>
              <p className="font-bold font-mono text-white">{(elapsed / 1000).toFixed(1)}s</p>
            </div>
          </div>
        </div>

        <div className="w-full rounded-xl border border-white/5 bg-gradient-to-b from-[#0d0d2b] to-[#1a0a2e] p-6">
          <div className="flex flex-wrap gap-2">
            {words.map((word, i) => {
              let className = 'px-2 py-1 rounded text-sm font-mono transition-all';
              if (i < currentIndex) {
                className += i < currentIndex && words[i] === word && typed === word ? ' text-green-400 bg-green-400/5' : ' text-red-400 bg-red-400/5';
              } else if (i === currentIndex) {
                className += ' text-white bg-white/5 border border-white/10';
              } else {
                className += ' text-muted-foreground';
              }
              return (
                <span key={i} className={className}>
                  {word}
                </span>
              );
            })}
          </div>
        </div>

        <div className="w-full max-w-md">
          <input
            ref={inputRef}
            type="text"
            value={typed}
            onChange={handleInput}
            onKeyDown={handleKeyDown}
            disabled={finished}
            autoFocus
            placeholder={finished ? 'Practice complete!' : 'Type word and press Space or Enter...'}
            className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white font-mono text-lg text-center placeholder:text-muted-foreground focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 disabled:opacity-50"
          />
        </div>

        {isOnline && unsyncedCount > 0 && (
          <button
            onClick={handleSyncResults}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-sm hover:bg-cyan-500/20 transition-all"
          >
            <RotateCcw className="h-4 w-4" />
            Sync {unsyncedCount} offline result(s)
          </button>
        )}
      </div>

      <GameOverlay
        isOpen={showOverlay}
        isVictory={true}
        stats={finalStats}
        onRestart={() => window.location.reload()}
        onExit={() => (window.location.href = '/mini-games')}
      />
    </>
  );
}
